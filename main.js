const { app, BrowserWindow, session, shell, screen, desktopCapturer } = require("electron");
const path = require("path");
const fs = require("fs");
const http = require("http");

// Auto-grant webcam & microphone access at the Chromium engine level (Zero permission popups)
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
app.commandLine.appendSwitch("enable-usermedia-screen-capturing");

const STUDIO_PORT = 3100;
const STUDIO_URL = `http://127.0.0.1:${STUDIO_PORT}/`;
const DEFAULT_UPDATE_FEED_URL = "https://xlexhibitproduction.com/studio-updates/";
let mainWindow = null;
let updatePollInterval = null;

function checkServerReady() {
  return new Promise((resolve) => {
    const req = http.get(`${STUDIO_URL}state`, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on("error", () => resolve(false));
    req.setTimeout(900, () => {
      req.destroy();
      resolve(false);
    });
  });
}

let embeddedServerMod = null;

async function ensureBackendServer() {
  try {
    process.env.XL_STUDIO_DATA_DIR = app.getPath("userData");
  } catch (e) {}

  const alreadyUp = await checkServerReady();
  if (alreadyUp) return;

  try {
    embeddedServerMod = require(path.join(__dirname, "server.js"));
  } catch (e) {
    console.error("Failed to start embedded studio server:", e);
  }

  for (let i = 0; i < 30; i++) {
    if (await checkServerReady()) return;
    await new Promise((r) => setTimeout(r, 200));
  }
}

function configurePermissions() {
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    callback(true);
  });
  session.defaultSession.setPermissionCheckHandler(() => {
    return true;
  });
  if (typeof session.defaultSession.setDisplayMediaRequestHandler === "function") {
    session.defaultSession.setDisplayMediaRequestHandler((request, callback) => {
      desktopCapturer
        .getSources({ types: ["screen"] })
        .then((sources) => {
          if (sources && sources.length > 0) {
            callback({ video: sources[0], audio: "loopback" });
          } else {
            callback({});
          }
        })
        .catch(() => callback({}));
    });
  }
}

function getConfiguredUpdateFeedUrl() {
  if (process.env.XL_UPDATE_URL) return process.env.XL_UPDATE_URL;
  try {
    const cfgPath = path.join(app.getPath("userData"), "workspace", "update_config.json");
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
      if (parsed && typeof parsed.feedUrl === "string" && parsed.feedUrl.startsWith("http")) {
        return parsed.feedUrl;
      }
    }
  } catch (e) {}
  return DEFAULT_UPDATE_FEED_URL;
}

function broadcastUpdateState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  try {
    const payload = JSON.stringify(global.xlUpdaterState || {});
    mainWindow.webContents
      .executeJavaScript(`if (typeof window.onStudioUpdateEvent === "function") { window.onStudioUpdateEvent(${payload}); }`)
      .catch(() => {});
  } catch (e) {}
}

