// ============================================================================
// XL CREATOR STUDIO v3.8 — LIVE PRODUCTION SAFETY & BEGINNER HOST KPI ENGINE
// - Live Broadcast Safety: Mute Mic (M) + Host Stage Banner, BRB Slate (F4),
//   Single-Cam 1x/2x Close-Up (Z), Mirror Preview (Labels Safe), Music Route Tag,
//   and Live Broadcast Health Pill (RTMPS Bitrate/Drop + Keyless VCam Link).
// - Beginner Host Onboarding & KPI Engine: Green Room Hero Product #1,
//   Go LIVE 3-Step Checklist + Phone Remote Deck, Auction Shop SKU Picker,
//   EZ 3-SKU Hero Strip, 1-Row Live Mini-Scoreboard, 5-Ft Buyer Question Queue,
//   Flash Last-60s/15s Eye-Level Cues, and Plain-English EZ Co-Pilot Nudges.
// ============================================================================
(function initXlV38ProductionAndHostKpi() {
  "use strict";

  const MIRROR_STORAGE_KEY = "xl_v38_mirror_preview";
  const FIVE_FOOT_STORAGE_KEY = "xl_v38_five_foot_chat";

  let mirrorPreviewEnabled = false;
  let fiveFootChatEnabled = false;
  const answeredQuestionSeqs = new Set();
  let lastFlashCueBucket = ""; // "" | "60" | "15"
  let coachCueClearTimer = null;

  try {
    const savedMirror = localStorage.getItem(MIRROR_STORAGE_KEY);
    mirrorPreviewEnabled = savedMirror === "1";
    const saved5ft = localStorage.getItem(FIVE_FOOT_STORAGE_KEY);
    fiveFootChatEnabled = saved5ft === "1";
  } catch (_) {}

  function escHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function injectV38Styles() {
    if (document.getElementById("v38ProductionKpiStyles")) return;
    const st = document.createElement("style");
    st.id = "v38ProductionKpiStyles";
    st.textContent = `
      /* 1. Preview-Only Camera Mirror Layer (Mirrors ONLY Live Camera — Overlays, BRB & Stream Text Stay Forward!) */
      #v38LocalMirrorCanvas {
        display: none;
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: contain;
        pointer-events: none;
        z-index: 2;
      }
      #xlGrMirrorCanvas.v38-mirror-preview {
        transform: scaleX(-1);
      }

      /* 2. Host-Only Stage Mute Warning Banner (Never Rendered onto Stream Canvas) */
      #xlMicMutedStageBanner {
        display: none;
        position: absolute;
        top: 10px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 36;
        padding: 6px 14px;
        border-radius: 999px;
        background: rgba(190, 18, 60, 0.94);
        border: 1px solid #fda4af;
        color: #ffffff;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.02em;
        white-space: nowrap;
        pointer-events: auto;
        cursor: pointer;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
      }
      body.v38-mic-muted #xlMicMutedStageBanner {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }

      /* 3. Stage Safety & Single-Cam Framing Buttons (EZ & Pro Bottom Bars) */
      .v38-stage-btn {
        min-height: 36px;
        padding: 0 11px;
        border-radius: 7px;
        background: #131926;
        border: 1px solid rgba(148, 163, 184, 0.28);
        color: #e2e8f0;
        font-size: 12.5px;
        font-weight: 600;
        white-space: nowrap;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
      }
      .v38-stage-btn:hover {
        border-color: rgba(248, 250, 252, 0.45);
        color: #ffffff;
      }
      .v38-stage-btn.is-active {
        background: rgba(248, 250, 252, 0.16);
        border-color: rgba(248, 250, 252, 0.5);
        color: #ffffff;
      }
      .v38-stage-btn.is-muted {
        background: rgba(190, 18, 60, 0.28);
        border-color: #fb7185;
        color: #fecdd3;
      }
      .v38-stage-btn.is-brb {
        background: rgba(245, 158, 11, 0.22);
        border-color: #fbbf24;
        color: #fef08a;
      }
      /* Hide Single-Cam 2x button on Pro Dock when Camera 2 is active (since Main/Close-Up handles 2-cam) */
      body:not(.v37-single-cam) #proBarZoom2xBtn {
        display: none !important;
      }

      /* 4. Compact 3-SKU Hero Strip in EZ Mode */
      #v38EzHeroSkuSection {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding-bottom: 10px;
        margin-bottom: 8px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.14);
      }
      .v38-sku-strip-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .v38-sku-strip-title {
        font-size: 12.5px;
        font-weight: 700;
        color: #cbd5e1;
      }
      .v38-sku-pill-list {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .v38-sku-pill {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        width: 100%;
        min-height: 36px;
        padding: 6px 10px;
        border-radius: 8px;
        background: #121722;
        border: 1px solid rgba(148, 163, 184, 0.22);
        color: #e2e8f0;
        font-size: 12.5px;
        text-align: left;
        cursor: pointer;
      }
      .v38-sku-pill:hover {
        background: #182030;
        border-color: rgba(248, 250, 252, 0.38);
      }
      .v38-sku-pill.is-pinned {
        background: rgba(248, 250, 252, 0.14);
        border-color: #f8fafc;
        color: #ffffff;
      }
      .v38-sku-pill-left {
        display: flex;
        align-items: center;
        gap: 7px;
        min-width: 0;
        flex: 1;
      }
      .v38-sku-num {
        font-family: var(--font-mono);
        font-size: 11.5px;
        font-weight: 700;
        color: #94a3b8;
        flex-shrink: 0;
      }
      .v38-sku-pill.is-pinned .v38-sku-num {
        color: #6ee7b7;
      }
      .v38-sku-name {
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .v38-sku-meta {
        font-family: var(--font-mono);
        font-size: 11.5px;
        color: #cbd5e1;
        flex-shrink: 0;
      }
      #v38EzQuickSkuForm {
        display: none;
        grid-template-columns: 1fr 74px auto;
        gap: 5px;
        align-items: center;
      }
      #v38EzQuickSkuForm.is-open {
        display: grid;
      }

      /* 5. Live Mini-Scoreboard & Plain-English EZ Co-Pilot Banner */
      #v38LiveMiniScoreboard {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 6px 10px;
        padding: 6px 9px;
        border-radius: 7px;
        background: #101520;
        border: 1px solid rgba(148, 163, 184, 0.18);
        font-size: 12px;
        color: #cbd5e1;
        flex-shrink: 0;
      }
      .v38-sb-stat strong {
        font-family: var(--font-mono);
        color: #f8fafc;
        font-weight: 700;
      }
      .v38-sb-stat.is-stale strong {
        color: #fcd34d;
      }
      #v38EzCopilotBanner {
        display: none;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 7px 10px;
        border-radius: 8px;
        background: rgba(56, 189, 248, 0.11);
        border: 1px solid rgba(56, 189, 248, 0.35);
        color: #e0f2fe;
        font-size: 12.5px;
        line-height: 1.3;
        flex-shrink: 0;
      }
      body[data-ui-level="ez"] #v38EzCopilotBanner.has-cue {
        display: flex;
      }

      /* 6. 5-Foot Teleprompter-Scale Buyer Question Queue & Enlarged Chat */
      body.v38-five-foot-chat #liveChatFeedList .live-chat-body {
        font-size: 17.5px !important;
        line-height: 1.35 !important;
        font-weight: 500 !important;
      }
      body.v38-five-foot-chat #liveChatFeedList .live-chat-author {
        font-size: 13px !important;
      }
      #v38PinnedQuestionQueue {
        display: none;
        flex-direction: column;
        gap: 6px;
        flex-shrink: 0;
      }
      body.v38-five-foot-chat #v38PinnedQuestionQueue.has-questions {
        display: flex;
      }
      .v38-q-card {
        padding: 9px 11px;
        border-radius: 8px;
        background: #161d2c;
        border: 1px solid rgba(248, 250, 252, 0.38);
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .v38-q-card-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        font-size: 12px;
        color: #93c5fd;
        font-weight: 600;
      }
      .v38-q-card-text {
        font-size: 19px;
        line-height: 1.3;
        font-weight: 700;
        color: #ffffff;
        word-break: break-word;
      }

      /* 7. Go LIVE Last-Mile 3-Step Checklist */
      .v38-golive-steps {
        display: flex;
        flex-direction: column;
        gap: 5px;
        padding: 9px 11px;
        border-radius: 8px;
        background: #0b101b;
        border: 1px solid rgba(148, 163, 184, 0.2);
        font-size: 12px;
        color: #cbd5e1;
        line-height: 1.38;
      }
    `;
    document.head.appendChild(st);
  }

  function showEyeLineCue(msg, durationMs) {
    const el = document.getElementById("v37StageCoachBanner");
    if (!el) return;
    el.textContent = msg;
    el.style.display = "inline-flex";
    clearTimeout(coachCueClearTimer);
    if (durationMs > 0) {
      coachCueClearTimer = setTimeout(() => {
        el.style.display = "none";
      }, durationMs);
    }
  }

  // --------------------------------------------------------------------------
  // 1. STAGE SAFETY CONTROLS: MUTE MIC (M), BRB (F4), 1x/2x ZOOM (Z), 4m PACE
  // --------------------------------------------------------------------------
  function getCurrentZoom2xActive() {
    if (window.xlCamAudioPro && typeof window.xlCamAudioPro.getState === "function") {
      const st = window.xlCamAudioPro.getState();
      return Boolean(st && Number(st.sensorZoom) >= 1.8);
    }
    return false;
  }

  function toggleZoom2x() {
    if (!window.xlCamAudioPro || typeof window.xlCamAudioPro.updateState !== "function") return false;
    const nextZoom = getCurrentZoom2xActive() ? 1.0 : 2.0;
    window.xlCamAudioPro.updateState({ sensorZoom: nextZoom });
    syncStageSafetyButtons();
    return nextZoom >= 1.8;
  }

  function syncStageSafetyButtons() {
    const muted = Boolean(window.xlStudioMic && window.xlStudioMic.isMuted());
    document.body.classList.toggle("v38-mic-muted", muted);

    ["ezBarMuteMicBtn", "proBarMuteMicBtn", "shortVideoMuteMicBtn"].forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.classList.toggle("is-muted", muted);
      btn.textContent = muted ? "Mic Muted (M)" : "Mute Mic";
      btn.setAttribute("aria-pressed", muted ? "true" : "false");
    });

    const brbOn = Boolean(window.xlStudioV3 && typeof window.xlStudioV3.isBrbActive === "function" && window.xlStudioV3.isBrbActive());
    ["ezBarBrbBtn", "proBarBrbBtn"].forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.classList.toggle("is-brb", brbOn);
      btn.textContent = brbOn ? "BRB On Air" : "BRB";
      btn.setAttribute("aria-pressed", brbOn ? "true" : "false");
    });

    const zoom2x = getCurrentZoom2xActive();
    ["ezBarZoom2xBtn", "proBarZoom2xBtn"].forEach((id) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      btn.classList.toggle("is-active", zoom2x);
      btn.textContent = zoom2x ? "2x Close-Up" : "1x Wide";
      btn.setAttribute("aria-pressed", zoom2x ? "true" : "false");
    });

    const loopOn = Boolean(
      window.xlStudioV2 && typeof window.xlStudioV2.isFourMinLoopRunning === "function" && window.xlStudioV2.isFourMinLoopRunning()
    );
    const ezPace = document.getElementById("ezBarPaceBtn");
    if (ezPace) {
      const isLive = document.body.getAttribute("data-v37-ws") !== "video";
      ezPace.style.display = isLive ? "inline-flex" : "none";
      ezPace.classList.toggle("is-active", loopOn);
      ezPace.textContent = loopOn ? "4m Pace: On" : "4m Pace";
    }
    const ezBrb = document.getElementById("ezBarBrbBtn");
    if (ezBrb) {
      const isLive = document.body.getAttribute("data-v37-ws") !== "video";
      ezBrb.style.display = isLive ? "inline-flex" : "none";
    }
  }

  function setupStageSafetyControls() {
    const previewFrame = document.getElementById("previewFrame");
    if (previewFrame && !document.getElementById("xlMicMutedStageBanner")) {
      const banner = document.createElement("button");
      banner.type = "button";
      banner.id = "xlMicMutedStageBanner";
      banner.textContent = "MIC MUTED — PRESS M OR CLICK TO UNMUTE";
      banner.title = "Only visible to you — never shown to stream viewers";
      banner.addEventListener("click", () => {
        if (window.xlStudioMic) window.xlStudioMic.setMuted(false);
      });
      previewFrame.appendChild(banner);
    }

    const ezBar = document.getElementById("ezStageControlBar");
    if (ezBar && !document.getElementById("ezBarMuteMicBtn")) {
      const ezMicSel = document.getElementById("ezBarMicSelect");
      const ezPrimary = document.getElementById("ezBarPrimaryBtn");

      const zoomBtn = document.createElement("button");
      zoomBtn.type = "button";
      zoomBtn.id = "ezBarZoom2xBtn";
      zoomBtn.className = "v38-stage-btn";
      zoomBtn.title = "Toggle 1x Wide vs. 2x Product Close-Up (Key: Z)";
      zoomBtn.textContent = "1x Wide";
      zoomBtn.addEventListener("click", toggleZoom2x);

      const muteBtn = document.createElement("button");
      muteBtn.type = "button";
      muteBtn.id = "ezBarMuteMicBtn";
      muteBtn.className = "v38-stage-btn";
      muteBtn.title = "Mute or unmute your microphone (Key: M)";
      muteBtn.textContent = "Mute Mic";
      muteBtn.addEventListener("click", () => window.xlStudioMic && window.xlStudioMic.toggle());

      const paceBtn = document.createElement("button");
      paceBtn.type = "button";
      paceBtn.id = "ezBarPaceBtn";
      paceBtn.className = "v38-stage-btn";
      paceBtn.title = "Start 4-minute Hook -> Demo -> Pin -> Flash pacing cues above camera";
      paceBtn.textContent = "4m Pace";
      paceBtn.addEventListener("click", () => {
        if (window.xlStudioV2 && typeof window.xlStudioV2.toggleFourMinLoop === "function") {
          window.xlStudioV2.toggleFourMinLoop();
        } else {
          document.getElementById("bottomLoopToggleBtn")?.click();
        }
        syncStageSafetyButtons();
      });

      const brbBtn = document.createElement("button");
      brbBtn.type = "button";
      brbBtn.id = "ezBarBrbBtn";
      brbBtn.className = "v38-stage-btn";
      brbBtn.title = "Show 'Be Right Back' slate while restocking (Key: F4)";
      brbBtn.textContent = "BRB";
      brbBtn.addEventListener("click", () => {
        if (window.xlStudioV3 && typeof window.xlStudioV3.toggleBrbSlate === "function") {
          window.xlStudioV3.toggleBrbSlate();
        }
        syncStageSafetyButtons();
      });

      const ezCamSel = document.getElementById("ezBarCamSelect");
      if (ezCamSel && ezCamSel.nextSibling) ezBar.insertBefore(zoomBtn, ezCamSel.nextSibling);
      else ezBar.insertBefore(zoomBtn, ezPrimary);

      if (ezMicSel && ezMicSel.nextSibling) ezBar.insertBefore(muteBtn, ezMicSel.nextSibling);
      else ezBar.insertBefore(muteBtn, ezPrimary);

      ezBar.insertBefore(paceBtn, ezPrimary);
      ezBar.insertBefore(brbBtn, ezPrimary);
    }

    const proLiveDock = document.getElementById("liveStreamTransportDock");
    if (proLiveDock && !document.getElementById("proBarMuteMicBtn")) {
      const anchor = document.getElementById("v37AllOffDockBtn") || document.getElementById("clipLast30Btn") || proLiveDock.firstChild;

      const zoomBtn = document.createElement("button");
      zoomBtn.type = "button";
      zoomBtn.id = "proBarZoom2xBtn";
      zoomBtn.className = "btn-secondary v38-stage-btn";
      zoomBtn.style.minHeight = "34px";
      zoomBtn.title = "Single-Camera 1x Wide vs. 2x Product Close-Up (Key: Z)";
      zoomBtn.textContent = "1x Wide";
      zoomBtn.addEventListener("click", toggleZoom2x);

      const muteBtn = document.createElement("button");
      muteBtn.type = "button";
      muteBtn.id = "proBarMuteMicBtn";
      muteBtn.className = "btn-secondary v38-stage-btn";
      muteBtn.style.minHeight = "34px";
      muteBtn.title = "Mute or unmute microphone (Key: M)";
      muteBtn.textContent = "Mute Mic";
      muteBtn.addEventListener("click", () => window.xlStudioMic && window.xlStudioMic.toggle());

      const brbBtn = document.createElement("button");
      brbBtn.type = "button";
      brbBtn.id = "proBarBrbBtn";
      brbBtn.className = "btn-secondary v38-stage-btn";
      brbBtn.style.minHeight = "34px";
      brbBtn.title = "Toggle 'Be Right Back' broadcast slate (Key: F4)";
      brbBtn.textContent = "BRB";
      brbBtn.addEventListener("click", () => {
        if (window.xlStudioV3 && typeof window.xlStudioV3.toggleBrbSlate === "function") {
          window.xlStudioV3.toggleBrbSlate();
        }
        syncStageSafetyButtons();
      });

      proLiveDock.insertBefore(zoomBtn, anchor);
      proLiveDock.insertBefore(muteBtn, anchor);
      proLiveDock.insertBefore(brbBtn, anchor);
    }

    const shortDock = document.getElementById("shortVideoTransportDock");
    if (shortDock && !document.getElementById("shortVideoMuteMicBtn")) {
      const recBtn = document.getElementById("recordBtn");
      const muteBtn = document.createElement("button");
      muteBtn.type = "button";
      muteBtn.id = "shortVideoMuteMicBtn";
      muteBtn.className = "btn-secondary v38-stage-btn";
      muteBtn.style.minHeight = "34px";
      muteBtn.title = "Mute or unmute microphone (Key: M)";
      muteBtn.textContent = "Mute Mic";
      muteBtn.addEventListener("click", () => window.xlStudioMic && window.xlStudioMic.toggle());
      shortDock.insertBefore(muteBtn, recBtn || shortDock.firstChild);
    }

    window.addEventListener("xl-mic-mute-changed", syncStageSafetyButtons);
    if (window.xlCamAudioPro && typeof window.xlCamAudioPro.onStateChange === "function") {
      window.xlCamAudioPro.onStateChange(syncStageSafetyButtons);
    }

    window.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName ? e.target.tagName : "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable)) return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.code === "KeyM" && !e.shiftKey) {
        e.preventDefault();
        if (window.xlStudioMic) window.xlStudioMic.toggle();
      } else if (e.code === "KeyZ" && !e.shiftKey) {
        e.preventDefault();
        toggleZoom2x();
      }
    });
  }

  // --------------------------------------------------------------------------
  // 2. MIRROR PREVIEW (LABELS SAFE) & MUSIC ROUTING STATUS SUB-TAG
  // --------------------------------------------------------------------------
  let localMirrorRafId = null;

  function ensureLocalMirrorCanvas() {
    const previewFrame = document.getElementById("previewFrame");
    const camCanvas = document.getElementById("camCanvas");
    if (!previewFrame || !camCanvas) return null;
    let mCanvas = document.getElementById("v38LocalMirrorCanvas");
    if (!mCanvas) {
      mCanvas = document.createElement("canvas");
      mCanvas.id = "v38LocalMirrorCanvas";
      mCanvas.width = camCanvas.width || 1080;
      mCanvas.height = camCanvas.height || 1920;
      camCanvas.insertAdjacentElement("afterend", mCanvas);
    }
    return mCanvas;
  }

  function renderLocalMirrorTick() {
    const mCanvas = ensureLocalMirrorCanvas();
    const grCanvas = document.getElementById("xlGrMirrorCanvas");
    const stageRefs = window.__xlStageCanvases || {};
    const rawVideo = stageRefs.rawVideo || document.getElementById("rawVideo");
    const cropCanvas = stageRefs.cropCanvas;
    const camCanvas = stageRefs.camCanvas || document.getElementById("camCanvas");
    const liveCamActive = Boolean(rawVideo && rawVideo.readyState >= 2 && rawVideo.videoWidth > 0);
    const brbOn = Boolean(window.xlStudioV3 && typeof window.xlStudioV3.isBrbActive === "function" && window.xlStudioV3.isBrbActive());

    if (grCanvas) {
      grCanvas.classList.toggle("v38-mirror-preview", mirrorPreviewEnabled && liveCamActive);
    }

    if (!mirrorPreviewEnabled || !mCanvas || !cropCanvas || !camCanvas || !liveCamActive || brbOn) {
      if (mCanvas) mCanvas.style.display = "none";
      if (mirrorPreviewEnabled) {
        localMirrorRafId = requestAnimationFrame(renderLocalMirrorTick);
      }
      return;
    }

    if (mCanvas.width !== camCanvas.width || mCanvas.height !== camCanvas.height) {
      mCanvas.width = camCanvas.width;
      mCanvas.height = camCanvas.height;
    }
    const mCtx = mCanvas.getContext("2d");
    if (mCtx) {
      mCanvas.style.display = "block";
      mCtx.save();
      mCtx.clearRect(0, 0, mCanvas.width, mCanvas.height);
      mCtx.translate(mCanvas.width, 0);
      mCtx.scale(-1, 1);
      mCtx.drawImage(cropCanvas, 0, 0, mCanvas.width, mCanvas.height);
      mCtx.restore();
      if (typeof window.xlDrawCanvasStageOverlays === "function") {
        window.xlDrawCanvasStageOverlays(mCtx);
      }
    }
    localMirrorRafId = requestAnimationFrame(renderLocalMirrorTick);
  }

  function applyMirrorPreviewState(enabled) {
    mirrorPreviewEnabled = Boolean(enabled);
    try {
      localStorage.setItem(MIRROR_STORAGE_KEY, mirrorPreviewEnabled ? "1" : "0");
    } catch (_) {}
    cancelAnimationFrame(localMirrorRafId);
    if (mirrorPreviewEnabled) {
      localMirrorRafId = requestAnimationFrame(renderLocalMirrorTick);
    } else {
      const mCanvas = document.getElementById("v38LocalMirrorCanvas");
      if (mCanvas) mCanvas.style.display = "none";
      const grCanvas = document.getElementById("xlGrMirrorCanvas");
      if (grCanvas) grCanvas.classList.remove("v38-mirror-preview");
    }

    ["v38ProMirrorCheck", "v38GrMirrorCheck"].forEach((id) => {
      const chk = document.getElementById(id);
      if (chk && chk.checked !== mirrorPreviewEnabled) chk.checked = mirrorPreviewEnabled;
    });
  }

  function setupMirrorAndMusicClarity() {
    const camCard = document.getElementById("webcamSettingsCard");
    const audioQuick = document.getElementById("v37UnifiedAudioQuickRow");
    if (camCard && !document.getElementById("v38MirrorPreviewRow")) {
      const row = document.createElement("label");
      row.id = "v38MirrorPreviewRow";
      row.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0 2px;font-size:12.5px;color:#cbd5e1;cursor:pointer;";
      row.title = "Mirrors only your local Studio preview — viewers still read packaging and text normally";
      row.innerHTML = `
        <span>Mirror My Preview (Stream Text Stays Readable)</span>
        <input type="checkbox" id="v38ProMirrorCheck" />
      `;
      if (audioQuick && audioQuick.parentElement === camCard) {
        camCard.insertBefore(row, audioQuick);
      } else {
        camCard.appendChild(row);
      }
      const chk = document.getElementById("v38ProMirrorCheck");
      chk.checked = mirrorPreviewEnabled;
      chk.addEventListener("change", () => applyMirrorPreviewState(chk.checked));
    }

    const flipHBtn = document.getElementById("flipHBtn");
    if (flipHBtn) {
      flipHBtn.title = "Flips the actual broadcast output (warning: packaging text will appear backwards to viewers)";
    }

    const proMusicWrap = document.getElementById("v37ProMusicMirrorWrap");
    const musicSel = document.getElementById("liveMusicSourceSelect");
    const ezMusicSel = document.getElementById("ezBarMusicSelect");
    if (proMusicWrap && !document.getElementById("v38MusicRouteNote")) {
      const note = document.createElement("div");
      note.id = "v38MusicRouteNote";
      note.style.cssText = "font-size:11.5px;font-weight:600;margin-top:2px;";
      proMusicWrap.appendChild(note);
    }

    const syncMusicRoutingLabel = () => {
      const val = musicSel ? musicSel.value : "off";
      const note = document.getElementById("v38MusicRouteNote");
      let txt = "Music Off";
      let col = "#94a3b8";
      if (!val || val === "off" || val === "none") {
        txt = "Music Off";
        col = "#94a3b8";
      } else if (val === "spotify_native" || val === "external") {
        txt = "Local Headphones Only — Never Sent to Stream (Copyright Safe)";
        col = "#fcd34d";
      } else if (val === "pc_loopback") {
        txt = "On Stream — Captures PC Audio (Commercial-Safe Only)";
        col = "#fcd34d";
      } else {
        txt = "On Stream (-24 dB Auto-Ducks Under Voice)";
        col = "#6ee7b7";
      }
      if (note) {
        note.textContent = txt;
        note.style.color = col;
      }
      if (ezMusicSel) {
        ezMusicSel.title = `Background Music — ${txt}`;
      }
    };

    if (musicSel) {
      musicSel.addEventListener("change", syncMusicRoutingLabel);
      syncMusicRoutingLabel();
    }

    applyMirrorPreviewState(mirrorPreviewEnabled);
  }

  // --------------------------------------------------------------------------
  // 3. GREEN ROOM HERO PRODUCT #1, GO LIVE CHECKLIST & AUCTION SKU PICKER
  // --------------------------------------------------------------------------
  function setupOnboardingAndSkuHydration() {
    // A. Green Room Hero Product #1 + Mirror Check
    const grHandleWrap = document.getElementById("xlGrHandleWrap");
    const grEnterBtn = document.getElementById("xlGrEnterBtn");
    if (grHandleWrap && !document.getElementById("xlGrHeroSkuRow")) {
      const heroRow = document.createElement("div");
      heroRow.id = "xlGrHeroSkuRow";
      heroRow.style.cssText = "display:grid;grid-template-columns:1fr 104px;gap:8px;margin-top:6px;";
      heroRow.innerHTML = `
        <div class="control-group" style="gap:4px;">
          <label class="control-label" for="xlGrHeroTitleInput" style="font-size:12px;">First Product to Pitch (Optional)</label>
          <input id="xlGrHeroTitleInput" type="text" placeholder="e.g. Vitamin C Glow Serum" style="min-height:36px;font-size:13px;padding:0 10px;" />
        </div>
        <div class="control-group" style="gap:4px;">
          <label class="control-label" for="xlGrHeroPriceInput" style="font-size:12px;">Price</label>
          <input id="xlGrHeroPriceInput" type="text" placeholder="$24.99" style="min-height:36px;font-size:13px;padding:0 10px;" />
        </div>
      `;
      grHandleWrap.appendChild(heroRow);

      const mirrorOpt = document.createElement("label");
      mirrorOpt.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;font-size:12px;color:#cbd5e1;cursor:pointer;";
      mirrorOpt.innerHTML = `
        <span>Mirror my preview (stream text stays readable)</span>
        <input type="checkbox" id="v38GrMirrorCheck" />
      `;
      grHandleWrap.appendChild(mirrorOpt);
      const grChk = document.getElementById("v38GrMirrorCheck");
      grChk.checked = mirrorPreviewEnabled;
      grChk.addEventListener("change", () => applyMirrorPreviewState(grChk.checked));
    }

    if (grEnterBtn && !grEnterBtn.dataset.v38HeroHooked) {
      grEnterBtn.dataset.v38HeroHooked = "1";
      grEnterBtn.addEventListener(
        "click",
        () => {
          const tEl = document.getElementById("xlGrHeroTitleInput");
          const pEl = document.getElementById("xlGrHeroPriceInput");
          const title = tEl ? tEl.value.trim() : "";
          const price = pEl ? pEl.value.trim() : "";
          if (title && window.xlStudioV3 && typeof window.xlStudioV3.addLocalShopSku === "function") {
            window.xlStudioV3.addLocalShopSku(title, price || "$29.99", true);
          }
        },
        true
      );
    }

    // B. Go LIVE Keyless Modal 3-Step Last-Mile Checklist + Phone Remote Deck Button
    const keylessPane = document.getElementById("goLiveKeylessPane");
    const startKeylessBtn = document.getElementById("startKeylessLiveBtn");
    if (keylessPane && !document.getElementById("v38GoLiveStepsBox")) {
      const steps = document.createElement("div");
      steps.id = "v38GoLiveStepsBox";
      steps.className = "v38-golive-steps";
      steps.innerHTML = `
        <div><strong>1.</strong> Click <strong>Open &amp; Stream</strong> — Studio and TikTok LIVE Manager tile side-by-side automatically.</div>
        <div><strong>2.</strong> In TikTok LIVE Manager, choose Camera: <strong>XL Studio Virtual Camera</strong>.</div>
        <div><strong>3.</strong> Pin your #1 Shop item and press <strong>Go LIVE</strong> on TikTok.</div>
      `;
      const btnRow = startKeylessBtn ? startKeylessBtn.parentElement : null;
      if (btnRow && btnRow.parentElement === keylessPane) {
        keylessPane.insertBefore(steps, btnRow);
        const deckBtn = document.createElement("button");
        deckBtn.type = "button";
        deckBtn.id = "v38GoLivePhoneDeckBtn";
        deckBtn.className = "btn-secondary";
        deckBtn.style.cssText = "flex:0 0 auto;padding:7px 12px;margin-right:auto;";
        deckBtn.textContent = "Phone Remote Deck";
        deckBtn.title = "Control overlays & pins from your phone while standing 5 feet from your desk";
        deckBtn.addEventListener("click", () => {
          document.getElementById("goLiveModal").style.display = "none";
          document.getElementById("openDeckControllerModalBtn")?.click();
        });
        btnRow.insertBefore(deckBtn, btnRow.firstChild);
      }
    }

    // C. Pro LIVE Auction "Load From Shop Bag SKU" Quick Picker
    const lotCodeInput = document.getElementById("v36AucLotCodeInput");
    if (lotCodeInput && !document.getElementById("v38AucSkuQuickPick")) {
      const lotRow = lotCodeInput.parentElement;
      if (lotRow && lotRow.parentElement) {
        const wrap = document.createElement("div");
        wrap.style.cssText = "display:flex;flex-direction:column;gap:4px;margin-bottom:4px;";
        wrap.innerHTML = `
          <select id="v38AucSkuQuickPick" style="font-size:12.5px;">
            <option value="">Load item from Shop Bag...</option>
          </select>
        `;
        lotRow.parentElement.insertBefore(wrap, lotRow);
        const sel = document.getElementById("v38AucSkuQuickPick");
        sel.addEventListener("change", () => {
          const val = sel.value;
          if (!val) return;
          const products = (window.xlStudioV3 && window.xlStudioV3.getShopProducts && window.xlStudioV3.getShopProducts()) || [];
          const picked = products.find((p) => String(p.index) === val);
          if (!picked) return;
          const codeEl = document.getElementById("v36AucLotCodeInput");
          const titleEl = document.getElementById("v36AucTitleInput");
          const startEl = document.getElementById("v36AucStartBidInput");
          const numPrice = parseFloat(String(picked.price || "").replace(/[^0-9.]/g, ""));
          if (codeEl) codeEl.value = `#${String(picked.index || "1").padStart(3, "0")}`;
          if (titleEl) titleEl.value = picked.title || "Live Auction Lot";
          if (startEl && Number.isFinite(numPrice) && numPrice > 0) {
            startEl.value = String(Math.max(1, Math.round(numPrice)));
          }
          document.getElementById("v36AucApplyLotBtn")?.click();
          sel.value = "";
        });
      }
    }
  }

  function refreshAuctionSkuPickerOptions() {
    const sel = document.getElementById("v38AucSkuQuickPick");
    if (!sel) return;
    const products = (window.xlStudioV3 && window.xlStudioV3.getShopProducts && window.xlStudioV3.getShopProducts()) || [];
    const html =
      `<option value="">${products.length ? `Load from Shop Bag (${products.length} SKUs)...` : "Load item from Shop Bag..."}</option>` +
      products
        .map((p, i) => {
          const idx = String(p.index || i + 1);
          return `<option value="${escHtml(idx)}">#${escHtml(idx.padStart(2, "0"))} — ${escHtml(p.title)} (${escHtml(p.price || "$29.99")})</option>`;
        })
        .join("");
    if (sel.__lastHtml !== html) {
      sel.innerHTML = html;
      sel.__lastHtml = html;
    }
  }

  // --------------------------------------------------------------------------
  // 4. EZ 3-SKU HERO STRIP, MINI-SCOREBOARD, 5-FT BUYER Q QUEUE & EZ CO-PILOT
  // --------------------------------------------------------------------------
  function setupEzHeroSkuStrip() {
    const ezBoosters = document.getElementById("module-ez-boosters");
    if (!ezBoosters || document.getElementById("v38EzHeroSkuSection")) return;

    const sec = document.createElement("div");
    sec.id = "v38EzHeroSkuSection";
    sec.innerHTML = `
      <div class="v38-sku-strip-head">
        <span class="v38-sku-strip-title">Featured Products (1-Tap Pin)</span>
        <button type="button" id="v38EzAddSkuToggleBtn" class="btn-secondary" style="min-height:26px !important;padding:2px 9px !important;font-size:12px !important;">+ SKU</button>
      </div>
      <form id="v38EzQuickSkuForm" autocomplete="off">
        <input id="v38EzSkuTitleIn" type="text" placeholder="Product name" style="min-height:32px !important;padding:0 8px;font-size:12.5px;" />
        <input id="v38EzSkuPriceIn" type="text" placeholder="$29.99" style="min-height:32px !important;padding:0 7px;font-size:12.5px;" />
        <button type="submit" class="btn-secondary" style="min-height:32px !important;padding:0 10px;">Add</button>
      </form>
      <div id="v38EzSkuPillList" class="v38-sku-pill-list"></div>
    `;
    ezBoosters.insertBefore(sec, ezBoosters.firstChild);

    const toggleBtn = document.getElementById("v38EzAddSkuToggleBtn");
    const form = document.getElementById("v38EzQuickSkuForm");
    const titleIn = document.getElementById("v38EzSkuTitleIn");
    const priceIn = document.getElementById("v38EzSkuPriceIn");
    const listEl = document.getElementById("v38EzSkuPillList");

    toggleBtn.addEventListener("click", () => {
      const open = form.classList.toggle("is-open");
      if (open && titleIn) titleIn.focus();
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = titleIn ? titleIn.value.trim() : "";
      if (!title) return;
      const price = priceIn ? priceIn.value.trim() : "$29.99";
      if (window.xlStudioV3 && typeof window.xlStudioV3.addLocalShopSku === "function") {
        const existing = window.xlStudioV3.getShopProducts ? window.xlStudioV3.getShopProducts() : [];
        const saved = await window.xlStudioV3.addLocalShopSku(title, price, existing.length === 0);
        if (saved && existing.length === 0) {
          window.xlStudioV3.triggerShopBagAction("pin", saved.index, saved.title, saved.price, false);
        }
      }
      if (titleIn) titleIn.value = "";
      if (priceIn) priceIn.value = "";
      form.classList.remove("is-open");
      renderEzHeroSkuPills();
    });

    listEl.addEventListener("click", (e) => {
      const addPromptBtn = e.target.closest("[data-v38-open-sku-form]");
      if (addPromptBtn) {
        form.classList.add("is-open");
        if (titleIn) titleIn.focus();
        return;
      }
      const pill = e.target.closest("[data-v38-hero-sku]");
      if (!pill || !window.xlStudioV3) return;
      const idx = pill.getAttribute("data-v38-hero-sku");
      const title = pill.getAttribute("data-v38-sku-title") || "";
      const price = pill.getAttribute("data-v38-sku-price") || "";
      const isPinned = pill.classList.contains("is-pinned");
      window.xlStudioV3.triggerShopBagAction(isPinned ? "repin" : "pin", idx, title, price, false);
    });

    renderEzHeroSkuPills();
  }

  function renderEzHeroSkuPills() {
    const listEl = document.getElementById("v38EzSkuPillList");
    if (!listEl) return;
    const products = (window.xlStudioV3 && window.xlStudioV3.getShopProducts && window.xlStudioV3.getShopProducts()) || [];
    if (!products.length) {
      listEl.innerHTML = `
        <button type="button" class="v38-sku-pill" data-v38-open-sku-form="1" style="justify-content:center;color:#94a3b8;border-style:dashed;">
          + Add your #1 product to pin &amp; show on stream in 1 tap
        </button>
      `;
      return;
    }
    listEl.innerHTML = products
      .slice(0, 3)
      .map((p, i) => {
        const idx = String(p.index || i + 1);
        const pinned = Boolean(p.isPinned);
        return `
          <button type="button" class="v38-sku-pill${pinned ? " is-pinned" : ""}" data-v38-hero-sku="${escHtml(idx)}" data-v38-sku-title="${escHtml(p.title)}" data-v38-sku-price="${escHtml(p.price || "")}" title="${pinned ? "Tap to Re-Pin for new viewers" : "Tap to Pin & show Product Title on stream"}">
            <span class="v38-sku-pill-left">
              <span class="v38-sku-num">#${escHtml(idx.padStart(2, "0"))}</span>
              <span class="v38-sku-name">${escHtml(p.title)}</span>
            </span>
            <span class="v38-sku-meta">${escHtml(p.price || "$29.99")}${pinned ? " • Pinned" : ""}</span>
          </button>
        `;
      })
      .join("");
  }

  function applyFiveFootChatMode(enabled) {
    fiveFootChatEnabled = Boolean(enabled);
    try {
      localStorage.setItem(FIVE_FOOT_STORAGE_KEY, fiveFootChatEnabled ? "1" : "0");
    } catch (_) {}
    document.body.classList.toggle("v38-five-foot-chat", fiveFootChatEnabled);
    const btn = document.getElementById("v38FiveFootChatBtn");
    if (btn) {
      btn.classList.toggle("active", fiveFootChatEnabled);
      btn.setAttribute("aria-pressed", fiveFootChatEnabled ? "true" : "false");
    }
    renderFiveFootBuyerQuestions();
  }

  function isBuyerQuestionComment(item) {
    if (!item || item.kind === "host") return false;
    if (item.kind === "question") return true;
    if (item.kind && item.kind !== "chat") return false;
    const msg = String(item.comment || "").trim();
    if (!msg) return false;
    return /\?|\b(how much|price|ship|shipping|size|sizing|fit|fits|color|stock|restock|bundle|coupon|discount|leak|wash|warranty|material|weight|height)\b/i.test(msg);
  }

  function renderFiveFootBuyerQuestions() {
    const queueEl = document.getElementById("v38PinnedQuestionQueue");
    if (!queueEl) return;
    if (!fiveFootChatEnabled || !window.xlStudioV2 || typeof window.xlStudioV2.getLiveChatHistory !== "function") {
      queueEl.classList.remove("has-questions");
      queueEl.innerHTML = "";
      return;
    }
    const history = window.xlStudioV2.getLiveChatHistory();
    const pinnedQ = window.xlStudioV2.getPinnedQuestion ? window.xlStudioV2.getPinnedQuestion() : null;
    const pending = history
      .filter((it) => isBuyerQuestionComment(it) && !answeredQuestionSeqs.has(it.seq))
      .slice(-2)
      .reverse();

    if (!pending.length) {
      queueEl.classList.remove("has-questions");
      queueEl.innerHTML = "";
      return;
    }

    queueEl.classList.add("has-questions");
    queueEl.innerHTML = pending
      .map((q) => {
        const handle = `@${String(q.uniqueId || q.nickname || "buyer").replace(/^@+/, "")}`;
        const onStream = Boolean(pinnedQ && pinnedQ.seq === q.seq);
        return `
          <div class="v38-q-card" data-v38-q-seq="${q.seq}">
            <div class="v38-q-card-top">
              <span>Buyer Question • ${escHtml(handle)}</span>
              <div style="display:inline-flex;gap:5px;">
                <button type="button" class="live-chat-act-btn${onStream ? " on-air-q" : ""}" data-v38-q-pin="${q.seq}">${onStream ? "On Stream" : "Pin Q"}</button>
                <button type="button" class="live-chat-act-btn" data-v38-q-done="${q.seq}">Done</button>
              </div>
            </div>
            <div class="v38-q-card-text">${escHtml(q.comment)}</div>
          </div>
        `;
      })
      .join("");
  }

  function setupChatScoreboardAndFiveFootView() {
    const chatCard = document.getElementById("module-live-chat");
    const commentsPane = document.getElementById("commerceCommentsPane");
    const feedWrap = commentsPane ? commentsPane.querySelector(".live-chat-feed-wrap") : null;
    if (!chatCard || !commentsPane) return;

    // 1. 5-Ft View button in Chat & Shop header
    const headerRight = chatCard.querySelector(".card-title > div:last-child");
    if (headerRight && !document.getElementById("v38FiveFootChatBtn")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "v38FiveFootChatBtn";
      btn.className = "seg-mini-btn";
      btn.textContent = "5-Ft View";
      btn.title = "Enlarge live chat and pin unanswered buyer questions at 19px bold for standing hosts";
      btn.addEventListener("click", () => applyFiveFootChatMode(!fiveFootChatEnabled));
      headerRight.insertBefore(btn, headerRight.firstChild);
    }

    // 2. Plain-English EZ Co-Pilot Banner + 1-Row Live Mini-Scoreboard above comments
    if (!document.getElementById("v38LiveMiniScoreboard")) {
      const copilotBanner = document.createElement("div");
      copilotBanner.id = "v38EzCopilotBanner";
      copilotBanner.innerHTML = `
        <span id="v38EzCopilotText" style="flex:1;min-width:0;"></span>
        <div style="display:inline-flex;align-items:center;gap:5px;flex-shrink:0;">
          <button type="button" id="v38EzCopilotActBtn" class="live-chat-act-btn" style="padding:3px 8px;font-size:11.5px;">Do It</button>
          <button type="button" id="v38EzCopilotDismissBtn" class="live-chat-act-btn" style="padding:3px 7px;font-size:11.5px;" title="Dismiss">×</button>
        </div>
      `;

      const sb = document.createElement("div");
      sb.id = "v38LiveMiniScoreboard";
      sb.innerHTML = `
        <span class="v38-sb-stat">Viewers <strong id="v38SbViewers">0</strong></span>
        <span class="v38-sb-stat">Orders <strong id="v38SbOrders">0</strong></span>
        <span class="v38-sb-stat" id="v38SbPinWrap">Last Pin <strong id="v38SbLastPin">--</strong></span>
      `;

      commentsPane.insertBefore(sb, commentsPane.firstChild);
      commentsPane.insertBefore(copilotBanner, sb);

      document.getElementById("v38EzCopilotActBtn")?.addEventListener("click", () => {
        if (window.xlGrowthCopilot && typeof window.xlGrowthCopilot.launchActive === "function") {
          window.xlGrowthCopilot.launchActive();
        }
        copilotBanner.classList.remove("has-cue");
      });
      document.getElementById("v38EzCopilotDismissBtn")?.addEventListener("click", () => {
        if (window.xlGrowthCopilot && typeof window.xlGrowthCopilot.dismissActive === "function") {
          window.xlGrowthCopilot.dismissActive();
        }
        copilotBanner.classList.remove("has-cue");
      });
    }

    // 3. Pinned 5-Foot Unanswered Buyer Question Queue right above #liveChatFeedList
    if (feedWrap && !document.getElementById("v38PinnedQuestionQueue")) {
      const qBox = document.createElement("div");
      qBox.id = "v38PinnedQuestionQueue";
      feedWrap.parentElement.insertBefore(qBox, feedWrap);

      qBox.addEventListener("click", (e) => {
        const pinBtn = e.target.closest("[data-v38-q-pin]");
        if (pinBtn && window.xlStudioV2 && typeof window.xlStudioV2.pinChatBySeq === "function") {
          window.xlStudioV2.pinChatBySeq(Number(pinBtn.getAttribute("data-v38-q-pin")));
          renderFiveFootBuyerQuestions();
          return;
        }
        const doneBtn = e.target.closest("[data-v38-q-done]");
        if (doneBtn) {
          const seq = Number(doneBtn.getAttribute("data-v38-q-done"));
          answeredQuestionSeqs.add(seq);
          const pinnedQ = window.xlStudioV2 && window.xlStudioV2.getPinnedQuestion ? window.xlStudioV2.getPinnedQuestion() : null;
          if (pinnedQ && pinnedQ.seq === seq) {
            document.getElementById("liveChatClearPinBtn")?.click();
          }
          renderFiveFootBuyerQuestions();
        }
      });
    }

    // Wire EZ Plain-English Co-Pilot Translation
    if (window.xlGrowthCopilot && typeof window.xlGrowthCopilot.onChange === "function") {
      window.xlGrowthCopilot.onChange((sug) => {
        const banner = document.getElementById("v38EzCopilotBanner");
        const txtEl = document.getElementById("v38EzCopilotText");
        const actBtn = document.getElementById("v38EzCopilotActBtn");
        if (!banner || !txtEl) return;
        if (!sug) {
          banner.classList.remove("has-cue");
          return;
        }
        const plainMap = {
          low_stock: `Only ${sug.payload && sug.payload.stockCount ? sug.payload.stockCount : "a few"} left in stock — show Stock Proof and point to the Bag.`,
          stale_pin: "New viewers just joined — re-pin your #1 product so the card pops up for them.",
          low_ctor: "Viewers are watching without buying — start a 3m Flash Countdown and state your shipping speed.",
          retention_dip: "Viewers are scrolling past — ask an A or B question in chat right now."
        };
        txtEl.textContent = plainMap[sug.id] || sug.reason || sug.title || "";
        if (actBtn) actBtn.textContent = sug.actionLabel || "Apply";
        banner.classList.add("has-cue");
      });
    }

    applyFiveFootChatMode(fiveFootChatEnabled);
  }

  // --------------------------------------------------------------------------
  // 5. LIVE HEALTH PILL, SCOREBOARD TICK & FLASH COUNTDOWN URGENCY CUES
  // --------------------------------------------------------------------------
  function runTelemetryAndHealthTick() {
    syncStageSafetyButtons();

    // A. Live Broadcast Health Pill (ENG-03)
    const statusPrompt = document.getElementById("statusPrompt");
    const tallyBox = document.getElementById("tallyBox");
    if (statusPrompt && window.xlStudioV3) {
      const keylessOn = typeof window.xlStudioV3.isKeylessActive === "function" && window.xlStudioV3.isKeylessActive();
      if (keylessOn) {
        const vState = typeof window.xlStudioV3.getVcamState === "function" ? window.xlStudioV3.getVcamState() : "waiting";
        if (tallyBox) tallyBox.classList.toggle("recording", vState === "linked");
        statusPrompt.textContent =
          vState === "linked"
            ? "LIVE • VCam Linked to LIVE Manager"
            : "VCam Ready • Select 'XL Studio Virtual Camera' in LIVE Manager";
      } else if (window.__xlV3IsLiveActive) {
        const cur = statusPrompt.textContent || "";
        if (/^LIVE\s*•\s*\d+\s*kbps/i.test(cur) && !/Drop/i.test(cur)) {
          statusPrompt.textContent = `${cur} • 0% Drop`;
        }
      }
    }

    // B. 1-Row Live Mini-Scoreboard
    const tel = (window.xlStudioV3 && window.xlStudioV3.getLatestTelemetry && window.xlStudioV3.getLatestTelemetry()) || {};
    const vEl = document.getElementById("v38SbViewers");
    const oEl = document.getElementById("v38SbOrders");
    const pEl = document.getElementById("v38SbLastPin");
    const pWrap = document.getElementById("v38SbPinWrap");
    if (vEl) vEl.textContent = String(tel.viewers || 0);
    if (oEl) oEl.textContent = String(tel.ordersTotal || 0);
    if (pEl && pWrap) {
      const lastPinMs = Math.max(
        Number(tel.lastPinnedAtMs) || 0,
        (window.xlStudioV3 && window.xlStudioV3.getLastPinAtMs && window.xlStudioV3.getLastPinAtMs()) || 0
      );
      if (lastPinMs > 0) {
        const elapsedSec = Math.max(0, Math.floor((Date.now() - lastPinMs) / 1000));
        const mins = Math.floor(elapsedSec / 60);
        pEl.textContent = mins < 1 ? "Just now" : `${mins}m ago`;
        pWrap.classList.toggle("is-stale", mins >= 4);
      } else {
        pEl.textContent = "--";
        pWrap.classList.remove("is-stale");
      }
    }

    // C. Flash Timer Last-60s & Last-15s Eye-Level Host Urgency Cues
    if (window.xlStudioV2 && typeof window.xlStudioV2.getFlashRemainingSec === "function") {
      const remSec = window.xlStudioV2.getFlashRemainingSec();
      if (remSec < 0 || remSec > 62) {
        lastFlashCueBucket = "";
      } else if (remSec <= 60 && remSec >= 56 && lastFlashCueBucket !== "60" && lastFlashCueBucket !== "15") {
        lastFlashCueBucket = "60";
        showEyeLineCue("60s left on Flash Deal — tell viewers to check out from the Orange Bag now.", 5500);
      } else if (remSec <= 15 && remSec >= 11 && lastFlashCueBucket !== "15") {
        lastFlashCueBucket = "15";
        showEyeLineCue("Final 15s on Flash Deal — count down out loud and point to your Pinned Item.", 5500);
      }
    }

    // D. Keep 5-Ft Buyer Question Queue in sync with new comments
    if (fiveFootChatEnabled) {
      renderFiveFootBuyerQuestions();
    }
  }

  function initV38() {
    injectV38Styles();
    setupStageSafetyControls();
    setupMirrorAndMusicClarity();
    setupOnboardingAndSkuHydration();
    setupEzHeroSkuStrip();
    setupChatScoreboardAndFiveFootView();
    refreshAuctionSkuPickerOptions();

    window.addEventListener("xl-shop-products-updated", () => {
      renderEzHeroSkuPills();
      refreshAuctionSkuPickerOptions();
    });
    window.addEventListener("xl-last-pin-updated", runTelemetryAndHealthTick);
    window.addEventListener("xl-telemetry-updated", runTelemetryAndHealthTick);

    runTelemetryAndHealthTick();
    setInterval(runTelemetryAndHealthTick, 750);

    window.xlStudioV38 = {
      isMirrorPreview: () => mirrorPreviewEnabled,
      setMirrorPreview: applyMirrorPreviewState,
      isZoom2x: getCurrentZoom2xActive,
      toggleZoom2x,
      isFiveFootChat: () => fiveFootChatEnabled,
      setFiveFootChat: applyFiveFootChatMode,
      renderEzHeroSkuPills,
      renderFiveFootBuyerQuestions
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initV38);
  } else {
    initV38();
  }
})();
