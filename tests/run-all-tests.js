#!/usr/bin/env node
// XL Creator Studio — Automated Security, Boundary Fuzz, Concurrency & Process-Leak Regression Suite
const assert = require('assert');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync, execSync } = require('child_process');

const repoDir = path.resolve(__dirname, '..');
const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'xl-test-suite-'));
const PORT = 3195;

process.env.XL_STUDIO_DATA_DIR = tmpDataDir;
process.env.XL_STUDIO_PORT = String(PORT);

function httpReq({ method = 'GET', reqPath = '/', headers = {}, body = null, timeoutMs = 3000 }) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (v) => { if (!settled) { settled = true; resolve(v); } };
    let responseStatus = 0;
    let responseHeaders = {};
    const resChunks = [];
    const req = http.request(
      { hostname: '127.0.0.1', port: PORT, path: reqPath, method, headers },
      (res) => {
        responseStatus = res.statusCode || 0;
        responseHeaders = res.headers || {};
        res.on('data', (c) => resChunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(resChunks);
          done({ status: responseStatus, headers: responseHeaders, buf, text: buf.toString('utf8') });
        });
      }
    );
    const t = setTimeout(() => {
      try { req.destroy(); } catch (_) {}
      done({ status: responseStatus, headers: responseHeaders, buf: Buffer.concat(resChunks), text: '', error: 'TIMEOUT' });
    }, timeoutMs);
    req.on('close', () => clearTimeout(t));
    req.on('error', (err) => {
      if (responseStatus >= 400) return;
      clearTimeout(t);
      done({ status: 0, headers: {}, buf: Buffer.alloc(0), text: '', error: err.message });
    });
    if (body !== null) req.write(body);
    req.end();
  });
}