function setupAutoUpdater() {
  const currentVersion = app.getVersion ? app.getVersion() : "1.0.0";
  const feedUrl = getConfiguredUpdateFeedUrl();

  global.xlUpdaterState = {
    status: "idle",
    currentVersion,
    latestVersion: currentVersion,
    percent: 0,
    transferredBytes: 0,
    totalBytes: 0,
    bytesPerSecond: 0,
    releaseDate: null,
    feedUrl,
    lastCheckedAt: null,
    message: `v${currentVersion}`
  };

  let autoUpdater = null;
  try {
    autoUpdater = require("electron-updater").autoUpdater;
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.allowDowngrade = false;
    try {
      autoUpdater.setFeedURL({ provider: "generic", url: feedUrl });
    } catch (e) {}

    autoUpdater.on("checking-for-update", () => {
      Object.assign(global.xlUpdaterState, {
        status: "checking",
        lastCheckedAt: new Date().toISOString(),
        message: "Checking for updates..."
      });
      broadcastUpdateState();
    });

    autoUpdater.on("update-available", (info) => {
      const nextVer = (info && info.version) || "new";
      Object.assign(global.xlUpdaterState, {
        status: "available",
        latestVersion: nextVer,
        releaseDate: (info && info.releaseDate) || null,
        percent: 0,
        lastCheckedAt: new Date().toISOString(),
        message: `Downloading v${nextVer}...`
      });
      broadcastUpdateState();
    });

    autoUpdater.on("update-not-available", (info) => {
      Object.assign(global.xlUpdaterState, {
        status: "up-to-date",
        latestVersion: (info && info.version) || currentVersion,
        percent: 0,
        lastCheckedAt: new Date().toISOString(),
        message: `v${currentVersion} Up to Date`
      });
      broadcastUpdateState();
    });

    autoUpdater.on("download-progress", (prog) => {
      const pct = Math.max(0, Math.min(100, Math.round((prog && prog.percent) || 0)));
      Object.assign(global.xlUpdaterState, {
        status: "downloading",
        percent: pct,
        transferredBytes: (prog && prog.transferred) || 0,
        totalBytes: (prog && prog.total) || 0,
        bytesPerSecond: (prog && prog.bytesPerSecond) || 0,
        message: `Downloading v${global.xlUpdaterState.latestVersion} (${pct}%)`
      });
      broadcastUpdateState();
    });

    autoUpdater.on("update-downloaded", (info) => {
      const nextVer = (info && info.version) || global.xlUpdaterState.latestVersion;
      Object.assign(global.xlUpdaterState, {
        status: "downloaded",
        latestVersion: nextVer,
        percent: 100,
        lastCheckedAt: new Date().toISOString(),
        message: `Install Update v${nextVer}`
      });
      broadcastUpdateState();
    });

    autoUpdater.on("error", (err) => {
      const errMsg = String((err && err.message) || err || "");
      // If the update feed has no newer package published yet or is unreachable, keep status clean
      if (global.xlUpdaterState.status !== "downloaded") {
        Object.assign(global.xlUpdaterState, {
          status: "up-to-date",
          lastCheckedAt: new Date().toISOString(),
          lastError: errMsg,
          message: `v${currentVersion} Up to Date`
        });
      }
      broadcastUpdateState();
    });
  } catch (e) {}

  global.xlUpdaterController = {
    getState: () => global.xlUpdaterState,
    setFeedUrl: (newUrl) => {
      if (!newUrl || typeof newUrl !== "string" || !newUrl.startsWith("http")) return global.xlUpdaterState;
      global.xlUpdaterState.feedUrl = newUrl;
      try {
        const cfgDir = path.join(app.getPath("userData"), "workspace");
        if (!fs.existsSync(cfgDir)) fs.mkdirSync(cfgDir, { recursive: true });
        fs.writeFileSync(path.join(cfgDir, "update_config.json"), JSON.stringify({ feedUrl: newUrl }, null, 2), "utf8");
        if (autoUpdater) autoUpdater.setFeedURL({ provider: "generic", url: newUrl });
      } catch (e) {}
      broadcastUpdateState();
      return global.xlUpdaterState;
    },
    checkForUpdates: async () => {
      if (global.xlUpdaterState.status === "downloading" || global.xlUpdaterState.status === "downloaded") {
        return global.xlUpdaterState;
      }
      Object.assign(global.xlUpdaterState, {
        status: "checking",
        lastCheckedAt: new Date().toISOString(),
        message: "Checking for updates..."
      });
      broadcastUpdateState();

      if (autoUpdater && app.isPackaged) {
        try {
          await autoUpdater.checkForUpdates();
        } catch (e) {
          if (global.xlUpdaterState.status === "checking") {
            Object.assign(global.xlUpdaterState, {
              status: "up-to-date",
              lastCheckedAt: new Date().toISOString(),
              message: `v${currentVersion} Up to Date`
            });
            broadcastUpdateState();
          }
        }
      } else {
        Object.assign(global.xlUpdaterState, {
          status: "up-to-date",
          lastCheckedAt: new Date().toISOString(),
          message: `v${currentVersion} Up to Date`
        });
        broadcastUpdateState();
      }
      return global.xlUpdaterState;
    },
    quitAndInstall: () => {
      if (autoUpdater && global.xlUpdaterState.status === "downloaded") {
        if (embeddedServerMod && typeof embeddedServerMod.shutdownStudioServer === "function") {
          try { embeddedServerMod.shutdownStudioServer(); } catch (e) {}
        }
        setImmediate(() => {
          try {
            autoUpdater.quitAndInstall(false, true);
          } catch (e) {}
        });
        return true;
      }
      return false;
    },
    launchUninstaller: () => {
      try {
        const { spawn } = require("child_process");
        const os = require("os");
        const srcUninst = path.join(__dirname, "assets", "Uninstall XL Creator Studio.exe");
        const tmpUninst = path.join(os.tmpdir(), "Uninstall XL Creator Studio.exe");
        if (fs.existsSync(srcUninst)) {
          fs.copyFileSync(srcUninst, tmpUninst);
          const child = spawn(tmpUninst, [], { detached: true, stdio: "ignore", windowsHide: false });
          child.unref();
          setTimeout(() => {
            if (embeddedServerMod && typeof embeddedServerMod.shutdownStudioServer === "function") {
              try { embeddedServerMod.shutdownStudioServer(); } catch (e) {}
            }
            app.quit();
          }, 250);
          return true;
        }
      } catch (e) {}
      return false;
    }
  };

  // Initial background check 4s after launch + periodic check every 4 hours
  setTimeout(() => {
    if (global.xlUpdaterController) {
      global.xlUpdaterController.checkForUpdates().catch(() => {});
    }
  }, 4000);

  if (updatePollInterval) clearInterval(updatePollInterval);
  updatePollInterval = setInterval(() => {
    if (global.xlUpdaterController) {
      global.xlUpdaterController.checkForUpdates().catch(() => {});
    }
  }, 4 * 60 * 60 * 1000);
}

