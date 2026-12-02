// ============================================================================
// XL CREATOR STUDIO v3.6.0 — WINDOWS NATIVE SPOTIFY AUTO-DUCKER &
// TIKTOK SHOP US COMPLIANT 9:16 LIVE AUCTION SUITE
// - Zero personal API keys, zero OAuth Client IDs, zero Spotify deck clutter.
// - Hooks "spotify_native" directly into Audio Mixer dropdowns with -37 LUFS
//   per-process voice auto-ducking & 100% DMCA stream isolation.
// - Full 9:16 Safe-Zone LIVE Auction HUD, Tactile A1-A8 MIDI Pads, +10s
//   Sudden-Death anti-snipe clock, 200-Lot CSV Queue & Packing Ledger CSV.
// ============================================================================
(function initXlV36AuctionAndMusic() {
  "use strict";

  const baseHost = window.location.origin;

  // ==========================================================================
  // PART 1: ZERO-CLUTTER WINDOWS NATIVE SPOTIFY / MEDIA AUTO-DUCKER
  // ==========================================================================
  let spotifyNativeEnabled = false;
  let lastSentDuckBool = null;
  let duckPollTimer = null;
  let statusPollTimer = null;
  let latestMusicStatus = null;

  const liveMusicSel = document.getElementById("liveMusicSourceSelect");
  const ezMusicSel = document.getElementById("ezQuickMusicSelect");
  const duckStatusEl = document.getElementById("musicDuckStatusText");
  const ezDuckStatusEl = document.getElementById("ezMusicDuckStatusText");

  function renderNativeSpotifyStatus(st) {
    latestMusicStatus = st || latestMusicStatus;
    if (!spotifyNativeEnabled) {
      if (ezDuckStatusEl) ezDuckStatusEl.style.display = "none";
      return;
    }
    const s = latestMusicStatus || {};
    const songStr =
      s.appRunning && (s.track || s.isPlaying)
        ? s.track
          ? s.artist
            ? `${s.track} — ${s.artist}`
            : s.track
          : `${s.detectedApp || "Spotify"} Active`
        : "";
    const duckTag = s.currentlyDucked ? "Ducked 18%" : `Vol ${Math.round((s.baseVolume ?? 0.8) * 100)}%`;
    const summaryText = songStr
      ? `${songStr} • ${duckTag} (Local Only • DMCA-Safe)`
      : "Zero-Key Spotify Bridge active (auto-lowers when you speak, never enters stream).";

    if (ezDuckStatusEl) {
      ezDuckStatusEl.style.display = "block";
      ezDuckStatusEl.textContent = summaryText;
    }
    if (!duckStatusEl) return;
    if (songStr) {
      duckStatusEl.innerHTML = "";
      const span = document.createElement("span");
      span.style.color = "#6ee7b7";
      span.textContent = summaryText;
      duckStatusEl.appendChild(span);
    } else {
      duckStatusEl.innerHTML = "";
      const span = document.createElement("span");
      span.textContent = summaryText + " ";
      const openBtn = document.createElement("button");
      openBtn.type = "button";
      openBtn.className = "seg-mini-btn";
      openBtn.style.cssText = "padding:3px 9px;min-height:28px;font-size:12px;color:#25f4ee;margin-left:4px;";
      openBtn.textContent = "Launch Spotify";
      openBtn.addEventListener("click", () => {
        fetch(`${baseHost}/api/music/launch-spotify`, { method: "POST" }).catch(() => {});
      });
      duckStatusEl.appendChild(span);
      duckStatusEl.appendChild(openBtn);
    }
  }

  async function refreshNativeMusicStatus() {
    if (!spotifyNativeEnabled) return null;
    try {
      const r = await fetch(`${baseHost}/api/music/status`);
      const d = await r.json();
      if (d && d.ok) renderNativeSpotifyStatus(d);
      return d;
    } catch (_) {
      return null;
    }
  }

  function setNativeSpotifyAutoDuckMode(enabled) {
    spotifyNativeEnabled = Boolean(enabled);
    if (duckPollTimer) {
      clearInterval(duckPollTimer);
      duckPollTimer = null;
    }
    if (statusPollTimer) {
      clearInterval(statusPollTimer);
      statusPollTimer = null;
    }
    if (!spotifyNativeEnabled) {
      if (ezDuckStatusEl) ezDuckStatusEl.style.display = "none";
      if (lastSentDuckBool === true) {
        lastSentDuckBool = false;
        fetch(`${baseHost}/api/music/duck`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ speaking: false })
        }).catch(() => {});
      }
      return;
    }

    lastSentDuckBool = null;
    refreshNativeMusicStatus();
    statusPollTimer = setInterval(refreshNativeMusicStatus, 3000);

    duckPollTimer = setInterval(() => {
      if (!spotifyNativeEnabled) return;
      const speaking = Boolean(window.__xlHostIsSpeaking);
      if (speaking !== lastSentDuckBool) {
        lastSentDuckBool = speaking;
        fetch(`${baseHost}/api/music/duck`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ speaking })
        })
          .then((r) => r.json())
          .then((res) => {
            if (latestMusicStatus && res && typeof res.currentlyDucked === "boolean") {
              latestMusicStatus.currentlyDucked = res.currentlyDucked;
              renderNativeSpotifyStatus(latestMusicStatus);
            }
          })
          .catch(() => {});
      }
    }, 120);
  }

  if (ezMusicSel) {
    ezMusicSel.addEventListener("change", () => {
      if (ezMusicSel.value === "spotify_native") {
        if (liveMusicSel && liveMusicSel.value !== "spotify_native") {
          liveMusicSel.value = "spotify_native";
          liveMusicSel.dispatchEvent(new Event("change", { bubbles: true }));
        } else {
          setNativeSpotifyAutoDuckMode(true);
        }
      } else if (spotifyNativeEnabled) {
        setNativeSpotifyAutoDuckMode(false);
      }
    });
  }

  window.xlWindowsSpotifyDucker = {
    setEnabled: setNativeSpotifyAutoDuckMode,
    isEnabled: () => spotifyNativeEnabled,
    refreshStatus: refreshNativeMusicStatus,
    getLatestStatus: () => latestMusicStatus
  };

  // ==========================================================================
  // PART 2: TIKTOK SHOP US COMPLIANT 9:16 LIVE AUCTION SUITE
  // ==========================================================================
  let auctionState = {
    hudVisible: false,
    theme: "obsidian",
    box: { x: 46, y: 164, w: 388, h: 166 },
    suddenDeathEnabled: true,
    gavelSoundEnabled: true,
    quickStartBid: 10,
    quickIncrement: 2,
    quickDurationSec: 30,
    status: "idle",
    activeLotIndex: 0,
    totalLots: 3,
    currentLot: {
      lotCode: "#001",
      title: "Studio Sample Collector Set",
      condition: "NWT • Sealed",
      startBid: 15,
      increment: 2,
      durationSec: 30,
      skuIndex: "1"
    },
    currentBid: 15,
    bidCount: 0,
    leadingBidder: "",
    remainingSec: 30,
    endsAtMs: 0,
    suddenDeathTriggered: false,
    lots: [],
    encoreCount: 0,
    soldLedger: [],
    soldCount: 0,
    totalHammerGmv: 0
  };

  let suddenDeathFlashUntilMs = 0;

  function playLocalStudioGavel() {
    if (!auctionState.gavelSoundEnabled) return;
    try {
      const ctx = typeof window.xlGetSharedLocalAudioContext === "function"
        ? window.xlGetSharedLocalAudioContext()
        : null;
      if (!ctx) return;
      const now = ctx.currentTime;
      // Crisp double wooden gavel knock (-18 LUFS equivalent, routed ONLY to local AudioContext.destination)
      [0, 0.14].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(idx === 0 ? 195 : 165, now + offset);
        osc.frequency.exponentialRampToValueAtTime(58, now + offset + 0.09);
        gain.gain.setValueAtTime(idx === 0 ? 0.22 : 0.28, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.12);
      });
    } catch (_) {}
  }

  function showAuctionToast(msg, isWarn = false) {
    const el = document.getElementById("v36AuctionToast");
    if (!el) return;
    el.textContent = msg;
    el.style.color = isWarn ? "#fcd34d" : "#6ee7b7";
    el.style.display = "block";
    clearTimeout(el.__t);
    el.__t = setTimeout(() => {
      el.style.display = "none";
    }, 4200);
  }

  async function sendAuctionAction(action, extra = {}) {
    try {
      const r = await fetch(`${baseHost}/api/auction/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.assign({ action }, extra))
      });
      const d = await r.json();
      if (d && d.complianceBlocked) {
        showAuctionToast("Blocked off-platform payment or gambling phrase to protect your TikTok Shop.", true);
        return d;
      }
      if (d && d.note) {
        showAuctionToast(d.note, false);
      }
      if (d && d.auction) {
        applyAuctionState(d.auction, null);
      }
      return d;
    } catch (_) {
      return null;
    }
  }

  function getLiveRemainingSec() {
    if (
      (auctionState.status === "running" ||
        auctionState.status === "going_once" ||
        auctionState.status === "going_twice") &&
      auctionState.endsAtMs > 0
    ) {
      return Math.max(0, Math.ceil((auctionState.endsAtMs - Date.now()) / 1000));
    }
    return Math.max(0, Number(auctionState.remainingSec) || 0);
  }

  function fmtClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }

  // Clamp strictly inside TikTok 9:16 Clear Demo Safe Zone
  function clampAuctionBox(raw = {}) {
    const w = Math.max(220, Math.min(402, Math.round(Number(raw.w) || 388)));
    const h = Math.max(128, Math.min(240, Math.round(Number(raw.h) || 166)));
    const x = Math.max(36, Math.min(436 - w, Math.round(Number(raw.x) ?? 46)));
    const y = Math.max(158, Math.min(704 - h, Math.round(Number(raw.y) ?? 164)));
    return { x, y, w, h };
  }

  // --------------------------------------------------------------------------
  // 9:16 BROADCAST STAGE AUCTION HUD RENDERER (Scales cleanly to 1080p & 4K)
  // --------------------------------------------------------------------------
  const AUCTION_THEMES = {
    obsidian: {
      bgTop: "rgba(9, 13, 22, 0.90)",
      bgBot: "rgba(5, 8, 15, 0.94)",
      border: "rgba(37, 244, 238, 0.72)",
      lotPillBg: "#fe2c55",
      lotPillFg: "#ffffff",
      priceColor: "#25f4ee",
      titleColor: "#f8fafc",
      subColor: "#cbd5e1"
    },
    luxury_gold: {
      bgTop: "rgba(20, 16, 10, 0.92)",
      bgBot: "rgba(10, 8, 5, 0.95)",
      border: "rgba(250, 204, 21, 0.78)",
      lotPillBg: "#eab308",
      lotPillFg: "#090d16",
      priceColor: "#fde047",
      titleColor: "#fefce8",
      subColor: "#fde68a"
    },
    high_contrast: {
      bgTop: "rgba(4, 6, 10, 0.96)",
      bgBot: "rgba(0, 0, 0, 0.98)",
      border: "#ffffff",
      lotPillBg: "#ffffff",
      lotPillFg: "#05080f",
      priceColor: "#34d399",
      titleColor: "#ffffff",
      subColor: "#e2e8f0"
    }
  };

  function drawAuctionHudOnBroadcastCanvas(tCtx) {
    if (!tCtx || !tCtx.canvas || !auctionState.hudVisible) return;
    const cw = tCtx.canvas.width;
    const s = cw / 540;
    const b = clampAuctionBox(auctionState.box);
    const theme = AUCTION_THEMES[auctionState.theme] || AUCTION_THEMES.obsidian;
    const st = auctionState.status || "idle";
    const lot = auctionState.currentLot || {};
    const remSec = getLiveRemainingSec();
    const nowMs = Date.now();

    const bx = b.x * s;
    const by = b.y * s;
    const bw = b.w * s;
    const bh = b.h * s;

    tCtx.save();

    // Card Background
    const grad = tCtx.createLinearGradient(bx, by, bx, by + bh);
    grad.addColorStop(0, theme.bgTop);
    grad.addColorStop(1, theme.bgBot);
    tCtx.fillStyle = grad;

    let borderCol = theme.border;
    if (st === "going_once") borderCol = "#f59e0b";
    else if (st === "going_twice") borderCol = "#fe2c55";
    else if (st === "sold") borderCol = "#10b981";

    tCtx.strokeStyle = borderCol;
    tCtx.lineWidth = (st === "going_twice" || st === "sold" ? 2.6 : 1.8) * s;
    tCtx.beginPath();
    tCtx.roundRect(bx, by, bw, bh, 12 * s);
    tCtx.fill();
    tCtx.stroke();

    const padX = 13 * s;
    const innerW = bw - padX * 2;

    // Row 1: Lot Code Pill + Condition + Bid Count
    const r1Y = by + 11 * s;
    const lotText = String(lot.lotCode || "#001").toUpperCase();
    tCtx.font = `800 ${10.5 * s}px system-ui, -apple-system, sans-serif`;
    const lotW = Math.max(50 * s, tCtx.measureText(lotText).width + 14 * s);
    tCtx.fillStyle = theme.lotPillBg;
    tCtx.beginPath();
    tCtx.roundRect(bx + padX, r1Y, lotW, 18 * s, 5 * s);
    tCtx.fill();

    tCtx.fillStyle = theme.lotPillFg;
    tCtx.textAlign = "center";
    tCtx.textBaseline = "middle";
    tCtx.fillText(lotText, bx + padX + lotW / 2, r1Y + 9.2 * s);

    tCtx.fillStyle = theme.subColor;
    tCtx.font = `600 ${10 * s}px system-ui, sans-serif`;
    tCtx.textAlign = "left";
    const condStr = String(lot.condition || "Verified").slice(0, 26);
    tCtx.fillText(condStr, bx + padX + lotW + 8 * s, r1Y + 9.2 * s, innerW - lotW - 76 * s);

    tCtx.textAlign = "right";
    tCtx.font = `700 ${10 * s}px ui-monospace, SFMono-Regular, monospace`;
    tCtx.fillStyle = "#94a3b8";
    tCtx.fillText(`${auctionState.bidCount || 0} BIDS`, bx + bw - padX, r1Y + 9.2 * s);

    // Row 2: Item Title
    const r2Y = by + 42 * s;
    tCtx.textAlign = "left";
    tCtx.fillStyle = theme.titleColor;
    tCtx.font = `800 ${13.2 * s}px system-ui, -apple-system, sans-serif`;
    tCtx.fillText(String(lot.title || "Live Auction Lot").slice(0, 46), bx + padX, r2Y, innerW);

    // Row 3: Hero Bid Price + Next Increment / Winner + Clock
    const r3Y = by + 76 * s;
    const bidStr = `$${Number(auctionState.currentBid || 0).toLocaleString()}`;
    tCtx.font = `900 ${27 * s}px system-ui, -apple-system, sans-serif`;
    tCtx.fillStyle = st === "sold" ? "#34d399" : theme.priceColor;
    tCtx.fillText(bidStr, bx + padX, r3Y);
    const bidW = tCtx.measureText(bidStr).width;

    // Leading Bidder & Next Bid Sub-Stack
    const midX = bx + padX + bidW + 10 * s;
    const nextAmt = (Number(auctionState.currentBid) || 0) + (Number(lot.increment) || 2);
    tCtx.font = `700 ${10.2 * s}px system-ui, sans-serif`;
    tCtx.fillStyle = "#f8fafc";
    const leadTxt = auctionState.leadingBidder
      ? `Lead: ${auctionState.leadingBidder}`
      : `Start Bid • +$${lot.increment || 2} Steps`;
    tCtx.fillText(leadTxt, midX, r3Y - 6 * s, Math.max(40 * s, bw - (midX - bx) - 82 * s));

    tCtx.font = `700 ${9.6 * s}px ui-monospace, monospace`;
    tCtx.fillStyle = "#94a3b8";
    const subMid = st === "sold"
      ? "WINNER CONFIRMED"
      : st === "passed"
      ? "MOVED TO ENCORE"
      : `NEXT BID: $${nextAmt}`;
    tCtx.fillText(subMid, midX, r3Y + 7.5 * s, Math.max(40 * s, bw - (midX - bx) - 82 * s));

    // Right Clock Box
    const clkW = 68 * s;
    const clkH = 30 * s;
    const clkX = bx + bw - padX - clkW;
    const clkY = r3Y - 15 * s;
    tCtx.fillStyle =
      st === "going_twice"
        ? "rgba(254, 44, 85, 0.26)"
        : st === "going_once"
        ? "rgba(245, 158, 11, 0.24)"
        : st === "sold"
        ? "rgba(16, 185, 129, 0.26)"
        : "rgba(15, 23, 42, 0.9)";
    tCtx.strokeStyle = borderCol;
    tCtx.lineWidth = 1.3 * s;
    tCtx.beginPath();
    tCtx.roundRect(clkX, clkY, clkW, clkH, 6 * s);
    tCtx.fill();
    tCtx.stroke();

    tCtx.textAlign = "center";
    tCtx.font = `800 ${13 * s}px ui-monospace, SFMono-Regular, monospace`;
    tCtx.fillStyle = "#ffffff";
    const clkLabel = st === "sold" ? "SOLD" : st === "passed" ? "PASS" : fmtClock(remSec);
    tCtx.fillText(clkLabel, clkX + clkW / 2, clkY + clkH / 2 + 0.5 * s);

    // Row 4: Status / Countdown Progress Bar
    const barY = by + bh - 38 * s;
    const barH = 14 * s;
    tCtx.fillStyle = "rgba(15, 23, 42, 0.92)";
    tCtx.beginPath();
    tCtx.roundRect(bx + padX, barY, innerW, barH, 7 * s);
    tCtx.fill();

    const totalDur = Math.max(10, Number(lot.durationSec) || 30);
    const ratio = st === "sold" ? 1 : st === "passed" ? 0 : Math.max(0, Math.min(1, remSec / totalDur));
    const fillCol =
      st === "sold"
        ? "#10b981"
        : st === "going_twice"
        ? "#fe2c55"
        : st === "going_once"
        ? "#f59e0b"
        : nowMs < suddenDeathFlashUntilMs
        ? "#25f4ee"
        : "#38bdf8";

    if (ratio > 0.01) {
      tCtx.fillStyle = fillCol;
      tCtx.beginPath();
      tCtx.roundRect(bx + padX, barY, Math.max(12 * s, innerW * ratio), barH, 7 * s);
      tCtx.fill();
    }

    // Status Callout Text Inside / Below Bar
    let statusBanner = "CHECKOUT EXCLUSIVELY IN TIKTOK ORANGE BAG";
    if (st === "sold") {
      statusBanner = `SOLD FOR $${auctionState.currentBid} TO ${auctionState.leadingBidder || "BUYER"} • TAP ORANGE BAG`;
    } else if (st === "going_twice") {
      statusBanner = "GOING TWICE • LAST CALL BEFORE HAMMER!";
    } else if (st === "going_once") {
      statusBanner = "GOING ONCE • BID NOW FOR +10S ANTI-SNIPE!";
    } else if (nowMs < suddenDeathFlashUntilMs) {
      statusBanner = "+10S SUDDEN-DEATH ANTI-SNIPE EXTENDED!";
    } else if (st === "passed") {
      statusBanner = "LOT PASSED • SAVED FOR ENCORE";
    }

    tCtx.textAlign = "center";
    tCtx.font = `800 ${9.3 * s}px system-ui, sans-serif`;
    tCtx.fillStyle =
      st === "sold"
        ? "#6ee7b7"
        : st === "going_twice"
        ? "#fda4af"
        : st === "going_once"
        ? "#fde047"
        : "#cbd5e1";
    tCtx.fillText(statusBanner, bx + bw / 2, by + bh - 11 * s, innerW);

    tCtx.restore();
  }

  // Chain cleanly onto drawV2BroadcastLayersAndWidgets
  const prevBroadcastDraw = window.drawV2BroadcastLayersAndWidgets;
  window.drawV2BroadcastLayersAndWidgets = function (tCtx) {
    if (typeof prevBroadcastDraw === "function") prevBroadcastDraw(tCtx);
    drawAuctionHudOnBroadcastCanvas(tCtx);
  };

  // --------------------------------------------------------------------------
  // STAGE DRAG & CORNER RESIZE OVERLAY (#auctionTransformBox)
  // --------------------------------------------------------------------------
  let auctionBoxEl = null;
  let stageHoverActive = false;
  let dragCtx = null;

  function ensureAuctionTransformOverlay() {
    const previewFrame = document.getElementById("previewFrame");
    if (!previewFrame || auctionBoxEl) return;

    const el = document.createElement("div");
    el.id = "auctionTransformBox";
    el.title = "Drag to position Auction HUD inside 9:16 Safe Zone • Drag corner to resize";
    el.style.cssText =
      "display:none;position:absolute;z-index:26;border:1.5px dashed #fde047;border-radius:8px;box-shadow:0 0 0 1px rgba(0,0,0,0.6);cursor:move;user-select:none;touch-action:none;";

    ["nw", "ne", "sw", "se"].forEach((corner) => {
      const h = document.createElement("span");
      h.setAttribute("data-auc-corner", corner);
      const posCss =
        corner === "nw"
          ? "left:-5px;top:-5px;cursor:nwse-resize;"
          : corner === "ne"
          ? "right:-5px;top:-5px;cursor:nesw-resize;"
          : corner === "sw"
          ? "left:-5px;bottom:-5px;cursor:nesw-resize;"
          : "right:-5px;bottom:-5px;cursor:nwse-resize;";
      h.style.cssText = `position:absolute;width:10px;height:10px;background:#fde047;border:1.5px solid #090d16;border-radius:2px;${posCss}`;
      el.appendChild(h);
    });

    previewFrame.appendChild(el);
    auctionBoxEl = el;

    previewFrame.addEventListener("mouseenter", () => {
      stageHoverActive = true;
      syncAuctionOverlayBoxDom();
    });
    previewFrame.addEventListener("mouseleave", () => {
      if (!dragCtx) stageHoverActive = false;
      syncAuctionOverlayBoxDom();
    });

    el.addEventListener("pointerdown", (ev) => {
      if (!auctionState.hudVisible) return;
      ev.preventDefault();
      ev.stopPropagation();
      const rect = previewFrame.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return;
      const cornerEl = ev.target.closest("[data-auc-corner]");
      dragCtx = {
        pointerId: ev.pointerId,
        corner: cornerEl ? cornerEl.getAttribute("data-auc-corner") : "move",
        startX: ev.clientX,
        startY: ev.clientY,
        frameW: rect.width,
        frameH: rect.height,
        origBox: { ...clampAuctionBox(auctionState.box) }
      };
      el.setPointerCapture(ev.pointerId);
    });

    el.addEventListener("pointermove", (ev) => {
      if (!dragCtx || ev.pointerId !== dragCtx.pointerId) return;
      const dx = ((ev.clientX - dragCtx.startX) / dragCtx.frameW) * 540;
      const dy = ((ev.clientY - dragCtx.startY) / dragCtx.frameH) * 960;
      const ob = dragCtx.origBox;
      let next = { ...ob };
      if (dragCtx.corner === "move") {
        next.x = ob.x + dx;
        next.y = ob.y + dy;
      } else {
        if (dragCtx.corner.includes("e")) next.w = ob.w + dx;
        if (dragCtx.corner.includes("s")) next.h = ob.h + dy;
        if (dragCtx.corner.includes("w")) {
          next.x = ob.x + dx;
          next.w = ob.w - dx;
        }
        if (dragCtx.corner.includes("n")) {
          next.y = ob.y + dy;
          next.h = ob.h - dy;
        }
      }
      auctionState.box = clampAuctionBox(next);
      syncAuctionOverlayBoxDom();
    });

    const finishDrag = (ev) => {
      if (!dragCtx || (ev && ev.pointerId !== dragCtx.pointerId)) return;
      dragCtx = null;
      syncAuctionOverlayBoxDom();
      sendAuctionAction("settings", { patch: { box: auctionState.box } });
    };
    el.addEventListener("pointerup", finishDrag);
    el.addEventListener("pointercancel", finishDrag);
  }

  function syncAuctionOverlayBoxDom() {
    ensureAuctionTransformOverlay();
    if (!auctionBoxEl) return;
    if (!auctionState.hudVisible || (!stageHoverActive && !dragCtx)) {
      auctionBoxEl.style.display = "none";
      return;
    }
    const b = clampAuctionBox(auctionState.box);
    auctionBoxEl.style.display = "block";
    auctionBoxEl.style.left = `${(b.x / 540) * 100}%`;
    auctionBoxEl.style.top = `${(b.y / 960) * 100}%`;
    auctionBoxEl.style.width = `${(b.w / 540) * 100}%`;
    auctionBoxEl.style.height = `${(b.h / 960) * 100}%`;
  }

  // --------------------------------------------------------------------------
  // UI BINDING FOR #module-live-auction
  // --------------------------------------------------------------------------
  function syncAuctionModuleUI() {
    const onAirLbl = document.getElementById("auctionOnAirCountLabel");
    if (onAirLbl) {
      onAirLbl.textContent = auctionState.hudVisible ? "1 / 1 ON AIR" : "0 / 1 ON AIR";
      onAirLbl.style.color = auctionState.hudVisible ? "#fe2c55" : "#94a3b8";
    }

    const st = auctionState.status || "idle";
    const lot = auctionState.currentLot || {};
    const remSec = getLiveRemainingSec();
    const inc = Number(lot.increment) || 2;

    // Update A1-A8 MIDI Pads
    const padHud = document.querySelector('[data-auction-pad="toggle_hud"]');
    const pillHud = document.getElementById("aucPadPill_toggle_hud");
    const subHud = document.getElementById("aucPadSub_toggle_hud");
    if (padHud) padHud.classList.toggle("live-pad", Boolean(auctionState.hudVisible));
    if (pillHud) {
      pillHud.textContent = auctionState.hudVisible ? "ON AIR" : "LIVE";
      pillHud.style.background = auctionState.hudVisible ? "#d91b42" : "";
      pillHud.style.color = auctionState.hudVisible ? "#ffffff" : "";
    }
    if (subHud) subHud.textContent = `${lot.lotCode || "#001"} • $${auctionState.currentBid || 0}`;

    const isTicking = st === "running" || st === "going_once" || st === "going_twice";
    const padClk = document.querySelector('[data-auction-pad="start_clock"]');
    const pillClk = document.getElementById("aucPadPill_start_clock");
    const subClk = document.getElementById("aucPadSub_start_clock");
    if (padClk) padClk.classList.toggle("live-pad", isTicking);
    if (pillClk) pillClk.textContent = isTicking ? "PAUSE" : "START";
    if (subClk) subClk.textContent = `${fmtClock(remSec)} (${lot.durationSec || 30}s)`;

    const subBid1 = document.getElementById("aucPadSub_bid_step");
    if (subBid1) {
      subBid1.textContent =
        (auctionState.bidCount || 0) === 0
          ? `Open Bid -> $${auctionState.currentBid || 0}`
          : `+$${inc} -> $${(auctionState.currentBid || 0) + inc}`;
    }

    const subBid2 = document.getElementById("aucPadSub_bid_double");
    if (subBid2) subBid2.textContent = `+$${inc * 2} -> $${(auctionState.currentBid || 0) + inc * 2}`;

    const padGoing = document.querySelector('[data-auction-pad="going"]');
    const subGoing = document.getElementById("aucPadSub_going");
    if (padGoing) padGoing.classList.toggle("staged-pad", st === "going_once" || st === "going_twice");
    if (subGoing) {
      subGoing.textContent =
        st === "going_once" ? "Now: Going Once!" : st === "going_twice" ? "Now: Going Twice!" : "Call 1x / 2x";
    }

    const padSold = document.querySelector('[data-auction-pad="sold"]');
    const subSold = document.getElementById("aucPadSub_sold");
    if (padSold) padSold.classList.toggle("live-pad", st === "sold");
    if (subSold) {
      subSold.textContent = st === "sold" ? `SOLD $${auctionState.currentBid}` : `Hammer $${auctionState.currentBid}`;
    }

    const subNext = document.getElementById("aucPadSub_next_lot");
    if (subNext) {
      subNext.textContent = `Lot ${(auctionState.activeLotIndex || 0) + 1} of ${auctionState.totalLots || 1}`;
    }

    const subUndo = document.getElementById("aucPadSub_undo");
    if (subUndo) {
      subUndo.textContent = `${auctionState.bidCount || 0} Bids Logged`;
    }

    // Update Staging Inputs (only when not actively focused so typing never jumps)
    const lotCodeIn = document.getElementById("v36AucLotCodeInput");
    const titleIn = document.getElementById("v36AucTitleInput");
    const condIn = document.getElementById("v36AucCondInput");
    const bidderIn = document.getElementById("v36AucBidderInput");
    const startIn = document.getElementById("v36AucStartBidInput");
    const incIn = document.getElementById("v36AucIncInput");
    const durIn = document.getElementById("v36AucDurInput");
    const skinSel = document.getElementById("v36AucThemeSelect");
    const sdChk = document.getElementById("v36AucSuddenDeathCheck");
    const gavChk = document.getElementById("v36AucGavelCheck");
    const queueSel = document.getElementById("v36AucQueueSelect");
    const ledgerLine = document.getElementById("v36AucLedgerSummary");

    if (lotCodeIn && document.activeElement !== lotCodeIn) lotCodeIn.value = lot.lotCode || "#001";
    if (titleIn && document.activeElement !== titleIn) titleIn.value = lot.title || "";
    if (condIn && document.activeElement !== condIn) condIn.value = lot.condition || "";
    if (bidderIn && document.activeElement !== bidderIn) {
      bidderIn.value = (auctionState.leadingBidder || "").replace(/^@+/, "");
    }
    if (startIn && document.activeElement !== startIn) startIn.value = String(lot.startBid || auctionState.quickStartBid || 10);
    if (incIn && document.activeElement !== incIn) incIn.value = String(lot.increment || auctionState.quickIncrement || 2);
    if (durIn && document.activeElement !== durIn) durIn.value = String(lot.durationSec || auctionState.quickDurationSec || 30);
    if (skinSel) skinSel.value = auctionState.theme || "obsidian";
    if (sdChk) sdChk.checked = Boolean(auctionState.suddenDeathEnabled);
    if (gavChk) gavChk.checked = Boolean(auctionState.gavelSoundEnabled);

    if (queueSel && Array.isArray(auctionState.lots)) {
      const wantOpts = auctionState.lots
        .map((l, idx) => `<option value="${idx}">${l.lotCode} — ${l.title} ($${l.startBid})</option>`)
        .join("");
      if (queueSel.__lastHtml !== wantOpts) {
        queueSel.innerHTML = wantOpts;
        queueSel.__lastHtml = wantOpts;
      }
      queueSel.value = String(auctionState.activeLotIndex || 0);
    }

    if (ledgerLine) {
      ledgerLine.textContent = `${auctionState.soldCount || 0} Sold • $${(auctionState.totalHammerGmv || 0).toLocaleString()} Hammer GMV`;
    }

    syncAuctionOverlayBoxDom();
  }

  function applyAuctionState(nextSt, ev) {
    if (!nextSt || typeof nextSt !== "object") return;
    auctionState = Object.assign({}, auctionState, nextSt);
    if (ev && ev.type === "bid" && ev.suddenDeath) {
      suddenDeathFlashUntilMs = Date.now() + 2600;
    }
    if (ev && ev.type === "sold" && ev.playGavel) {
      playLocalStudioGavel();
    }
    syncAuctionModuleUI();
  }

  function triggerDeckPad(target) {
    const bidderIn = document.getElementById("v36AucBidderInput");
    const cleanBidder = bidderIn ? bidderIn.value.trim() : "";

    if (target === "toggle_hud") return sendAuctionAction("toggle_hud");
    if (target === "start_clock" || target === "toggle_clock") return sendAuctionAction("toggle_clock");
    if (target === "bid_step" || target === "bid_1x") {
      return sendAuctionAction("bid", { incrementMultiplier: 1, bidder: cleanBidder });
    }
    if (target === "bid_double" || target === "bid_2x") {
      return sendAuctionAction("bid", { incrementMultiplier: 2, bidder: cleanBidder });
    }
    if (target === "going") return sendAuctionAction("going");
    if (target === "sold") return sendAuctionAction("sold", { winner: cleanBidder });
    if (target === "next_lot") {
      if (bidderIn) bidderIn.value = "";
      return sendAuctionAction("next_lot", { autoStart: false });
    }
    if (target === "undo") return sendAuctionAction("undo");
    if (target === "pass") return sendAuctionAction("pass");
    return null;
  }

  function bindAuctionDomEvents() {
    const grid = document.getElementById("v36AuctionMidiPadGrid");
    if (grid) {
      grid.addEventListener("click", (ev) => {
        const btn = ev.target.closest("[data-auction-pad]");
        if (!btn) return;
        const target = btn.getAttribute("data-auction-pad");
        triggerDeckPad(target);
      });
    }

    const applyLotBtn = document.getElementById("v36AucApplyLotBtn");
    if (applyLotBtn) {
      applyLotBtn.addEventListener("click", () => {
        const lotCode = (document.getElementById("v36AucLotCodeInput")?.value || "#001").trim();
        const title = (document.getElementById("v36AucTitleInput")?.value || "Live Auction Lot").trim();
        const condition = (document.getElementById("v36AucCondInput")?.value || "Verified").trim();
        const startBid = Number(document.getElementById("v36AucStartBidInput")?.value) || 10;
        const increment = Number(document.getElementById("v36AucIncInput")?.value) || 2;
        const durationSec = Number(document.getElementById("v36AucDurInput")?.value) || 30;
        sendAuctionAction("settings", {
          patch: { quickStartBid: startBid, quickIncrement: increment, quickDurationSec: durationSec }
        });
        sendAuctionAction("add_lot", {
          lot: { lotCode, title, condition, startBid, increment, durationSec },
          stageImmediately: true
        });
      });
    }

    const passBtn = document.getElementById("v36AucPassBtn");
    if (passBtn) passBtn.addEventListener("click", () => triggerDeckPad("pass"));

    const skinSel = document.getElementById("v36AucThemeSelect");
    if (skinSel) {
      skinSel.addEventListener("change", () => {
        sendAuctionAction("settings", { patch: { theme: skinSel.value } });
      });
    }

    const sdChk = document.getElementById("v36AucSuddenDeathCheck");
    if (sdChk) {
      sdChk.addEventListener("change", () => {
        sendAuctionAction("settings", { patch: { suddenDeathEnabled: sdChk.checked } });
      });
    }

    const gavChk = document.getElementById("v36AucGavelCheck");
    if (gavChk) {
      gavChk.addEventListener("change", () => {
        sendAuctionAction("settings", { patch: { gavelSoundEnabled: gavChk.checked } });
      });
    }

    const resetBoxBtn = document.getElementById("v36AucResetBoxBtn");
    if (resetBoxBtn) {
      resetBoxBtn.addEventListener("click", () => {
        sendAuctionAction("settings", { patch: { box: { x: 46, y: 164, w: 388, h: 166 } } });
      });
    }

    const queueSel = document.getElementById("v36AucQueueSelect");
    if (queueSel) {
      queueSel.addEventListener("change", () => {
        sendAuctionAction("stage_lot", { index: Number(queueSel.value) || 0, showHud: auctionState.hudVisible });
      });
    }

    const csvBtn = document.getElementById("v36AucImportCsvBtn");
    const csvInput = document.getElementById("v36AucCsvFileInput");
    if (csvBtn && csvInput) {
      csvBtn.addEventListener("click", () => csvInput.click());
      csvInput.addEventListener("change", async () => {
        const f = csvInput.files && csvInput.files[0];
        if (!f) return;
        const txt = await f.text();
        const res = await sendAuctionAction("import_csv", { csvText: txt });
        if (res && res.ok && res.state) {
          applyAuctionState(res.state, null);
          showAuctionToast(`Imported ${res.count} auction lots.`, false);
        }
        csvInput.value = "";
      });
    }

    const exportLedgerBtn = document.getElementById("v36AucExportLedgerBtn");
    if (exportLedgerBtn) {
      exportLedgerBtn.addEventListener("click", () => {
        const a = document.createElement("a");
        a.href = `${baseHost}/api/auction/export-csv?t=${Date.now()}`;
        a.download = "Sold_Lots_Packing_Ledger.csv";
        document.body.appendChild(a);
        a.click();
        a.remove();
      });
    }

    const clearLedgerBtn = document.getElementById("v36AucClearLedgerBtn");
    if (clearLedgerBtn) {
      clearLedgerBtn.addEventListener("click", () => {
        if (!window.confirm("Clear all sold auction lots and hammer totals from the packing ledger?")) return;
        sendAuctionAction("clear_ledger");
      });
    }

    const syncNativeBtn = document.getElementById("v36AucSyncConsoleBtn");
    if (syncNativeBtn) {
      syncNativeBtn.addEventListener("click", () => sendAuctionAction("open_native_auction"));
    }

    const quickLinkBtn = document.getElementById("v36AucQuickLinkBtn");
    if (quickLinkBtn) {
      quickLinkBtn.addEventListener("click", () => sendAuctionAction("open_quick_product"));
    }
  }

  // Subscribe to shared Studio SSE singleton for zero-latency Auction & Music updates (H-02)
  try {
    const es = typeof window.xlGetStudioEventSource === "function"
      ? window.xlGetStudioEventSource()
      : new EventSource(`${baseHost}/events/stream`);
    if (es) {
      es.addEventListener("auction_state", (ev) => {
        try {
          const data = JSON.parse(ev.data || "{}");
          if (data && data.auction) applyAuctionState(data.auction, data.event || null);
        } catch (_) {}
      });
      es.addEventListener("music_state", (ev) => {
        try {
          const data = JSON.parse(ev.data || "{}");
          if (data && data.music) renderNativeSpotifyStatus(data.music);
        } catch (_) {}
      });
    }
  } catch (_) {}

  // Keep UI countdown label crisp every 250ms while clock is active
  setInterval(() => {
    const st = auctionState.status;
    if (st === "running" || st === "going_once" || st === "going_twice") {
      const subClk = document.getElementById("aucPadSub_start_clock");
      if (subClk) {
        subClk.textContent = `${fmtClock(getLiveRemainingSec())} (${auctionState.currentLot?.durationSec || 30}s)`;
      }
    }
  }, 250);

  // Initial state fetch (Guaranteed Off-Air on boot!)
  fetch(`${baseHost}/api/auction/state`)
    .then((r) => r.json())
    .then((d) => {
      if (d && d.ok && d.auction) {
        // Enforce clean Off-Air boot
        d.auction.hudVisible = false;
        applyAuctionState(d.auction, null);
      }
    })
    .catch(() => {});

  bindAuctionDomEvents();

  window.xlAuctionSuite = {
    getState: () => ({ ...auctionState, remainingSec: getLiveRemainingSec() }),
    triggerDeckPad,
    sendAction: sendAuctionAction,
    drawOverlay: drawAuctionHudOnBroadcastCanvas
  };
})();