function listChildProcesses(parentPid) {
  if (process.platform !== 'win32') return [];
  try {
    const out = execSync(
      `powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.ParentProcessId -eq ${parentPid} } | Select-Object ProcessId, Name, CommandLine | ConvertTo-Json -Compress"`,
      { encoding: 'utf8', timeout: 8000 }
    ).trim();
    if (!out) return [];
    const parsed = JSON.parse(out);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch (_) {
    return [];
  }
}

(async () => {
  let passed = 0;
  function check(name, cond, msg) {
    assert.ok(cond, `${name} failed: ${msg || ''}`);
    passed++;
    console.log(`  [PASS] ${name}`);
  }

  // 1. Syntax check every JS file in repo
  const jsFiles = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (['node_modules', '.git', 'dist', 'mediapipe', 'tests'].includes(e.name)) continue;
      const full = path.join(d, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.name.endsWith('.js')) jsFiles.push(full);
    }
  })(repoDir);
  for (const f of jsFiles) {
    execFileSync(process.execPath, ['-c', f], { stdio: 'pipe' });
  }
  check('JS_SYNTAX_ALL', jsFiles.length >= 20, `Checked ${jsFiles.length} JS modules`);

  // 2. Unit & Security Shield SSRF checks
  const { validateAndUpgradeRtmpsUrl } = require(path.join(repoDir, 'lib/tiktok-security-shield.js'));
  const { LiveSessionScorecardTracker } = require(path.join(repoDir, 'lib/live-ring-buffer.js'));
  const { auditLiveOverlayCompliance } = require(path.join(repoDir, 'lib/live-compliance-guard.js'));

  const ssrfProbes = [
    'rtmp://127.0.0.1/live',
    'rtmp://10.0.0.1/live',
    'rtmp://192.168.1.1/live',
    'rtmp://172.16.0.5/live',
    'rtmp://[::1]/live',
    'rtmp://[::ffff:127.0.0.1]/live',
    'rtmp://[fe80::1]/live',
    'rtmp://0177.0.0.1/live'
  ];
  check('SEC_SSRF_PRIVATE_BLOCKED', ssrfProbes.every((u) => !validateAndUpgradeRtmpsUrl(u, 'k').ok), 'All private/loopback/octal IP variants blocked');
  const upgraded = validateAndUpgradeRtmpsUrl('rtmp://push-rtmp-f5-va01.tiktokcdn.com:1935/stage', 'stream-abc12345');
  check('SEC_RTMPS_AUTO_UPGRADE', upgraded.ok && upgraded.usesTls && upgraded.targetUrl.startsWith('rtmps://'), 'Auto-upgraded TikTok ingest to RTMPS');

  // 3. Boot isolated server.js
  const serverMod = require(path.join(repoDir, 'server.js'));
  await new Promise((r) => setTimeout(r, 1500));

  // 4. Verify /takes/* blocks workspace secrets (.json, .vault)
  await httpReq({
    method: 'POST',
    reqPath: '/security/ingest-vault',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rtmpsUrl: 'rtmps://push-rtmp-f5-va01.tiktokcdn.com/stage', streamKey: 'stream-SECRET999' })
  });
  const pinProbe = await httpReq({ reqPath: '/takes/deck_controller_config.json' });
  const vaultProbe = await httpReq({ reqPath: '/takes/secure_ingest.vault' });
  check('SEC_TAKES_BLOCKS_SECRETS', pinProbe.status === 403 && vaultProbe.status === 403, `pin=${pinProbe.status}, vault=${vaultProbe.status}`);

  // 5. Verify cross-origin CSRF & sessionToken exfiltration blocked
  const evilState = await httpReq({ reqPath: '/state', headers: { Origin: 'https://evil-attacker.example' } });
  const evilFeed = await httpReq({
    method: 'POST',
    reqPath: '/update-feed',
    headers: { 'Content-Type': 'application/json', Origin: 'https://evil-attacker.example' },
    body: JSON.stringify({ feedUrl: 'http://evil/update' })
  });
  check('SEC_CORS_AND_CSRF_BLOCKED', evilState.status === 403 && !evilState.headers['access-control-allow-origin'] && evilFeed.status === 403, `evilState=${evilState.status}, evilFeed=${evilFeed.status}`);

  // 6. Verify 413 Payload Too Large protection on oversized JSON
  const hugeJson = JSON.stringify({ pad: 'x'.repeat(2.4 * 1024 * 1024) });
  const oversizeRes = await httpReq({
    method: 'POST',
    reqPath: '/api/auction/action',
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(hugeJson) },
    body: hugeJson
  });
  check('SEC_BODY_LIMIT_413', oversizeRes.status === 413, `status=${oversizeRes.status}`);

  // 7. Verify RFC-7233 Range streaming & malformed Range safety on /takes/*
  const sampleMp4 = path.join(tmpDataDir, 'workspace', 'sample_test.mp4');
  fs.writeFileSync(sampleMp4, Buffer.alloc(100, 0x42));
  const rClamp = await httpReq({ reqPath: '/takes/sample_test.mp4', headers: { Range: 'bytes=0-10485759' } });
  const rBad = await httpReq({ reqPath: '/takes/sample_test.mp4', headers: { Range: 'bytes=0-abc' } });
  const rOob = await httpReq({ reqPath: '/takes/sample_test.mp4', headers: { Range: 'bytes=500-600' } });
  const rSuf = await httpReq({ reqPath: '/takes/sample_test.mp4', headers: { Range: 'bytes=-20' } });
  check('BUG_RANGE_STREAMING_SAFE', rClamp.status === 206 && rClamp.buf.length === 100 && rBad.status === 416 && rOob.status === 416 && rSuf.status === 206 && rSuf.buf.length === 20, `clamp=${rClamp.buf.length}B, bad=${rBad.status}, oob=${rOob.status}, suffix=${rSuf.buf.length}B`);

  // 8. Verify Auction RFC-4180 Quoted CSV & Bid Cap + Compliance Guard
  const csv = 'Lot#,Title,Condition,StartBid,Increment,DurationSec,SKU\n#201,"Tumbler, 30oz Matte Slate","Mint, Sealed",25,5,30,1';
  const csvRes = JSON.parse((await httpReq({
    method: 'POST',
    reqPath: '/api/auction/action',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'import_csv', csvText: csv })
  })).text);
  check('BUG_AUCTION_RFC4180_CSV', csvRes.ok && csvRes.state.lots[0].title === 'Tumbler, 30oz Matte Slate' && csvRes.state.lots[0].startBid === 25, JSON.stringify(csvRes.state && csvRes.state.lots[0]));

  const capRes = JSON.parse((await httpReq({
    method: 'POST',
    reqPath: '/api/auction/action',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'bid', customAmount: 999999999999, bidder: 'whale' })
  })).text);
  check('BUG_AUCTION_BID_CAPPED', capRes.auction.currentBid <= 999999, `currentBid=${capRes.auction.currentBid}`);
  check('SEC_COMPLIANCE_VENMO_BLOCKED', !auditLiveOverlayCompliance('DM me on Venmo or CashApp').compliant, 'Venmo/CashApp blocked');

  // 9. Verify Scorecard 10s Ring-Buffer Throttle
  const tracker = new LiveSessionScorecardTracker(path.join(tmpDataDir, 'workspace'));
  tracker.start('rtmps', { viewers: 500, ordersTotal: 0 });
  for (let i = 0; i < 800; i++) tracker.recordSample({ viewers: 10, ordersTotal: 1 });
  const sc = tracker.finish({ viewers: 100, ordersTotal: 5 });
  check('BUG_SCORECARD_10S_THROTTLE', tracker.samples.length === 2 && sc.peakViewers === 500 && sc.avgViewers === 300, `samples=${tracker.samples.length}, avg=${sc.avgViewers}`);

  // 10. Verify Zero Orphaned PowerShell Child Processes After shutdownStudioServer()
  serverMod.shutdownStudioServer();
  await new Promise((r) => setTimeout(r, 1200));
  const afterProcs = listChildProcesses(process.pid).filter((p) => /powershell/i.test(p.Name || '') && /native_warm_wav_stt/i.test(p.CommandLine || ''));
  check('LEAK_ZERO_ORPHAN_POWERSHELL', afterProcs.length === 0, `Remaining STT workers=${afterProcs.length}`);

  try { fs.rmSync(tmpDataDir, { recursive: true, force: true }); } catch (_) {}
  console.log(`\nALL_${passed}_AUTOMATED_TESTS_PASSED`);
  process.exit(0);
})().catch((err) => {
  console.error('TEST_SUITE_FAILED:', err);
  process.exit(1);
});
