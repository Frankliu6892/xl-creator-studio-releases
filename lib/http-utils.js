// Centralized HTTP Security, Bounded Body Reader, Safe Path Resolver & RFC-7233 Range Streamer
const fs = require('fs');
const path = require('path');

const LOCAL_BROWSER_ORIGIN_RE = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i;
const LAN_PRIVATE_ORIGIN_RE = /^https?:\/\/(127\.0\.0\.1|localhost|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/i;

function isLoopbackSocket(req) {
  const remote = String((req && req.socket && req.socket.remoteAddress) || '');
  return remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
}

function isLanCompanionRoute(cleanUrl, rawUrl = '') {
  if (cleanUrl === '/deck' || cleanUrl.startsWith('/api/deck/')) return true;
  if (cleanUrl === '/mobile-cam' || cleanUrl.startsWith('/mobile-cam/')) return true;
  if (cleanUrl === '/public/touch_deck.html' || cleanUrl === '/public/mobile-cam.html') return true;
  if (cleanUrl === '/icon.svg' || cleanUrl === '/icon.ico' || cleanUrl === '/favicon.ico' || cleanUrl === '/icon.png') return true;
  if (cleanUrl === '/events/stream') return true;
  if (cleanUrl.startsWith('/takes/') && /[?&]download=1\b/.test(rawUrl)) return true;
  return false;
}

function applyStrictCors(req, res, cleanUrl) {
  const origin = String((req && req.headers && req.headers.origin) || '').trim();
  const allowLan = isLanCompanionRoute(cleanUrl, req.url || '');
  if (origin) {
    if (LOCAL_BROWSER_ORIGIN_RE.test(origin) || (allowLan && LAN_PRIVATE_ORIGIN_RE.test(origin))) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    }
  } else if (isLoopbackSocket(req)) {
    // Non-browser local requests (no Origin header) need no wildcard ACAO
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, X-Deck-Pin, X-Xl-Session-Token, X-Mode, X-Elapsed, X-Words, X-Preset, X-Trim, X-Cold-Open, X-Dynamic-Zoom, X-Music-Bed, X-Av-Delay-Ms, X-Color-Captions, X-Lens-Polish, X-Viral-Sfx, X-Ab-Badge, X-Font-Theme, X-Font-Case, X-Font-Backing, X-Font-Scale, X-Filename, X-Captions, X-Format, X-Episode, X-Burn-Hook, X-Hook-Banner, X-Hook-Mode, X-Hook-X, X-Hook-Y, X-Auto-Profile, X-Use-Active, X-Free-Lines'
  );
}

function verifyStudioRequest(req) {
  if (!isLoopbackSocket(req)) {
    return { ok: false, status: 403, error: 'Non-loopback network access blocked for security.' };
  }
  const origin = String((req && req.headers && req.headers.origin) || '').trim();
  if (origin && !LOCAL_BROWSER_ORIGIN_RE.test(origin)) {
    return { ok: false, status: 403, error: `Cross-origin request blocked: ${origin}` };
  }
  return { ok: true };
}

function readBoundedBody(req, res, maxBytes, cb) {
  const limit = Math.max(1024, Number(maxBytes) || 1024 * 1024);
  const chunks = [];
  let total = 0;
  let aborted = false;

  req.on('data', (chunk) => {
    if (aborted) return;
    total += chunk.length;
    if (total > limit) {
      aborted = true;
      chunks.length = 0;
      try {
        if (!res.headersSent) {
          const payload = Buffer.from(
            JSON.stringify({ ok: false, error: `Payload exceeds maximum size (${Math.round(limit / (1024 * 1024) || 1)}MB)` }),
            'utf8'
          );
          res.writeHead(413, {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Length': payload.length,
            'Connection': 'close'
          });
          res.write(payload);
        }
      } catch (_) {}
      let drained = 0;
      const finish413 = (force) => {
        try { if (!res.writableEnded) res.end(); } catch (_) {}
        if (force) {
          try { req.destroy(); } catch (_) {}
        }
      };
      req.on('data', (c) => {
        drained += c.length;
        if (drained > 16 * 1024 * 1024) finish413(true);
      });
      req.once('end', () => finish413(false));
      const killTimer = setTimeout(() => finish413(true), 1500);
      if (typeof killTimer.unref === 'function') killTimer.unref();
      return;
    }
    chunks.push(chunk);
  });

  req.on('end', () => {
    if (aborted) return;
    cb(null, Buffer.concat(chunks, total));
  });

  req.on('error', (err) => {
    if (aborted) return;
    aborted = true;
    cb(err);
  });
}

