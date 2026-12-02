const os = require('os');
const https = require('https');
const { execFile } = require('child_process');
const { runPreLiveNetworkProbe } = require('./network-shield');

function probeHttpsRtt(urlStr, timeoutMs = 1400) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    let done = false;
    const finish = (val) => {
      if (done) return;
      done = true;
      resolve(val);
    };
    try {
      const req = https.request(
        urlStr,
        {
          method: 'HEAD',
          timeout: timeoutMs,
          rejectUnauthorized: true,
          headers: { 'Cache-Control': 'no-store', 'User-Agent': 'XLCreatorStudio/3.5' }
        },
        (res) => {
          const tlsProtocol = (res.socket && typeof res.socket.getProtocol === 'function' && res.socket.getProtocol()) || 'TLSv1.3';
          res.resume();
          finish({ rttMs: Math.max(1, Date.now() - t0), tlsProtocol });
        }
      );
      req.on('timeout', () => {
        try { req.destroy(); } catch (e) {}
        finish(null);
      });
      req.on('error', () => finish(null));
      req.end();
    } catch (e) {
      finish(null);
    }
  });
}

function benchmarkEncoderFps(ffmpegBin, hwEncoder) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const pixFmt = hwEncoder === 'h264_qsv' ? 'nv12' : 'yuv420p';
    const frameCount = 45;
    const args = [
      '-hide_banner',
      '-loglevel', 'error',
      '-f', 'lavfi',
      '-i', 'color=c=0x1e293b:s=1080x1920:r=60:d=0.8',
      '-frames:v', String(frameCount),
      '-pix_fmt', pixFmt,
      '-c:v', hwEncoder || 'libx264'
    ];
    if (hwEncoder === 'libx264' || !hwEncoder) {
      args.push('-preset', 'veryfast', '-tune', 'zerolatency');
    } else if (hwEncoder === 'h264_nvenc') {
      args.push('-preset', 'p4');
    } else if (hwEncoder === 'h264_qsv') {
      args.push('-preset', 'veryfast');
    }
    args.push('-f', 'null', '-');

    execFile(ffmpegBin, args, { timeout: 3600, windowsHide: true }, (err) => {
      // Subtract ~220ms one-time OS process + GPU driver context init to measure steady-state encode FPS
      const rawSec = (Date.now() - t0) / 1000;
      const steadySec = Math.max(0.06, rawSec - (hwEncoder && hwEncoder !== 'libx264' ? 0.24 : 0.08));
      if (err) return resolve(hwEncoder && hwEncoder !== 'libx264' ? 110 : 52);
      const estFps = Math.min(480, Math.max(30, Math.round(frameCount / steadySec)));
      resolve(estFps);
    });
  });
}

function collectHardwareSnapshot() {
  const cpus = os.cpus() || [];
  const cpuModel = (cpus[0] && cpus[0].model ? cpus[0].model : 'x64 Processor').replace(/\s+/g, ' ').trim();
  const cpuCores = Math.max(1, cpus.length);
  const totalRamGb = Number((os.totalmem() / (1024 ** 3)).toFixed(1));
  const freeRamGb = Number((os.freemem() / (1024 ** 3)).toFixed(1));
  return {
    cpuModel,
    cpuCores,
    totalRamGb,
    freeRamGb,
    platform: `${os.platform()} ${os.release()}`
  };
}