async function createWindow() {
  await ensureBackendServer();
  configurePermissions();

  let savedNormalBounds = { width: 1520, height: 940 };
  let currentWindowMode = "normal";
  let currentStripOpacity = 0.94;

  mainWindow = new BrowserWindow({
    title: "XL Creator Studio",
    width: 1520,
    height: 940,
    minWidth: 960,
    minHeight: 680,
    backgroundColor: "#06090f",
    autoHideMenuBar: true,
    icon: path.join(__dirname, "assets", "icon.ico"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  savedNormalBounds = mainWindow.getBounds();

  global.xlWindowController = {
    getState: () => ({
      mode: currentWindowMode,
      opacity: currentStripOpacity
    }),
    setWindowMode: (mode, opts = {}) => {
      if (!mainWindow || mainWindow.isDestroyed()) {
        return { mode: currentWindowMode, opacity: currentStripOpacity };
      }
      const nextOpacity =
        typeof opts.opacity === "number" && Number.isFinite(opts.opacity)
          ? Math.max(0.45, Math.min(1, opts.opacity))
          : currentStripOpacity;
      currentStripOpacity = nextOpacity;

      if (mode === "strip") {
        if (currentWindowMode !== "strip") {
          if (mainWindow.isMaximized()) mainWindow.unmaximize();
          savedNormalBounds = mainWindow.getBounds();
        }
        currentWindowMode = "strip";
        const disp = screen.getDisplayMatching(mainWindow.getBounds()) || screen.getPrimaryDisplay();
        const wa = disp.workArea;
        const stripW = Math.min(860, Math.max(520, Math.round(wa.width * 0.56)));
        const stripH = 168;
        const stripX = Math.round(wa.x + (wa.width - stripW) / 2);
        const stripY = Math.round(wa.y + 4);

        mainWindow.setMinimumSize(460, 120);
        mainWindow.setBounds({ x: stripX, y: stripY, width: stripW, height: stripH }, true);
        mainWindow.setAlwaysOnTop(true, "floating");
        mainWindow.setOpacity(currentStripOpacity);
      } else {
        currentWindowMode = "normal";
        mainWindow.setAlwaysOnTop(false);
        mainWindow.setOpacity(1.0);
        mainWindow.setMinimumSize(960, 680);
        if (savedNormalBounds && savedNormalBounds.width >= 960 && savedNormalBounds.height >= 680) {
          mainWindow.setBounds(savedNormalBounds, true);
        } else {
          mainWindow.setSize(1520, 940, true);
          mainWindow.center();
        }
      }
      return { mode: currentWindowMode, opacity: currentStripOpacity };
    }
  };

  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadURL(STUDIO_URL);

  // Automatically connect camera & studio audio on startup (respecting saved Camera-Off OBS mode)
  mainWindow.webContents.on("did-finish-load", () => {
    mainWindow.webContents
      .executeJavaScript(
        `if (typeof connectCameraAndMic === "function") {
          var _savedVid = "";
          try { _savedVid = localStorage.getItem("xl_preferred_video_id") || ""; } catch (e) {}
          connectCameraAndMic(_savedVid === "__none__" ? "__none__" : undefined).catch(function() {});
        }`
      )
      .catch(() => {});
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("http://127.0.0.1") || url.startsWith("http://localhost")) {
      return { action: "allow" };
    }
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
    if (liveManagerWindow && !liveManagerWindow.isDestroyed()) {
      try { liveManagerWindow.close(); } catch (e) {}
    }
  });

  // Companion TikTok LIVE Manager / Seller Center LIVE Console Window + Live DOM Telemetry Reader
  let liveManagerWindow = null;
  let liveManagerPollTimer = null;

  const LIVE_MANAGER_OBSERVER_SCRIPT = `
    (function() {
      try {
        var out = { managerLinked: true, newChats: [] };
        var host = location.hostname || '';
        if (/login|passport/i.test(location.pathname || '')) {
          out.statusText = 'Sign in to TikTok LIVE Manager window...';
          return out;
        }
        out.statusText = host.indexOf('seller') !== -1 ? 'TikTok Shop Console Linked' : 'TikTok LIVE Manager Linked';

        // 1. Scan visible KPI label/value pairs (Orders, Viewers, Buyers, GMV)
        var parseCompactInt = function(raw) {
          var s = String(raw || '').replace(/,/g, '').trim();
          var m = s.match(/^([0-9]+(?:\\.[0-9]+)?)\\s*([kKmM])?$/);
          if (!m) return null;
          var n = parseFloat(m[1]);
          if (!isFinite(n)) return null;
          var suf = (m[2] || '').toLowerCase();
          if (suf === 'k') n *= 1000;
          if (suf === 'm') n *= 1000000;
          return Math.round(n);
        };

        var allLeaf = Array.from(document.querySelectorAll('div, span, p, dt, th, label'));
        for (var i = 0; i < allLeaf.length && i < 1600; i++) {
          var el = allLeaf[i];
          if (el.children.length > 1) continue;
          var t = (el.textContent || '').trim();
          if (!t || t.length > 36) continue;

          if (/^(LIVE orders|Paid orders|Created orders|Orders|Items sold|Units sold)$/i.test(t)) {
            var sib = el.nextElementSibling || (el.parentElement && el.parentElement.nextElementSibling);
            var valTxt = sib ? (sib.textContent || '').trim() : '';
            var parsedOrd = parseCompactInt(valTxt);
            if (parsedOrd !== null) out.ordersTotal = parsedOrd;
          } else if (/^(Current viewers|Concurrent viewers|Viewers)$/i.test(t)) {
            var sibV = el.nextElementSibling || (el.parentElement && el.parentElement.nextElementSibling);
            var parsedV = parseCompactInt(sibV ? sibV.textContent : '');
            if (parsedV !== null) out.viewers = parsedV;
          } else if (/^(Buyers|Customers)$/i.test(t)) {
            var sibB = el.nextElementSibling || (el.parentElement && el.parentElement.nextElementSibling);
            var parsedB = parseCompactInt(sibB ? sibB.textContent : '');
            if (parsedB !== null) out.buyersTotal = parsedB;
          } else if (/^(GMV|LIVE GMV|Direct GMV)$/i.test(t)) {
            var sibG = el.nextElementSibling || (el.parentElement && el.parentElement.nextElementSibling);
            var gTxt = sibG ? (sibG.textContent || '').trim() : '';
            if (/^\\$[0-9,.]+/.test(gTxt)) out.gmvText = gTxt.split(/\\s+/)[0];
          }
        }

        // 2. Detect Active / Pinned Product Title & Price in LIVE Manager Product List
        var pinBadges = allLeaf.filter(function(n) {
          var tx = (n.textContent || '').trim();
          return /^(Pinned|Pinning|Promoting|CurrentPinned)$/i.test(tx);
        });
        if (pinBadges.length > 0) {
          var card = pinBadges[0].closest('tr, li, [class*="product"], [class*="item"], [class*="card"]') || pinBadges[0].parentElement?.parentElement;
          if (card) {
            var cardText = (card.innerText || '').split(/\\r?\\n/).map(function(s){ return s.trim(); }).filter(Boolean);
            var priceLine = cardText.find(function(s){ return /^\\$[0-9]+(?:\\.[0-9]{2})?/.test(s); }) || '';
            var titleLine = cardText.find(function(s){
              return s.length >= 8 && !/^(Pinned|Pinning|Promoting|Unpin|Flash|Stock|Sold|\\$)/i.test(s);
            }) || '';
            var numLine = cardText.find(function(s){ return /^#?[0-9]{1,3}$/.test(s); }) || '';
            if (titleLine) {
              out.pinnedProduct = {
                title: titleLine.slice(0, 72),
                price: priceLine.match(/^\\$[0-9]+(?:\\.[0-9]{2})?/)?.[0] || '',
                index: numLine.replace('#', '')
              };
            }
          }
        }

        // 3. Detect Active Flash Sale / Flash Deal Countdown (MM:SS or HH:MM:SS)
        var bodyTxt = document.body ? (document.body.innerText || '') : '';
        var flashMatch = bodyTxt.match(/Flash\\s*(?:Sale|Deal|Price)[\\s\\S]{0,60}?\\b(?:(\\d{1,2}):)?(\\d{2}):(\\d{2})\\b/i);
        if (flashMatch) {
          var hh = parseInt(flashMatch[1] || '0', 10) || 0;
          var mm = parseInt(flashMatch[2] || '0', 10) || 0;
          var ss = parseInt(flashMatch[3] || '0', 10) || 0;
          var rem = hh * 3600 + mm * 60 + ss;
          if (rem > 0 && rem < 86400) out.flashRemainingSec = rem;
        }

        // 4. Extract Recent Chat Rows for Live A/B Poll Voting
        window.__xlSeenDomChatIds = window.__xlSeenDomChatIds || [];
        var chatNodes = document.querySelectorAll('[data-e2e*="chat-message"], [class*="ChatMessage"], [class*="chat-item"], [class*="comment-item"]');
        for (var c = Math.max(0, chatNodes.length - 25); c < chatNodes.length; c++) {
          var cn = chatNodes[c];
          var rawLine = (cn.innerText || '').replace(/\\s+/g, ' ').trim();
          if (!rawLine || rawLine.length > 180) continue;
          if (window.__xlSeenDomChatIds.indexOf(rawLine) !== -1) continue;
          window.__xlSeenDomChatIds.push(rawLine);
          if (window.__xlSeenDomChatIds.length > 120) window.__xlSeenDomChatIds.shift();
          var parts = rawLine.split(':');
          var author = parts.length > 1 ? parts[0].trim().slice(0, 32) : 'viewer';
          var msg = parts.length > 1 ? parts.slice(1).join(':').trim() : rawLine;
          if (msg) out.newChats.push({ author: author, comment: msg });
        }

        // 5. Detect RTMPS Server URL & Stream Key if Stream Setup Modal is Open
        var inputs = Array.from(document.querySelectorAll('input'));
        for (var k = 0; k < inputs.length; k++) {
          var val = (inputs[k].value || '').trim();
          if (/^rtmps?:\\/\\//i.test(val)) {
            out.detectedRtmpsUrl = val;
            if (inputs[k + 1] && (inputs[k + 1].value || '').trim().length >= 8) {
              out.detectedStreamKey = (inputs[k + 1].value || '').trim();
            }
          }
        }
        return out;
      } catch (err) {
        return null;
      }
    })();
  `;

  global.xlLiveManagerController = {
    isOpen: () => Boolean(liveManagerWindow && !liveManagerWindow.isDestroyed()),
    openWindow: (target = "livecenter", opts = {}) => {
      const targetUrl =
        target === "shop_console"
          ? "https://seller-us.tiktok.com/compass/live-Streaming"
          : "https://livecenter.tiktok.com/";
      const openHidden = Boolean(opts && opts.background);

      if (liveManagerWindow && !liveManagerWindow.isDestroyed()) {
        if (!openHidden) {
          liveManagerWindow.loadURL(targetUrl).catch(() => {});
          if (liveManagerWindow.isMinimized()) liveManagerWindow.restore();
          liveManagerWindow.show();
          liveManagerWindow.focus();
        }
        return { open: true, url: targetUrl };
      }

      liveManagerWindow = new BrowserWindow({
        title: "TikTok LIVE Manager — Linked to XL Creator Studio",
        width: 1180,
        height: 840,
        show: !openHidden,
        backgroundColor: "#0b101b",
        autoHideMenuBar: true,
        icon: path.join(__dirname, "assets", "icon.ico"),
        webPreferences: {
          partition: "persist:tiktok_live_manager",
          contextIsolation: true,
          nodeIntegration: false,
          backgroundThrottling: false
        }
      });

      // Standard Chromium UA string so TikTok's web bundle serves its desktop console cleanly
      const cleanUa = liveManagerWindow.webContents
        .getUserAgent()
        .replace(/\s*Electron\/[^\s]+/i, "")
        .replace(/\s*xl-creator-studio\/[^\s]+/i, "");
      liveManagerWindow.webContents.setUserAgent(cleanUa);
      liveManagerWindow.loadURL(targetUrl).catch(() => {});

      if (liveManagerPollTimer) clearInterval(liveManagerPollTimer);
      liveManagerPollTimer = setInterval(() => {
        if (!liveManagerWindow || liveManagerWindow.isDestroyed()) return;
        liveManagerWindow.webContents
          .executeJavaScript(LIVE_MANAGER_OBSERVER_SCRIPT)
          .then((patch) => {
            if (patch && typeof global.xlIngestLiveTelemetry === "function") {
              global.xlIngestLiveTelemetry(patch);
            }
          })
          .catch(() => {});
      }, 1500);

      liveManagerWindow.on("closed", () => {
        if (liveManagerPollTimer) {
          clearInterval(liveManagerPollTimer);
          liveManagerPollTimer = null;
        }
        liveManagerWindow = null;
        if (typeof global.xlIngestLiveTelemetry === "function") {
          global.xlIngestLiveTelemetry({ managerLinked: false, statusText: "LIVE Manager closed" });
        }
      });

      return { open: true, url: targetUrl };
    },
    sendChatMessage: async (rawMessage) => {
      const msg = String(rawMessage || "").trim();
      if (!msg) return { ok: false, relayed: false, error: "Empty message" };

      if (!liveManagerWindow || liveManagerWindow.isDestroyed()) {
        return {
          ok: true,
          relayed: false,
          note: "Posted locally • Click Open LIVE Manager once to relay host replies to TikTok"
        };
      }

      try {
        const result = await liveManagerWindow.webContents.executeJavaScript(`
          (function() {
            var text = ${JSON.stringify(msg)};
            if (/login|passport/i.test(location.pathname || '')) {
              return { relayed: false, needsLogin: true, note: 'Sign in to LIVE Manager window to post replies on TikTok' };
            }
            var selectors = [
              '[data-e2e*="chat-input"] textarea',
              '[data-e2e*="chat-input"] input',
              '[data-e2e*="chat-input"][contenteditable="true"]',
              '[data-e2e*="comment-input"] textarea',
              '[data-e2e*="comment-input"] [contenteditable="true"]',
              'textarea[placeholder*="comment" i]',
              'textarea[placeholder*="chat" i]',
              'textarea[placeholder*="say" i]',
              'textarea[placeholder*="message" i]',
              'input[placeholder*="comment" i]',
              'input[placeholder*="chat" i]',
              'input[placeholder*="say" i]',
              '[contenteditable="true"][role="textbox"]'
            ];
            var el = null;
            for (var i = 0; i < selectors.length; i++) {
              var found = document.querySelector(selectors[i]);
              if (found && found.offsetParent !== null) { el = found; break; }
            }
            if (!el) {
              return { relayed: false, note: 'Posted locally • Open active stream in LIVE Manager to relay to TikTok' };
            }
            el.focus();
            if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
              var proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
              var desc = Object.getOwnPropertyDescriptor(proto, 'value');
              if (desc && desc.set) desc.set.call(el, text);
              else el.value = text;
              el.dispatchEvent(new Event('input', { bubbles: true }));
              el.dispatchEvent(new Event('change', { bubbles: true }));
            } else {
              el.innerHTML = '';
              document.execCommand('insertText', false, text);
              el.dispatchEvent(new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }));
            }
            var sendSelectors = [
              '[data-e2e*="chat-send"]',
              '[data-e2e*="comment-post"]',
              '[data-e2e*="send-btn"]',
              'button[aria-label*="Send" i]'
            ];
            var clicked = false;
            for (var s = 0; s < sendSelectors.length; s++) {
              var sb = document.querySelector(sendSelectors[s]);
              if (sb && !sb.disabled) { sb.click(); clicked = true; break; }
            }
            if (!clicked) {
              var parentForm = el.closest('form, [class*="chat-input"], [class*="CommentInput"], [class*="input-wrap"]') || el.parentElement;
              if (parentForm) {
                var btns = Array.from(parentForm.querySelectorAll('button, [role="button"]'));
                var sendBtn = btns.find(function(b) { return /^(send|post|reply)$/i.test((b.textContent || '').trim()); }) || btns[btns.length - 1];
                if (sendBtn && !sendBtn.disabled) { sendBtn.click(); clicked = true; }
              }
            }
            if (!clicked) {
              var evInit = { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true };
              el.dispatchEvent(new KeyboardEvent('keydown', evInit));
              el.dispatchEvent(new KeyboardEvent('keypress', evInit));
              el.dispatchEvent(new KeyboardEvent('keyup', evInit));
            }
            return { relayed: true, note: 'Sent to TikTok LIVE chat' };
          })();
        `);

        if (result && result.needsLogin && liveManagerWindow && !liveManagerWindow.isDestroyed()) {
          liveManagerWindow.show();
          liveManagerWindow.focus();
        } else if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isFocused()) {
          mainWindow.focus();
        }
        return Object.assign({ ok: true }, result || { relayed: false });
      } catch (e) {
        return { ok: true, relayed: false, note: "Posted in studio feed" };
      }
    }
  };

  setupAutoUpdater();
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(createWindow);

  app.on("before-quit", () => {
    if (updatePollInterval) {
      clearInterval(updatePollInterval);
      updatePollInterval = null;
    }
    if (embeddedServerMod && typeof embeddedServerMod.shutdownStudioServer === "function") {
      try { embeddedServerMod.shutdownStudioServer(); } catch (e) {}
    }
  });

  app.on("window-all-closed", () => {
    if (updatePollInterval) {
      clearInterval(updatePollInterval);
      updatePollInterval = null;
    }
    if (embeddedServerMod && typeof embeddedServerMod.shutdownStudioServer === "function") {
      try { embeddedServerMod.shutdownStudioServer(); } catch (e) {}
    }
    app.quit();
  });
}
