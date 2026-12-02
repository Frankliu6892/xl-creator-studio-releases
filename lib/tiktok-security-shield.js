const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const os = require('os');
const net = require('net');

const TIKTOK_INGEST_HOST_RE = /(^|\.)(tiktokcdn\.com|tiktokcdn-us\.com|tiktokcdn-eu\.com|tiktokv\.com|byteoversea\.com|ttlivecdn\.com|musical\.ly|tiktok\.com)$/i;
const TIKTOK_ALLOWED_WEB_ORIGIN_RE = /^https:\/\/([a-z0-9-]+\.)*(tiktok\.com|tiktokshop\.com|tiktokv\.com|byteoversea\.com|tiktokcdn\.com|tiktokcdn-us\.com|accounts\.google\.com|appleid\.apple\.com)(\/|$)/i;
const ALLOWED_PARTITION_PERMISSIONS = new Set([
  'media',
  'mediaKeySystem',
  'audioCapture',
  'videoCapture',
  'clipboard-sanitized-write',
  'clipboard-read',
  'notifications',
  'fullscreen'
]);

function redactStreamUrl(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .replace(/(rtmps?:\/\/[^/\s"']+\/[^/\s"']+\/)([^\s"']+)/gi, '$1[REDACTED_KEY]')
    .replace(/(stream-[a-z0-9_-]{6,})/gi, 'stream-[REDACTED]');
}

function isPrivateOrLoopbackHost(rawHost) {
  const h = String(rawHost || '').trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local')) return true;
  // Block octal (0177.0.0.1), hex (0x7f.0.0.1), or single-integer IPv4 encodings
  if (/^0[0-7]+(\.|$)/.test(h) || /^0x[0-9a-f]+/i.test(h) || /^\d+$/.test(h)) return true;

  // Unwrap IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (h.startsWith('::ffff:')) {
    const tail = h.slice(7);
    if (net.isIPv4(tail)) return isPrivateOrLoopbackHost(tail);
    // Hex pair form ::ffff:7f00:1 -> always block mapped IPv6 ingest hosts
    return true;
  }

  const ipVer = net.isIP(h);
  if (ipVer === 4) {
    const parts = h.split('.').map((x) => parseInt(x, 10));
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64/10
    return false;
  }
  if (ipVer === 6) {
    if (h === '::' || h === '::1') return true;
    if (/^(fc|fd|fe8|fe9|fea|feb)/i.test(h)) return true; // ULA fc00::/7 & link-local fe80::/10
    return false;
  }
  return false;
}

function isOfficialTikTokIngestHost(hostname) {
  return TIKTOK_INGEST_HOST_RE.test(String(hostname || '').trim());
}