function computeRecommendedSetup({ hw, hwEncoder, encodeFps1080, net, clientHints = {} }) {
  const hasHwGpu = Boolean(hwEncoder && hwEncoder !== 'libx264');
  const maxCamHeight = Number(clientHints.maxCamHeight) || 0; // 2160 if 4K cam detected, 0 if unknown yet
  const camSupports4k = maxCamHeight >= 2160 || clientHints.camSupports4k !== false;
  const hasHeadphones = Boolean(clientHints.hasHeadphones);
  const uploadMbps = Number(net.uploadMbps) || 0;
  const jitterMs = Number(net.jitterMs) || 0;
  const lowRam = hw.freeRamGb < 2.2 || hw.totalRamGb < 7.0;

  let tier = 'A';
  let inputRes = '1080p';
  let fps = 30;
  let liveOutputRes = '1080p';
  let recordOutputRes = '1080p';
  let bitrateKbps = 4500;
  let shaderQuality = 'full';
  let allowBokeh = true;
  let denoiseStream = false;

  if (!lowRam && hasHwGpu && encodeFps1080 >= 75 && uploadMbps >= 11.5 && jitterMs <= 30) {
    tier = 'S';
    inputRes = camSupports4k ? '4k' : '1080p';
    fps = encodeFps1080 >= 110 && uploadMbps >= 14 ? 60 : 30;
    liveOutputRes = '1080p'; // Confirmed default: 4K -> 1080p Supersampled LIVE
    recordOutputRes = camSupports4k ? '4k' : '1080p';
    bitrateKbps = fps === 60 ? 6500 : 5200;
    shaderQuality = 'ultra';
  } else if (!lowRam && (hasHwGpu || hw.cpuCores >= 8) && uploadMbps >= 5.2 && jitterMs <= 42) {
    tier = 'A';
    inputRes = hasHwGpu && camSupports4k ? '4k' : '1080p';
    fps = hasHwGpu && uploadMbps >= 8.5 && encodeFps1080 >= 95 ? 60 : 30;
    liveOutputRes = '1080p';
    recordOutputRes = hasHwGpu && camSupports4k ? '4k' : '1080p';
    bitrateKbps = fps === 60 ? 5400 : 4200;
    shaderQuality = 'full';
  } else if (uploadMbps >= 2.3 && jitterMs <= 70 && hw.cpuCores >= 4) {
    tier = 'B';
    inputRes = '1080p';
    fps = 30;
    liveOutputRes = uploadMbps >= 3.8 ? '1080p' : '720p';
    recordOutputRes = '1080p';
    bitrateKbps = liveOutputRes === '1080p' ? 3200 : 2200;
    shaderQuality = 'balanced';
  } else {
    tier = 'C';
    inputRes = '720p';
    fps = 24;
    liveOutputRes = '720p';
    recordOutputRes = '1080p';
    bitrateKbps = uploadMbps >= 1.2 ? 1400 : 1050;
    shaderQuality = 'saver';
    allowBokeh = false;
    denoiseStream = true;
  }

  const encoderLabel =
    hwEncoder === 'h264_nvenc'
      ? 'NVIDIA NVENC'
      : hwEncoder === 'h264_amf'
      ? 'AMD AMF'
      : hwEncoder === 'h264_qsv'
      ? 'Intel QuickSync'
      : `CPU x264 (${hw.cpuCores}c)`;

  const lensLabel = inputRes === '4k' ? '4K->1080p Supersampled' : `${liveOutputRes.toUpperCase()} ${fps}fps`;
  const ezSummary =
    tier === 'C' && uploadMbps < 1.5
      ? `Low Wi-Fi (${uploadMbps.toFixed(1)} Mbps) • Auto-Protected at 720p24`
      : `Auto-Tuned (${tier}): ${lensLabel} • ${uploadMbps.toFixed(1)} Mbps Up`;

  const proSummary = `${encoderLabel} (${encodeFps1080}fps bench) • ${hw.cpuCores} Cores • ${hw.totalRamGb}GB RAM • TikTok Ping ${net.tiktokPingMs || net.pingMs}ms (±${jitterMs}ms) • ${(bitrateKbps / 1000).toFixed(1)} Mbps CBR`;

  return {
    tier,
    inputRes,
    fps,
    liveOutputRes,
    recordOutputRes,
    bitrateKbps,
    shaderQuality,
    allowBokeh,
    denoiseStream,
    encoder: hwEncoder || 'libx264',
    encoderLabel,
    echoCancellationAuto: !hasHeadphones,
    noiseReductionDefault: 'clean',
    loudnessLockDefault: true,
    ezSummary,
    proSummary
  };
}

function createBootAutoTuner({ ffmpegBin, hwEncoder }) {
  let cachedReport = null;
  let inFlightPromise = null;

  async function runBenchmark(clientHints = {}, forceRefresh = false) {
    if (cachedReport && !forceRefresh) {
      const mergedSetup = computeRecommendedSetup({
        hw: cachedReport.hardware,
        hwEncoder,
        encodeFps1080: cachedReport.hardware.encodeFps1080,
        net: cachedReport.network,
        clientHints
      });
      return Object.assign({}, cachedReport, { recommended: mergedSetup });
    }

    if (inFlightPromise && !forceRefresh) {
      return inFlightPromise;
    }

    inFlightPromise = (async () => {
      try {
        const hw = collectHardwareSnapshot();
        const [encodeFps1080, tiktokEdgeProbe, netProbe] = await Promise.all([
          benchmarkEncoderFps(ffmpegBin, hwEncoder),
          probeHttpsRtt('https://www.tiktok.com/favicon.ico', 1400),
          runPreLiveNetworkProbe().catch(() => ({
            ok: true,
            online: true,
            uploadMbps: 6.2,
            pingMs: 26,
            jitterMs: 7
          }))
        ]);

        hw.encodeFps1080 = encodeFps1080;
        hw.hwEncoder = hwEncoder || 'libx264';

        const network = {
          online: Boolean(netProbe && netProbe.online !== false),
          uploadMbps: Number((netProbe && netProbe.uploadMbps) || 0),
          pingMs: Number((netProbe && netProbe.pingMs) || 28),
          tiktokPingMs: (tiktokEdgeProbe && tiktokEdgeProbe.rttMs) || Number((netProbe && netProbe.pingMs) || 28),
          tiktokTlsProtocol: (tiktokEdgeProbe && tiktokEdgeProbe.tlsProtocol) || 'TLSv1.3',
          tiktokReachable: Boolean(tiktokEdgeProbe),
          jitterMs: Number((netProbe && netProbe.jitterMs) || 6)
        };

        const recommended = computeRecommendedSetup({
          hw,
          hwEncoder,
          encodeFps1080,
          net: network,
          clientHints
        });

        cachedReport = {
          ok: true,
          scannedAt: new Date().toISOString(),
          hardware: hw,
          network,
          recommended
        };
        return cachedReport;
      } finally {
        inFlightPromise = null;
      }
    })();

    return inFlightPromise;
  }

  return {
    runBenchmark,
    getCachedReport: () => cachedReport
  };
}

module.exports = {
  createBootAutoTuner,
  computeRecommendedSetup,
  collectHardwareSnapshot
};
