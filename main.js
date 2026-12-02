const { app, BrowserWindow, dialog, session, shell, screen, desktopCapturer, ipcMain, globalShortcut, safeStorage } = require("electron");
const path = require("path");
const fs = require("fs");
const http = require("http");
const crypto = require("crypto");
const { LIVE_MANAGER_OBSERVER_V3_SCRIPT, buildShopBagDomActionScript } = require("./lib/tiktok-dom-bridge");
const { applyTikTokPartitionHardening } = require("./lib/tiktok-security-shield");

global.xlSafeStorage = safeStorage;
global.xlOpenLocalFolder = (dirPath) => shell.openPath(String(dirPath || ""));

function resolveUnpackedPath(p) {
  const s = String(p || "");
  if (!/app\.asar([\\/])/i.test(s)) return s;
  const unpacked = s.replace(/app\.asar([\\/])/i, "app.asar.unpacked$1");
  return fs.existsSync(unpacked) ? unpacked : s;
}

function appendMainDiagnosticLog(tag, errOrMsg) {
  try {
    const dir = path.join(app.getPath("userData"), "workspace");
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const logFile = path.join(dir, "server_error.log");
    const raw = errOrMsg && errOrMsg.stack ? errOrMsg.stack : String(errOrMsg || "");
    const clean = raw
      .replace(/rtmps?:\/\/[^\s"'`<>]+/gi, "rtmps://[REDACTED]")
      .replace(/\bstream-[A-Za-z0-9_-]{6,}\b/g, "stream-[REDACTED]")
      .replace(/[A-Za-z]:\\Users\\[^\\/\s"']+/gi, "C:\\Users\\[USER]");
    fs.appendFileSync(logFile, `[${tag}] ${new Date().toISOString()} ${clean.trim()}\n`, "utf8");
  } catch (_) {}
}

process.on("uncaughtException", (err) => appendMainDiagnosticLog("main.uncaughtException", err));
process.on("unhandledRejection", (err) => appendMainDiagnosticLog("main.unhandledRejection", err));

// Auto-grant webcam & microphone autoplay/screen capture flags for verified local Studio origin
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
app.commandLine.appendSwitch("enable-usermedia-screen-capturing");

const EXPECTED_BOOT_ID = crypto.randomBytes(16).toString("hex");
let activeStudioPort = parseInt(process.env.XL_STUDIO_PORT || "3100", 10) || 3100;
const getStudioUrl = () => `http://127.0.0.1:${activeStudioPort}/`;
const DEFAULT_UPDATE_FEED_URL = "https://xlexhibitproduction.com/studio-updates/";
const TRUSTED_UPDATE_ORIGIN = "https://xlexhibitproduction.com/";
let mainWindow = null;
let updatePollInterval = null;

function checkVerifiedStudioReady(port, expectedBootId) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/state`, (res) => {
      res.resume();
      const hdrBoot = String(res.headers["x-xl-studio-boot"] || "");
      resolve(res.statusCode === 200 && (!expectedBootId || hdrBoot === expectedBootId));
    });
    req.on("error", () => resolve(false));
    req.setTimeout(700, () => {
      req.destroy();
      resolve(false);
    });
  });
}

let embeddedServerMod = null;

async function ensureBackendServer() {
  try {
    if (!process.env.XL_STUDIO_DATA_DIR) {
      process.env.XL_STUDIO_DATA_DIR = app.getPath("userData");
    }
    process.env.XL_EXPECTED_BOOT_ID = EXPECTED_BOOT_ID;
  } catch (e) {}

  if (!embeddedServerMod) {
    try {
      embeddedServerMod = require(path.join(__dirname, "server.js"));
    } catch (e) {
      appendMainDiagnosticLog("main.serverRequireError", e);
    }
  }

  for (let i = 0; i < 40; i++) {
    if (embeddedServerMod && typeof embeddedServerMod.getStudioServerInfo === "function") {
      const info = embeddedServerMod.getStudioServerInfo();
      if (info && info.port) activeStudioPort = info.port;
      if (info && !info.listening) {
        await new Promise((r) => setTimeout(r, 40));
        continue;
      }
    }
    if (await checkVerifiedStudioReady(activeStudioPort, EXPECTED_BOOT_ID)) return;
    await new Promise((r) => setTimeout(r, 80));
  }
}

const ALLOWED_STUDIO_PERMISSIONS = new Set([
  "media",
  "mediaKeySystem",
  "midi",
  "midiSysex",
  "clipboard-read",
  "clipboard-sanitized-write",
  "display-capture",
  "fullscreen"
]);

function isTrustedStudioOrigin(rawUrl) {
  try {
    const u = new URL(String(rawUrl || ""));
    return (
      u.protocol === "http:" &&
      (u.hostname === "127.0.0.1" || u.hostname === "localhost") &&
      String(u.port || "80") === String(activeStudioPort)
    );
  } catch (_) {
    return false;
  }
}

function configurePermissions() {
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb, details) => {
    const reqUrl = (details && (details.requestingUrl || details.securityOrigin)) || (wc && wc.getURL ? wc.getURL() : "");
    cb(isTrustedStudioOrigin(reqUrl) && ALLOWED_STUDIO_PERMISSIONS.has(perm));
  });
  session.defaultSession.setPermissionCheckHandler((wc, perm, requestingOrigin) => {
    const reqUrl = requestingOrigin || (wc && wc.getURL ? wc.getURL() : "");
    return isTrustedStudioOrigin(reqUrl) && ALLOWED_STUDIO_PERMISSIONS.has(perm);
  });

  try {
    const mgrSes = session.fromPartition("persist:tiktok_live_manager");
    global.xlTikTokPartitionGuard = applyTikTokPartitionHardening(mgrSes, shell);
  } catch (e) {}

  global.xlPreferredDesktopSourceId = "";
  global.xlDesktopSourcesController = {
    listSources: async () => {
      try {
        const sources = await desktopCapturer.getSources({
          types: ["window", "screen"],
          thumbnailSize: { width: 320, height: 180 }
        });
        return sources.map((s) => ({
          id: s.id,
          name: s.name,
          kind: s.id.startsWith("screen:") ? "screen" : "window",
          thumbnailDataUrl: s.thumbnail ? s.thumbnail.toDataURL() : ""
        }));
      } catch (e) {
        return [];
      }
    },
    setPreferredSource: (id) => {
      global.xlPreferredDesktopSourceId = String(id || "");
      return { ok: true, selectedId: global.xlPreferredDesktopSourceId };
    }
  };

  if (typeof session.defaultSession.setDisplayMediaRequestHandler === "function") {
    session.defaultSession.setDisplayMediaRequestHandler((_request, callback) => {
      desktopCapturer
        .getSources({ types: ["window", "screen"] })
        .then((sources) => {
          if (sources && sources.length > 0) {
            const pref = sources.find((s) => s.id === global.xlPreferredDesktopSourceId);
            const chosen = pref || sources.find((s) => s.id.startsWith("screen:")) || sources[0];
            callback({ video: chosen, audio: "loopback" });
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
  const currentVersion = app.getVersion ? app.getVersion() : "3.8.2";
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
      const candidate = String(newUrl || "").trim();
      const allowCustomTest = process.env.XL_ALLOW_CUSTOM_FEED_TEST === "1";
      if (!candidate || (!allowCustomTest && !candidate.toLowerCase().startsWith(TRUSTED_UPDATE_ORIGIN))) {
        return global.xlUpdaterState;
      }
      if (allowCustomTest && !/^https?:\/\//i.test(candidate)) {
        return global.xlUpdaterState;
      }
      global.xlUpdaterState.feedUrl = candidate;
      try {
        const cfgDir = path.join(app.getPath("userData"), "workspace");
        if (!fs.existsSync(cfgDir)) fs.mkdirSync(cfgDir, { recursive: true });
        fs.writeFileSync(path.join(cfgDir, "update_config.json"), JSON.stringify({ feedUrl: candidate }, null, 2), "utf8");
        if (autoUpdater) autoUpdater.setFeedURL({ provider: "generic", url: candidate });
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
              status: "error",
              lastCheckedAt: new Date().toISOString(),
              lastError: String((e && e.message) || e),
              message: "Update check failed"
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
        const candidates = [
          resolveUnpackedPath(path.join(__dirname, "assets", "Uninstall XL Creator Studio.exe")),
          path.join(path.dirname(process.execPath), "Uninstall XL Creator Studio.exe")
        ];
        const srcUninst = candidates.find((c) => c && fs.existsSync(c));
        const tmpUninst = path.join(os.tmpdir(), `XL_Creator_Studio_Uninstaller_${process.pid}.exe`);
        if (srcUninst) {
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
      } catch (e) {
        appendMainDiagnosticLog("main.launchUninstaller", e);
      }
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

  const primaryDisp = screen.getPrimaryDisplay();
  const wa = primaryDisp ? primaryDisp.workArea : { x: 0, y: 0, width: 1520, height: 940 };
  const shouldAutoMaximize = wa.width <= 1600 || wa.height <= 960;
  const initW = Math.min(1520, Math.max(920, wa.width - 20));
  const initH = Math.min(940, Math.max(580, wa.height - 20));
  const initX = wa.x + Math.max(0, Math.round((wa.width - initW) / 2));
  const initY = wa.y + Math.max(0, Math.round((wa.height - initH) / 2));

  let savedNormalBounds = { x: initX, y: initY, width: initW, height: initH };
  let currentWindowMode = "normal";
  let currentStripOpacity = 0.94;

  mainWindow = new BrowserWindow({
    title: "XL Creator Studio",
    x: initX,
    y: initY,
    width: initW,
    height: initH,
    minWidth: 920,
    minHeight: 580,
    backgroundColor: "#0d0d0f",
    autoHideMenuBar: true,
    icon: path.join(__dirname, "assets", "icon.ico"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  if (shouldAutoMaximize) {
    mainWindow.maximize();
  }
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
        mainWindow.setMinimumSize(920, 580);
        if (savedNormalBounds && savedNormalBounds.width >= 920 && savedNormalBounds.height >= 580) {
          mainWindow.setBounds(savedNormalBounds, true);
        } else {
          const d = screen.getPrimaryDisplay().workArea;
          mainWindow.setBounds({ x: d.x, y: d.y, width: Math.min(1520, d.width), height: Math.min(940, d.height) }, true);
        }
      }
      return { mode: currentWindowMode, opacity: currentStripOpacity };
    }
  };

  mainWindow.setMenuBarVisibility(false);

  // Block accidental DevTools shortcuts in packaged builds unless XL_DEBUG=1
  if (app.isPackaged && process.env.XL_DEBUG !== "1") {
    mainWindow.webContents.on("before-input-event", (event, input) => {
      const key = String(input.key || "").toLowerCase();
      if (key === "f12" || ((input.control || input.meta) && input.shift && key === "i")) {
        event.preventDefault();
      }
    });
    mainWindow.webContents.on("devtools-opened", () => {
      try { mainWindow.webContents.closeDevTools(); } catch (_) {}
    });
  }

  function showCrashRecoveryScreen(reasonText) {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const safeReason = String(reasonText || "Unexpected renderer interruption").replace(/[<>&"']/g, "");
    const targetStudioUrl = getStudioUrl();
    const recoveryHtml = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>XL Creator Studio — Recovery</title>
      <style>body{margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#0d0d0f;color:#f4f4f6;font-family:"Segoe UI",sans-serif;}
      .card{max-width:440px;background:#161618;border:1px solid rgba(255,255,255,0.14);border-radius:12px;padding:24px;text-align:center;}
      h2{margin:0 0 8px;font-size:18px;}p{margin:0 0 18px;font-size:13.5px;color:rgba(255,255,255,0.75);line-height:1.45;}
      .row{display:flex;gap:10px;justify-content:center;}
      button{border-radius:8px;padding:9px 16px;font-size:13.5px;font-weight:700;cursor:pointer;border:1px solid rgba(255,255,255,0.16);background:#242429;color:#fff;}
      button.primary{background:#d91b42;border:none;}</style></head>
      <body><div class="card"><h2>Studio View Interrupted</h2><p>${safeReason}. Your saved videos and profiles are intact.</p>
      <div class="row"><button class="primary" onclick="location.href='${targetStudioUrl}'">Reload Studio</button>
      <button onclick="location.href='${targetStudioUrl}?safeResetLayout=1'">Safe Reset Layout</button></div></div></body></html>`;
    mainWindow.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(recoveryHtml)).catch(() => {});
  }

  mainWindow.webContents.on("did-fail-load", (_ev, errCode, errDesc, validatedUrl, isMainFrame) => {
    if (!isMainFrame || errCode === -3) return;
    appendMainDiagnosticLog("main.didFailLoad", `${errCode} ${errDesc} (${validatedUrl || ""})`);
    showCrashRecoveryScreen(`Could not connect to local Studio engine (${errDesc || errCode})`);
  });

  mainWindow.webContents.on("render-process-gone", (_ev, details) => {
    if (!details || details.reason === "clean-exit") return;
    appendMainDiagnosticLog("main.renderProcessGone", `${details.reason} (exitCode=${details.exitCode})`);
    showCrashRecoveryScreen(`Renderer process exited (${details.reason})`);
  });

  mainWindow.loadURL(getStudioUrl());

  // Confirm before closing visible window during an active LIVE broadcast or active recording (UX-H04)
  mainWindow.webContents.on("will-prevent-unload", (event) => {
    if (!mainWindow || mainWindow.isDestroyed() || !mainWindow.isVisible()) {
      event.preventDefault();
      return;
    }
    const choice = dialog.showMessageBoxSync(mainWindow, {
      type: "question",
      buttons: ["Keep Studio Open", "Exit Studio"],
      defaultId: 0,
      cancelId: 0,
      title: "Active Session in Progress",
      message: "You have an active LIVE stream or recording running. Exit XL Creator Studio anyway?"
    });
    if (choice === 1) {
      event.preventDefault();
    }
  });

  // Automatically connect physical camera & studio audio on startup (clear stale session-only __none__ Camera-Off flag)
  mainWindow.webContents.on("did-finish-load", () => {
    mainWindow.webContents
      .executeJavaScript(
        `if (typeof connectCameraAndMic === "function") {
          try {
            if (localStorage.getItem("xl_preferred_video_id") === "__none__") {
              localStorage.removeItem("xl_preferred_video_id");
            }
          } catch (e) {}
          connectCameraAndMic(undefined, undefined, false).catch(function() {});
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

  // Secondary-Screen LIVE Chat & Shop Monitor Window (Auto-places on Monitor 2 if connected!)
  let chatPopoutWindow = null;
  let chatPopoutAlwaysOnTop = false;

  function notifyMainChatPopoutState() {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const isOpen = Boolean(chatPopoutWindow && !chatPopoutWindow.isDestroyed());
    mainWindow.webContents
      .executeJavaScript(`if (typeof window.onXlChatPopoutState === "function") { window.onXlChatPopoutState(${JSON.stringify({ open: isOpen, alwaysOnTop: chatPopoutAlwaysOnTop })}); }`)
      .catch(() => {});
  }

  global.xlChatPopoutController = {
    getState: () => ({
      open: Boolean(chatPopoutWindow && !chatPopoutWindow.isDestroyed()),
      alwaysOnTop: chatPopoutAlwaysOnTop
    }),
    handleAction: (opts = {}) => {
      const act = String(opts.action || "open").toLowerCase();
      if (act === "close" || act === "dock") {
        if (chatPopoutWindow && !chatPopoutWindow.isDestroyed()) {
          try { chatPopoutWindow.close(); } catch (e) {}
        }
        chatPopoutWindow = null;
        notifyMainChatPopoutState();
        return { open: false, alwaysOnTop: chatPopoutAlwaysOnTop };
      }
      if (act === "pin") {
        chatPopoutAlwaysOnTop = typeof opts.alwaysOnTop === "boolean" ? opts.alwaysOnTop : !chatPopoutAlwaysOnTop;
        if (chatPopoutWindow && !chatPopoutWindow.isDestroyed()) {
          chatPopoutWindow.setAlwaysOnTop(chatPopoutAlwaysOnTop, "floating");
        }
        notifyMainChatPopoutState();
        return { open: Boolean(chatPopoutWindow && !chatPopoutWindow.isDestroyed()), alwaysOnTop: chatPopoutAlwaysOnTop };
      }
      // Open or Focus Secondary-Screen LIVE Chat Window
      if (chatPopoutWindow && !chatPopoutWindow.isDestroyed()) {
        if (chatPopoutWindow.isMinimized()) chatPopoutWindow.restore();
        chatPopoutWindow.show();
        chatPopoutWindow.focus();
        notifyMainChatPopoutState();
        return { open: true, alwaysOnTop: chatPopoutAlwaysOnTop };
      }

      const allDisplays = screen.getAllDisplays();
      const mainDisp = (mainWindow && !mainWindow.isDestroyed())
        ? screen.getDisplayMatching(mainWindow.getBounds())
        : screen.getPrimaryDisplay();
      const secondDisp = allDisplays.find((d) => d.id !== mainDisp.id) || null;
      const targetWa = (secondDisp || mainDisp).workArea;
      const popW = Math.min(500, Math.max(360, Math.round(targetWa.width * 0.34)));
      const popH = Math.min(860, Math.max(540, targetWa.height - 48));
      const popX = secondDisp
        ? targetWa.x + Math.round((targetWa.width - popW) / 2)
        : targetWa.x + targetWa.width - popW - 18;
      const popY = targetWa.y + 24;

      chatPopoutWindow = new BrowserWindow({
        title: "LIVE Chat & Shop Monitor — XL LIVE Studio",
        x: popX,
        y: popY,
        width: popW,
        height: popH,
        minWidth: 320,
        minHeight: 420,
        backgroundColor: "#121214",
        autoHideMenuBar: true,
        alwaysOnTop: chatPopoutAlwaysOnTop,
        icon: path.join(__dirname, "assets", "icon.ico"),
        webPreferences: {
          contextIsolation: true,
          nodeIntegration: false,
          backgroundThrottling: false
        }
      });

      chatPopoutWindow.setMenuBarVisibility(false);
      chatPopoutWindow.loadURL(`${getStudioUrl()}public/chat_popout.html`).catch(() => {});
      chatPopoutWindow.on("closed", () => {
        chatPopoutWindow = null;
        notifyMainChatPopoutState();
      });
      notifyMainChatPopoutState();
      return { open: true, alwaysOnTop: chatPopoutAlwaysOnTop };
    }
  };

  // Companion TikTok LIVE Manager / Seller Center LIVE Console Window + Bidirectional Bridge + Keyless Virtual Cam
  let liveManagerWindow = null;
  let liveManagerPollTimer = null;
  let liveManagerPollInFlight = false;

  mainWindow.on("closed", () => {
    mainWindow = null;
    if (chatPopoutWindow && !chatPopoutWindow.isDestroyed()) {
      try { chatPopoutWindow.close(); } catch (e) {}
    }
    if (liveManagerWindow && !liveManagerWindow.isDestroyed()) {
      try { liveManagerWindow.close(); } catch (e) {}
    }
  });

  ipcMain.removeAllListeners("xl-vcam-signal-from-mgr");
  ipcMain.on("xl-vcam-signal-from-mgr", (_ev, payload) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.webContents
      .executeJavaScript(`if (typeof window.onXlVcamSignalFromMgr === "function") { window.onXlVcamSignalFromMgr(${JSON.stringify(payload || {})}); }`)
      .catch(() => {});
  });

  const TIKTOK_PORTAL_URLS = {
    livecenter: "https://livecenter.tiktok.com/",
    shop_console: "https://seller-us.tiktok.com/compass/live-Streaming",
    seller_center: "https://seller-us.tiktok.com/",
    shop_products: "https://seller-us.tiktok.com/product/manage",
    shop_orders: "https://seller-us.tiktok.com/order",
    shop_promotions: "https://seller-us.tiktok.com/promotion/marketing-tools",
    live_analytics: "https://seller-us.tiktok.com/compass/live-analysis",
    affiliate_center: "https://affiliate-us.tiktok.com/",
    gmv_max_ads: "https://ads.tiktok.com/",
    tiktok_studio: "https://www.tiktok.com/tiktokstudio"
  };

  function isTrustedTikTokPortalUrl(rawUrl) {
    try {
      const u = new URL(String(rawUrl || ""));
      if (u.protocol !== "https:") return false;
      const h = u.hostname.toLowerCase();
      return (
        h === "tiktok.com" ||
        h.endsWith(".tiktok.com") ||
        h === "tiktokshop.com" ||
        h.endsWith(".tiktokshop.com")
      );
    } catch (_) {
      return false;
    }
  }

  global.xlOpenExternalUrl = (rawUrl) => {
    try {
      const u = new URL(String(rawUrl || "").trim());
      if (u.protocol !== "https:" && u.protocol !== "http:") return false;
      shell.openExternal(u.toString());
      return true;
    } catch (_) {
      return false;
    }
  };

  global.xlLiveManagerController = {
    isOpen: () => Boolean(liveManagerWindow && !liveManagerWindow.isDestroyed()),
    openWindow: (target = "livecenter", opts = {}) => {
      let targetUrl = TIKTOK_PORTAL_URLS[target] || TIKTOK_PORTAL_URLS.livecenter;
      if (opts && opts.customUrl && isTrustedTikTokPortalUrl(opts.customUrl)) {
        targetUrl = String(opts.customUrl).trim();
      }
      if (opts && opts.openIn === "browser") {
        shell.openExternal(targetUrl);
        return { open: true, url: targetUrl, external: true };
      }
      const openHidden = Boolean(opts && opts.background);
      const tileSideBySide = Boolean(opts && opts.tileSideBySide);

      const applySideBySideTilingIfRequested = () => {
        if (openHidden || !tileSideBySide) return;
        if (!mainWindow || mainWindow.isDestroyed() || !liveManagerWindow || liveManagerWindow.isDestroyed()) return;
        try {
          const displays = screen.getAllDisplays();
          if (displays.length > 1) {
            const mainDisp = screen.getDisplayMatching(mainWindow.getBounds());
            const altDisp = displays.find((d) => d.id !== mainDisp.id);
            if (altDisp && altDisp.workArea) {
              const aw = altDisp.workArea;
              liveManagerWindow.setBounds({ x: aw.x + 20, y: aw.y + 20, width: Math.min(1220, aw.width - 40), height: Math.min(900, aw.height - 40) });
              return;
            }
          }
          const disp = screen.getDisplayMatching(mainWindow.getBounds());
          const wa = disp && disp.workArea ? disp.workArea : { x: 0, y: 0, width: 1920, height: 1040 };
          if (mainWindow.isMaximized()) mainWindow.unmaximize();
          if (liveManagerWindow.isMaximized()) liveManagerWindow.unmaximize();
          const leftW = Math.max(760, Math.round(wa.width * 0.58));
          const rightW = Math.max(520, wa.width - leftW);
          mainWindow.setBounds({ x: wa.x, y: wa.y, width: leftW, height: wa.height });
          liveManagerWindow.setBounds({ x: wa.x + leftW, y: wa.y, width: rightW, height: wa.height });
        } catch (_) {}
      };

      if (liveManagerWindow && !liveManagerWindow.isDestroyed()) {
        if (!openHidden) {
          const curUrl = liveManagerWindow.webContents.getURL() || "";
          const shouldNavigate = Boolean(opts && opts.reloadUrl) || (target !== "livecenter" && curUrl !== targetUrl);
          if (shouldNavigate) liveManagerWindow.loadURL(targetUrl).catch(() => {});
          if (liveManagerWindow.isMinimized()) liveManagerWindow.restore();
          applySideBySideTilingIfRequested();
          liveManagerWindow.show();
          liveManagerWindow.focus();
        }
        return { open: true, url: targetUrl, tiled: tileSideBySide };
      }

      liveManagerWindow = new BrowserWindow({
        title: "TikTok LIVE Manager — Linked to XL Creator Studio (Virtual Camera Ready)",
        width: 1180,
        height: 840,
        show: !openHidden,
        backgroundColor: "#0b101b",
        autoHideMenuBar: true,
        icon: path.join(__dirname, "assets", "icon.ico"),
        webPreferences: {
          partition: "persist:tiktok_live_manager",
          preload: path.join(__dirname, "preload_live_manager.js"),
          contextIsolation: true,
          nodeIntegration: false,
          backgroundThrottling: false
        }
      });
      applySideBySideTilingIfRequested();

      const cleanUa = liveManagerWindow.webContents
        .getUserAgent()
        .replace(/\s*Electron\/[^\s]+/i, "")
        .replace(/\s*xl-creator-studio\/[^\s]+/i, "");
      liveManagerWindow.webContents.setUserAgent(cleanUa);
      if (global.xlTikTokPartitionGuard && typeof global.xlTikTokPartitionGuard.attachWindowGuards === "function") {
        global.xlTikTokPartitionGuard.attachWindowGuards(liveManagerWindow);
      }
      liveManagerWindow.loadURL(targetUrl).catch(() => {});

      if (liveManagerPollTimer) clearInterval(liveManagerPollTimer);
      liveManagerPollInFlight = false;
      liveManagerPollTimer = setInterval(() => {
        if (liveManagerPollInFlight || !liveManagerWindow || liveManagerWindow.isDestroyed()) return;
        liveManagerPollInFlight = true;
        liveManagerWindow.webContents
          .executeJavaScript(LIVE_MANAGER_OBSERVER_V3_SCRIPT)
          .then((patch) => {
            if (patch && typeof global.xlIngestLiveTelemetry === "function") {
              global.xlIngestLiveTelemetry(patch);
            }
          })
          .catch(() => {})
          .finally(() => {
            liveManagerPollInFlight = false;
          });
      }, 1400);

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
    sendVcamSignal: (payload) => {
      if (!liveManagerWindow || liveManagerWindow.isDestroyed()) return false;
      try {
        liveManagerWindow.webContents.send("xl-vcam-signal-to-mgr", payload);
        return true;
      } catch (e) {
        return false;
      }
    },
    triggerShopAction: async ({ action, index, title, commentText }) => {
      if (!liveManagerWindow || liveManagerWindow.isDestroyed()) {
        return { ok: true, relayed: false, note: "Pinned in Studio • Open LIVE Manager to sync TikTok Shop bag" };
      }
      try {
        const res = await liveManagerWindow.webContents.executeJavaScript(
          buildShopBagDomActionScript({ action, index, title, commentText })
        );
        return Object.assign({ ok: true }, res || { relayed: false });
      } catch (e) {
        return { ok: true, relayed: false, note: "Pinned in Studio" };
      }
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

  // System-Wide Background Global Hotkeys for Elgato Stream Deck & Macro Keyboards
  let globalDeckHotkeysEnabled = false;
  const GLOBAL_DECK_SHORTCUT_MAP = [
    { accel: "CommandOrControl+Alt+Shift+1", cat: "scene", target: "s1" },
    { accel: "CommandOrControl+Alt+Shift+2", cat: "scene", target: "s2" },
    { accel: "CommandOrControl+Alt+Shift+3", cat: "scene", target: "s3" },
    { accel: "CommandOrControl+Alt+Shift+4", cat: "scene", target: "s4" },
    { accel: "CommandOrControl+Alt+Shift+5", cat: "shop", target: "repin" },
    { accel: "CommandOrControl+Alt+Shift+6", cat: "shop", target: "flash_active" },
    { accel: "CommandOrControl+Alt+Shift+7", cat: "game", target: "climber_game" },
    { accel: "CommandOrControl+Alt+Shift+8", cat: "game", target: "filler_game" },
    { accel: "CommandOrControl+Alt+Shift+9", cat: "copilot", target: "launch" },
    { accel: "CommandOrControl+Alt+Shift+0", cat: "transport", target: "clip30" }
  ];

  global.xlDeckGlobalShortcutsController = {
    getState: () => ({ enabled: globalDeckHotkeysEnabled, mappings: GLOBAL_DECK_SHORTCUT_MAP }),
    setEnabled: (enable) => {
      try {
        globalShortcut.unregisterAll();
      } catch (e) {}
      globalDeckHotkeysEnabled = Boolean(enable);
      if (globalDeckHotkeysEnabled) {
        GLOBAL_DECK_SHORTCUT_MAP.forEach((m) => {
          try {
            globalShortcut.register(m.accel, () => {
              if (typeof global.xlDispatchDeckCommand === "function") {
                global.xlDispatchDeckCommand({ category: m.cat, target: m.target, source: "global_hotkey" });
              }
            });
          } catch (e) {}
        });
      }
      return { enabled: globalDeckHotkeysEnabled, mappings: GLOBAL_DECK_SHORTCUT_MAP };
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

  app.on("will-quit", () => {
    try { globalShortcut.unregisterAll(); } catch (e) {}
  });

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