function resolveSafeChildPath(baseDir, untrustedRel) {
  const resolvedBase = path.resolve(baseDir);
  const decoded = (() => {
    try { return decodeURIComponent(String(untrustedRel || '')); } catch (_) { return String(untrustedRel || ''); }
  })();
  if (decoded.includes('\0')) return null;
  const cleaned = decoded.replace(/^[/\\]+/, '');
  const candidate = path.resolve(resolvedBase, cleaned);
  const prefix = resolvedBase.endsWith(path.sep) ? resolvedBase : resolvedBase + path.sep;
  if (candidate !== resolvedBase && !candidate.startsWith(prefix)) {
    return null;
  }
  return candidate;
}

function streamFileWithRange(req, res, filePath, mime, extraHeaders = {}) {
  let stat;
  try {
    stat = fs.statSync(filePath);
    if (!stat.isFile()) return false;
  } catch (_) {
    return false;
  }

  const total = stat.size;
  const rangeHeader = req.headers && req.headers.range;
  const baseHeaders = Object.assign(
    {
      'Accept-Ranges': 'bytes',
      'Content-Type': mime || 'application/octet-stream',
      'Connection': 'close'
    },
    extraHeaders
  );

  if (rangeHeader && !extraHeaders['Content-Disposition']?.startsWith('attachment')) {
    const m = /^bytes=(\d*)-(\d*)$/i.exec(String(rangeHeader).trim());
    if (!m || (m[1] === '' && m[2] === '')) {
      res.writeHead(416, {
        'Content-Range': `bytes */${total}`,
        'Content-Length': 0,
        'Connection': 'close'
      });
      res.end();
      return true;
    }

    let start;
    let end;
    if (m[1] === '') {
      // Suffix byte-range-spec: bytes=-N (last N bytes)
      const suffixLen = parseInt(m[2], 10);
      if (!Number.isFinite(suffixLen) || suffixLen <= 0 || total === 0) {
        res.writeHead(416, { 'Content-Range': `bytes */${total}`, 'Content-Length': 0, 'Connection': 'close' });
        res.end();
        return true;
      }
      start = Math.max(0, total - suffixLen);
      end = total - 1;
    } else {
      start = parseInt(m[1], 10);
      end = m[2] !== '' ? Math.min(total - 1, parseInt(m[2], 10)) : total - 1;
    }

    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= total || end < start) {
      res.writeHead(416, {
        'Content-Range': `bytes */${total}`,
        'Content-Length': 0,
        'Connection': 'close'
      });
      res.end();
      return true;
    }

    const chunkLen = end - start + 1;
    res.writeHead(
      206,
      Object.assign({}, baseHeaders, {
        'Content-Range': `bytes ${start}-${end}/${total}`,
        'Content-Length': chunkLen
      })
    );
    const stream = fs.createReadStream(filePath, { start, end });
    stream.on('error', () => { try { res.destroy(); } catch (_) {} });
    res.on('close', () => { try { stream.destroy(); } catch (_) {} });
    stream.pipe(res);
    return true;
  }

  res.writeHead(200, Object.assign({}, baseHeaders, { 'Content-Length': total }));
  if (total === 0) {
    res.end();
    return true;
  }
  const stream = fs.createReadStream(filePath);
  stream.on('error', () => { try { res.destroy(); } catch (_) {} });
  res.on('close', () => { try { stream.destroy(); } catch (_) {} });
  stream.pipe(res);
  return true;
}

module.exports = {
  isLoopbackSocket,
  isLanCompanionRoute,
  applyStrictCors,
  verifyStudioRequest,
  readBoundedBody,
  resolveSafeChildPath,
  streamFileWithRange
};
