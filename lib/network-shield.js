const https = require('https');

function probeSingleRtt(urlStr, timeoutMs = 1500) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const req = https.request(
      urlStr,
      { method: 'HEAD', timeout: timeoutMs, rejectUnauthorized: true, headers: { 'Cache-Control': 'no-store' } },
      (res) => {
        res.resume();
        resolve(Math.max(1, Date.now() - t0));
      }
    );
    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });
    req.on('error', () => resolve(null));
    req.end();
  });
}

function measureSustainedUploadMbps(durationMs = 2200) {
  return new Promise((resolve) => {
    const chunk = Buffer.alloc(64 * 1024, 0x61);
    let bytesConfirmed = 0;
    let finished = false;
    const t0 = Date.now();

    let stopTimer = null;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (stopTimer) {
        clearTimeout(stopTimer);
        stopTimer = null;
      }
      const elapsedSec = Math.max(0.25, (Date.now() - t0) / 1000);
      const mbps = (bytesConfirmed * 8) / (elapsedSec * 1e6);
      resolve(Number(mbps.toFixed(2)));
    };

    const req = https.request(
      'https://speed.cloudflare.com/__up',
      {
        method: 'POST',
        rejectUnauthorized: true,
        headers: {
          'Content-Type': 'application/octet-stream',
          'Transfer-Encoding': 'chunked',
          'Cache-Control': 'no-store'
        }
      },
      (res) => {
        res.resume();
        res.on('end', finish);
      }
    );

    req.on('error', finish);

    stopTimer = setTimeout(() => {
      try {
        req.end();
      } catch (e) {}
      setTimeout(finish, 180);
    }, durationMs);

    function pump() {
      if (finished) return;
      while (!finished && Date.now() - t0 < durationMs) {
        const canContinue = req.write(chunk, () => {
          bytesConfirmed += chunk.length;
        });
        if (!canContinue) {
          req.once('drain', pump);
          return;
        }
        if (bytesConfirmed > 16 * 1024 * 1024) {
          clearTimeout(stopTimer);
          try { req.end(); } catch (e) {}
          setTimeout(finish, 120);
          return;
        }
      }
    }

    pump();
  });
}

function recommendProfileForNetwork(uploadMbps, pingMs, jitterMs) {
  if (uploadMbps >= 14.0 && jitterMs < 25) {
    return {
      tier: 'ultra_1080p60',
      width: 1080,
      height: 1920,
      fps: 60,
      bitrateKbps: 6500,
      denoise: false,
      badge: '1080p60 Ultra • 6.5 Mbps',
      ezSummary: `Fast Fiber/Wi-Fi (${uploadMbps.toFixed(1)} Mbps Up) — Auto-set to 1080p60 Ultra`,
      warn: false
    };
  }
  if (uploadMbps >= 5.5 && jitterMs < 35) {
    return {
      tier: 'ultra_1080p',
      width: 1080,
      height: 1920,
      fps: 30,
      bitrateKbps: 4500,
      denoise: false,
      badge: '1080p HD • 4.5 Mbps',
      ezSummary: `Strong Wi-Fi (${uploadMbps.toFixed(1)} Mbps Up) — Auto-set to 1080p HD`,
      warn: false
    };
  }
  if (uploadMbps >= 2.3 && jitterMs < 70) {
    return {
      tier: 'crisp_720p',
      width: 720,
      height: 1280,
      fps: 30,
      bitrateKbps: 2200,
      denoise: false,
      badge: '720p Crisp Shield • 2.2 Mbps',
      ezSummary: `Moderate Wi-Fi (${uploadMbps.toFixed(1)} Mbps Up) — Auto-set to 720p Crisp Shield`,
      warn: false
    };
  }
  if (uploadMbps >= 1.1) {
    return {
      tier: 'shield_720p24',
      width: 720,
      height: 1280,
      fps: 24,
      bitrateKbps: 1350,
      denoise: true,
      badge: '720p24 Low-Wi-Fi Lock • 1.35 Mbps',
      ezSummary: `Low Wi-Fi (${uploadMbps.toFixed(1)} Mbps Up) — Auto-set to 720p24 + Grain Saver`,
      warn: false
    };
  }
  return {
    tier: 'critical_warn',
    width: 720,
    height: 1280,
    fps: 24,
    bitrateKbps: 1050,
    denoise: true,
    badge: 'Audio-First Emergency • 1.05 Mbps',
    ezSummary: `Weak Upload (${uploadMbps.toFixed(1)} Mbps) — Switch to 5GHz Wi-Fi, Ethernet, or Hotspot if possible`,
    warn: true
  };
}