function validateAndUpgradeRtmpsUrl(rawServerUrl, rawStreamKey = '') {
  const cleanServer = String(rawServerUrl || '').trim();
  const cleanKey = String(rawStreamKey || '').trim();

  if (!cleanServer) {
    return { ok: false, error: 'Enter a valid TikTok RTMPS Server URL.' };
  }
  if (/[\r\n\0\t`$;&|<>]/.test(cleanServer) || /[\r\n\0\t`$;&|<>]/.test(cleanKey)) {
    return { ok: false, error: 'Stream URL or Key contains invalid control characters.' };
  }

  let parsed;
  try {
    parsed = new URL(cleanServer);
  } catch (e) {
    return { ok: false, error: 'Malformed RTMP/RTMPS URL format.' };
  }

  const proto = parsed.protocol.toLowerCase();
  if (proto !== 'rtmps:' && proto !== 'rtmp:') {
    return { ok: false, error: 'Protocol must be rtmps:// (recommended) or rtmp://.' };
  }

  const hostname = parsed.hostname.toLowerCase();
  // Block SSRF to loopback / RFC-1918 private / link-local / ULA / mapped IPv6 / octal IPs
  if (process.env.XL_ALLOW_LOCAL_RTMP_TEST !== '1' && isPrivateOrLoopbackHost(hostname)) {
    return { ok: false, error: 'Local/private ingest addresses are blocked for security.' };
  }

  const isTikTokHost = isOfficialTikTokIngestHost(hostname);
  let autoUpgradedTls = false;

  // Enforce encrypted RTMPS on all TikTok ingest servers so stream keys never transmit in cleartext
  if (proto === 'rtmp:' && isTikTokHost) {
    parsed.protocol = 'rtmps:';
    if (parsed.port === '1935') {
      parsed.port = '443';
    }
    autoUpgradedTls = true;
  }

  const normalizedBase = parsed.toString().replace(/\/+$/, '');
  const fullTargetUrl = cleanKey ? `${normalizedBase}/${cleanKey.replace(/^\/+/, '')}` : normalizedBase;
  const usesTls = fullTargetUrl.toLowerCase().startsWith('rtmps://');

  return {
    ok: true,
    targetUrl: fullTargetUrl,
    normalizedServerUrl: normalizedBase,
    redactedUrl: redactStreamUrl(fullTargetUrl),
    isTikTokHost,
    usesTls,
    autoUpgradedTls,
    securityBadge: usesTls
      ? (isTikTokHost ? 'TLS Verified • Official TikTok Ingest' : 'TLS Encrypted RTMPS')
      : 'Custom RTMP (Unencrypted)'
  };
}

function deriveFallbackMachineKey() {
  const seed = `xl-studio-dpapi-fallback::${os.hostname()}::${os.userInfo().username}::${os.platform()}`;
  return crypto.createHash('sha256').update(seed).digest();
}

function createTikTokSecurityShield({ workspaceDir, safeStorageRef = null }) {
  const sessionToken = crypto.randomBytes(24).toString('hex');
  const vaultPath = path.join(workspaceDir, 'secure_ingest.vault');

  function encryptSecret(plainText) {
    const str = String(plainText || '');
    if (!str) return { mode: 'empty', data: '' };
    try {
      if (safeStorageRef && typeof safeStorageRef.isEncryptionAvailable === 'function' && safeStorageRef.isEncryptionAvailable()) {
        const encBuf = safeStorageRef.encryptString(str);
        return { mode: 'dpapi', data: encBuf.toString('base64') };
      }
    } catch (e) {}
    const iv = crypto.randomBytes(12);
    const key = deriveFallbackMachineKey();
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const enc = Buffer.concat([cipher.update(str, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return {
      mode: 'aes-256-gcm',
      data: `${iv.toString('base64')}.${tag.toString('base64')}.${enc.toString('base64')}`
    };
  }

  function decryptSecret(record) {
    if (!record || !record.data) return '';
    try {
      if (record.mode === 'dpapi' && safeStorageRef && typeof safeStorageRef.decryptString === 'function') {
        return safeStorageRef.decryptString(Buffer.from(record.data, 'base64'));
      }
      if (record.mode === 'aes-256-gcm') {
        const [ivB64, tagB64, encB64] = String(record.data).split('.');
        const decipher = crypto.createDecipheriv('aes-256-gcm', deriveFallbackMachineKey(), Buffer.from(ivB64, 'base64'));
        decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
        return Buffer.concat([decipher.update(Buffer.from(encB64, 'base64')), decipher.final()]).toString('utf8');
      }
    } catch (e) {}
    return '';
  }

  function saveIngestCredentials({ rtmpsUrl = '', streamKey = '' }) {
    try {
      fs.mkdirSync(workspaceDir, { recursive: true });
      const payload = {
        updatedAt: new Date().toISOString(),
        urlRec: encryptSecret(rtmpsUrl),
        keyRec: encryptSecret(streamKey)
      };
      fs.writeFileSync(vaultPath, JSON.stringify(payload, null, 2), { encoding: 'utf8', mode: 0o600 });
      return {
        ok: true,
        encryption: payload.keyRec.mode || payload.urlRec.mode || 'dpapi',
        hasSavedKey: Boolean(streamKey)
      };
    } catch (e) {
      return { ok: false, error: 'Failed to write encrypted ingest vault' };
    }
  }

  function loadIngestCredentials() {
    try {
      if (!fs.existsSync(vaultPath)) {
        return { ok: true, rtmpsUrl: '', streamKey: '', hasSavedKey: false, encryption: 'dpapi' };
      }
      const raw = JSON.parse(fs.readFileSync(vaultPath, 'utf8'));
      const rtmpsUrl = decryptSecret(raw.urlRec);
      const streamKey = decryptSecret(raw.keyRec);
      return {
        ok: true,
        rtmpsUrl,
        streamKey,
        hasSavedKey: Boolean(streamKey),
        encryption: (raw.keyRec && raw.keyRec.mode) || 'dpapi'
      };
    } catch (e) {
      return { ok: true, rtmpsUrl: '', streamKey: '', hasSavedKey: false, encryption: 'dpapi' };
    }
  }

  function clearIngestCredentials() {
    try {
      if (fs.existsSync(vaultPath)) fs.unlinkSync(vaultPath);
    } catch (e) {}
    return { ok: true, hasSavedKey: false };
  }

  function verifyLocalRequestOrigin(req) {
    const remote = String((req.socket && req.socket.remoteAddress) || '');
    const isLoopback = remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
    if (!isLoopback) {
      return { ok: false, reason: 'Non-loopback origin rejected' };
    }
    const headerTok = String(req.headers['x-xl-session-token'] || '').trim();
    if (headerTok && headerTok === sessionToken) {
      return { ok: true };
    }
    const origin = String(req.headers.origin || '').trim();
    // Block cross-site browser POSTs from arbitrary external websites while allowing local Studio window
    if (origin && !/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(origin)) {
      return { ok: false, reason: `Untrusted cross-site Origin blocked: ${origin}` };
    }
    return { ok: true };
  }

  return {
    sessionToken,
    vaultPath,
    saveIngestCredentials,
    loadIngestCredentials,
    clearIngestCredentials,
    verifyLocalRequestOrigin,
    validateAndUpgradeRtmpsUrl,
    redactStreamUrl
  };
}

function applyTikTokPartitionHardening(mgrSession, shellRef) {
  if (!mgrSession) return;
  const checkPerm = (permission) => ALLOWED_PARTITION_PERMISSIONS.has(String(permission || ''));
  mgrSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(checkPerm(permission));
  });
  mgrSession.setPermissionCheckHandler((_wc, permission) => checkPerm(permission));

  return {
    isAllowedTikTokNavigation: (targetUrl) => {
      const u = String(targetUrl || '').trim();
      if (!u || u === 'about:blank') return true;
      return TIKTOK_ALLOWED_WEB_ORIGIN_RE.test(u);
    },
    attachWindowGuards: (win) => {
      if (!win || !win.webContents) return;
      win.webContents.setWindowOpenHandler(({ url }) => {
        if (TIKTOK_ALLOWED_WEB_ORIGIN_RE.test(String(url || ''))) {
          return { action: 'allow' };
        }
        if (shellRef && /^https:\/\//i.test(String(url || ''))) {
          shellRef.openExternal(url).catch(() => {});
        }
        return { action: 'deny' };
      });
      win.webContents.on('will-navigate', (event, url) => {
        if (url && url !== 'about:blank' && !TIKTOK_ALLOWED_WEB_ORIGIN_RE.test(url)) {
          event.preventDefault();
        }
      });
    }
  };
}

module.exports = {
  createTikTokSecurityShield,
  validateAndUpgradeRtmpsUrl,
  redactStreamUrl,
  isOfficialTikTokIngestHost,
  applyTikTokPartitionHardening
};