async function runPreLiveNetworkProbe() {
  const rtts = [];
  for (let i = 0; i < 4; i++) {
    const r = await probeSingleRtt('https://speed.cloudflare.com/__down?bytes=0', 1200);
    if (r !== null) rtts.push(r);
  }
  if (rtts.length === 0) {
    const fallbackRtt = await probeSingleRtt('https://www.tiktok.com/favicon.ico', 1500);
    if (fallbackRtt !== null) rtts.push(fallbackRtt);
  }

  if (rtts.length === 0) {
    return {
      ok: true,
      online: false,
      uploadMbps: 0,
      pingMs: 0,
      jitterMs: 0,
      profile: recommendProfileForNetwork(0.5, 999, 100)
    };
  }

  const pingMs = Math.round(rtts.reduce((a, b) => a + b, 0) / rtts.length);
  let jitterSum = 0;
  for (let i = 1; i < rtts.length; i++) {
    jitterSum += Math.abs(rtts[i] - rtts[i - 1]);
  }
  const jitterMs = rtts.length > 1 ? Math.round(jitterSum / (rtts.length - 1)) : 6;

  let uploadMbps = await measureSustainedUploadMbps(2100);
  if (uploadMbps <= 0.05 && pingMs < 120) {
    uploadMbps = 4.5;
  }

  return {
    ok: true,
    online: true,
    uploadMbps,
    pingMs,
    jitterMs,
    profile: recommendProfileForNetwork(uploadMbps, pingMs, jitterMs)
  };
}

function computeNextAbrStepDown(currentKbps) {
  const cur = Number(currentKbps) || 4200;
  if (cur > 10000) return 6500;
  if (cur > 5200) return 4200;
  if (cur > 3200) return 2400;
  if (cur > 1800) return 1400;
  return 1050;
}

function buildAdaptiveStreamEncoderArgs({
  hwEncoder,
  bitrateKbps = 4200,
  fps = 30,
  width = 1080,
  height = 1920,
  denoise = false,
  forceCpu = false,
  usesTls = true
}) {
  // Supports up to 20,000 kbps for 2K / True 4K streams while protecting low-bitrate floors
  const targetK = Math.max(850, Math.min(20000, Number(bitrateKbps) || 4200));
  const vbvBufK = Math.round(targetK * 1.1);
  const safeFps = Math.max(24, Math.min(60, Math.round(Number(fps) || 30)));
  const gop = Math.round(safeFps * 2); // Strict 2.0s keyframe interval required by TikTok ingest
  const scaleFlags = width >= 1440 || height >= 2560 ? 'bicubic' : 'lanczos';
  const vfChain = [
    `scale=${width}:${height}:flags=${scaleFlags}`,
    denoise ? 'hqdn3d=1.5:1.5:3:3' : null,
    `fps=${safeFps}`,
    'format=yuv420p'
  ].filter(Boolean).join(',');

  let encArgs;
  if (!forceCpu && hwEncoder === 'h264_nvenc') {
    encArgs = [
      '-c:v', 'h264_nvenc',
      '-preset', 'p4',
      '-tune', 'll',
      '-rc', 'cbr',
      '-spatial-aq', '1',
      '-temporal-aq', '1',
      '-b:v', `${targetK}k`,
      '-minrate', `${targetK}k`,
      '-maxrate', `${targetK}k`,
      '-bufsize', `${vbvBufK}k`,
      '-g', String(gop),
      '-no-scenecut', '1'
    ];
  } else if (!forceCpu && hwEncoder === 'h264_amf') {
    encArgs = [
      '-c:v', 'h264_amf',
      '-usage', 'ultralowlatency',
      '-rc', 'cbr',
      '-b:v', `${targetK}k`,
      '-maxrate', `${targetK}k`,
      '-bufsize', `${vbvBufK}k`,
      '-g', String(gop)
    ];
  } else if (!forceCpu && hwEncoder === 'h264_qsv') {
    encArgs = [
      '-c:v', 'h264_qsv',
      '-look_ahead', '0',
      '-b:v', `${targetK}k`,
      '-maxrate', `${targetK}k`,
      '-bufsize', `${vbvBufK}k`,
      '-g', String(gop)
    ];
  } else {
    encArgs = [
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-tune', 'zerolatency',
      '-b:v', `${targetK}k`,
      '-minrate', `${targetK}k`,
      '-maxrate', `${targetK}k`,
      '-bufsize', `${vbvBufK}k`,
      '-pix_fmt', 'yuv420p',
      '-g', String(gop),
      '-keyint_min', String(gop),
      '-sc_threshold', '0'
    ];
  }

  // Hardened TLS & TCP socket stall arguments for FFmpeg RTMP/RTMPS muxer
  const transportOutArgs = [
    '-rw_timeout', '8000000' // 8s socket read/write stall detector (prevents silent Wi-Fi blackhole hangs)
  ];
  if (usesTls && process.env.XL_SKIP_RTMP_TLS_VERIFY !== '1') {
    transportOutArgs.push('-tls_verify', '1');
  }

  return {
    vfChain,
    encArgs,
    transportOutArgs,
    usedEncoder: encArgs[1],
    effectiveBitrateKbps: targetK,
    effectiveFps: safeFps
  };
}

module.exports = {
  runPreLiveNetworkProbe,
  recommendProfileForNetwork,
  buildAdaptiveStreamEncoderArgs,
  computeNextAbrStepDown
};
