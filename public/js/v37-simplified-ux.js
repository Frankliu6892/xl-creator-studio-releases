// ============================================================================
// XL CREATOR STUDIO v3.7 — SIMPLIFIED UX, 1-SCREEN GREEN ROOM, 2-ZONE EZ STUDIO
// & DE-DUPLICATED PRO DESK CONTROLLER
// Pure UX/IA clarity: zero duplicate controls, strict crimson CTA discipline,
// uniform 34px/42px control grid, 1-click overlays, and calm progressive disclosure.
// ============================================================================
(function initXlV37SimplifiedUx() {
  const GREEN_ROOM_KEY = "xl_green_room_completed_v37";

  function injectV37Styles() {
    if (document.getElementById("v37SimplifiedUxStyles")) return;
    const st = document.createElement("style");
    st.id = "v37SimplifiedUxStyles";
    st.textContent = `
      /* 1. STRICT COLOR DISCIPLINE — Reserve Crimson (#d91b42) ONLY for Go LIVE / Record / Enter Studio / ON AIR */
      #liveSyncConnectBtn,
      #liveChatSendBtn {
        background: rgba(248, 250, 252, 0.12) !important;
        border: 1px solid rgba(248, 250, 252, 0.28) !important;
        color: #ffffff !important;
        box-shadow: none !important;
        font-weight: 600 !important;
      }
      #liveSyncConnectBtn:hover,
      #liveChatSendBtn:hover {
        background: rgba(248, 250, 252, 0.2) !important;
        border-color: rgba(248, 250, 252, 0.45) !important;
      }
      #liveChatClearPinBtn {
        background: rgba(248, 250, 252, 0.12) !important;
        border: 1px solid rgba(248, 250, 252, 0.32) !important;
        color: #f8fafc !important;
      }
      #liveChatClearPinBtn:not(.v37-pin-active) {
        display: none !important;
      }
      #popoutLiveChatBtn {
        color: #e2e8f0 !important;
        border: 1px solid rgba(148, 163, 184, 0.28) !important;
        background: transparent !important;
      }

      /* Neutral White/Slate Active Tabs, Scene Buttons, Pads & Sliders */
      .ws-mode-btn.active::after,
      .dock-tab-btn.active::after,
      .commerce-tab-btn.active::after {
        background: #f8fafc !important;
      }
      .dock-tab-btn.active,
      .commerce-tab-btn.active {
        color: #ffffff !important;
        border-bottom-color: #f8fafc !important;
      }
      .ws-mode-btn.active,
      .ui-level-btn.active,
      body[data-ui-level="ez"] .ui-level-btn[data-ui-level-btn="ez"],
      body[data-ui-level="advanced"] .ui-level-btn[data-ui-level-btn="advanced"],
      .live-chat-filter-btn.active,
      #liveStreamTransportDock [data-cam-layout].active,
      .seg-mini-btn.active,
      .v37-chip-btn.active {
        background: rgba(248, 250, 252, 0.15) !important;
        border-color: rgba(248, 250, 252, 0.42) !important;
        color: #ffffff !important;
        box-shadow: none !important;
      }
      input[type="range"] {
        accent-color: #e2e8f0 !important;
      }
      input[type="checkbox"] {
        accent-color: #f8fafc !important;
      }

      /* Primary Broadcast CTAs — Unmistakable Crimson */
      #goLiveStreamBtn,
      #recordBtn,
      #talentRecBtn,
      #ezBarPrimaryBtn,
      #xlGrEnterBtn {
        background: #d91b42 !important;
        border: 1px solid #fe2c55 !important;
        color: #ffffff !important;
        min-height: 40px !important;
        padding: 0 18px !important;
        font-size: 14px !important;
        font-weight: 700 !important;
        border-radius: 8px !important;
      }
      #goLiveStreamBtn:hover,
      #recordBtn:hover,
      #ezBarPrimaryBtn:hover,
      #xlGrEnterBtn:hover {
        background: #e11d48 !important;
      }

      /* 2. KILL BOX-INSIDE-A-BOX BORDER SOUP & LOCK UNIFORM GRID */
      .engineering-column .deck-card:not(.is-floating-module),
      .operator-column .deck-card:not(.is-floating-module),
      .v35-subcard {
        background: transparent !important;
        border: none !important;
        border-bottom: 1px solid rgba(148, 163, 184, 0.14) !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        padding: 14px 12px !important;
      }
      .v35-subcard {
        padding: 10px 0 !important;
      }
      .engineering-column select,
      .operator-column select,
      .engineering-column input[type="text"],
      .operator-column input[type="text"],
      .engineering-column input[type="number"],
      .operator-column input[type="number"],
      .engineering-column .btn-secondary,
      .operator-column .btn-secondary {
        min-height: 34px !important;
        font-size: 13px !important;
        border-radius: 7px !important;
      }
      .card-title {
        font-size: 14px !important;
        font-weight: 700 !important;
        color: #f8fafc !important;
        letter-spacing: 0 !important;
        text-transform: none !important;
        cursor: default;
        display: flex !important;
        flex-wrap: wrap !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 6px 8px !important;
        min-width: 0 !important;
      }
      .card-title > * {
        min-width: 0;
      }

      /* Responsive Sidebar Rows: Zero Button Overlap or Right-Edge Clipping at Any Width */
      #module-live-sync input,
      #module-live-chat input,
      .live-chat-reply-form input {
        min-width: 0 !important;
      }
      #v37SyncToolsRow {
        display: flex !important;
        flex-wrap: wrap !important;
        gap: 6px !important;
        width: 100% !important;
      }
      #v37SyncToolsRow > button {
        flex: 1 1 auto !important;
        min-height: 32px !important;
        padding: 4px 9px !important;
        font-size: 12.5px !important;
        white-space: nowrap !important;
        justify-content: center !important;
      }
      #module-live-chat .card-title > div:last-child {
        display: flex !important;
        flex-wrap: wrap !important;
        align-items: center !important;
        gap: 5px !important;
        max-width: 100% !important;
      }
      #module-live-chat .card-title .seg-mini-btn {
        min-height: 28px !important;
        padding: 3px 9px !important;
        font-size: 12px !important;
        white-space: nowrap !important;
        flex-shrink: 0 !important;
      }

      /* Clean Non-Wrapping "0 / 1 ON AIR" & "0 / 2 ON AIR" Status Pills */
      #activeGameCountLabel,
      #auctionOnAirCountLabel,
      #activeWidgetCountLabel {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        white-space: nowrap !important;
        flex-shrink: 0 !important;
        font-family: var(--font-ui) !important;
        font-size: 12px !important;
        font-weight: 600 !important;
        line-height: 1 !important;
        padding: 4px 9px !important;
        border-radius: 999px !important;
        background: rgba(148, 163, 184, 0.14) !important;
        border: 1px solid rgba(148, 163, 184, 0.24) !important;
        color: #cbd5e1 !important;
      }
      #activeGameCountLabel.v37-on-air-pill,
      #auctionOnAirCountLabel.v37-on-air-pill,
      #activeWidgetCountLabel.v37-on-air-pill {
        background: #d91b42 !important;
        border-color: #fe2c55 !important;
        color: #ffffff !important;
      }
      .midi-pad-top {
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 4px !important;
        flex-wrap: nowrap !important;
        min-width: 0 !important;
      }

      /* 3. LOCK PANEL CHROME BY DEFAULT (Show Only When Unlocked via Menu) */
      body:not(.v37-layout-unlocked) .module-grip-dots,
      body:not(.v37-layout-unlocked) .module-ctrl-bar {
        display: none !important;
      }
      body.v37-layout-unlocked .card-title {
        cursor: grab;
      }

      /* 4. KILL DUPLICATE CONTROLS, LOOSE AUDIO CARD & EYE-LINE ACROSS ALL MODES */
      #eyelineGuide,
      .eyeline-guide,
      #scenePresetBar,
      #webcamSettingsCard .seg-4-grid,
      #module-live-loop,
      #module-studio-profiles,
      #leftDock > #module-audio,
      #rightDock > #module-audio {
        display: none !important;
      }

      /* Never leave cards stuck collapsed from legacy localStorage when layout chrome is locked */
      body:not(.v37-layout-unlocked) .deck-card.collapsed > *:not(.card-title) {
        display: revert !important;
      }

      /* Hide Multi-Cam Layout Buttons When Single Camera Is Selected */
      body.v37-single-cam #liveStreamTransportDock [data-cam-layout],
      body.v37-single-cam #liveStreamTransportDock .adv-divider {
        display: none !important;
      }

      /* Hide Idle 00:00 Timer Clutter Until Recording or Live */
      body.v37-timer-idle #timerDisplay {
        display: none !important;
      }

      /* Quiet Teleprompter Bar When Empty (Single Clean Ghost Pill, Zero Nested Box) */
      #prompterCard.v37-prompter-quiet {
        background: transparent !important;
        border: 1px dashed rgba(148, 163, 184, 0.24) !important;
        border-radius: 8px !important;
        box-shadow: none !important;
        padding: 4px 14px !important;
        min-height: 32px !important;
        max-height: 34px !important;
      }
      #prompterCard.v37-prompter-quiet .progress-track {
        display: none !important;
      }
      #prompterCard.v37-prompter-quiet #scriptList {
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        padding: 0 !important;
        min-height: 0 !important;
      }
      #prompterCard.v37-prompter-quiet #scriptList .script-line {
        font-size: 13px !important;
        font-weight: 600 !important;
        color: #94a3b8 !important;
        background: transparent !important;
        border: none !important;
        padding: 2px 0 !important;
      }

      /* Strict Proportional 9:16 Center Stage Scaling (Never Squashes When Docks Widen) */
      .stage-viewport-wrap {
        min-width: 0 !important;
        min-height: 0 !important;
        overflow: hidden !important;
      }
      .preview-frame {
        flex: 0 0 auto !important;
        aspect-ratio: 9 / 16 !important;
      }

      /* All Off button: disabled look when nothing is on air */
      .v37-all-off-btn:disabled {
        opacity: 0.45 !important;
        cursor: default !important;
      }

      /* Stage-Corner Safe-Zone Preview Guide Pill (Moved Out of Global Header) */
      .preview-frame .guide-segmented-wrap {
        position: absolute;
        top: 8px;
        right: 8px;
        z-index: 28;
        opacity: 0.9;
        pointer-events: auto;
        display: none !important;
        transition: opacity 0.16s ease;
        background: rgba(9, 13, 22, 0.88) !important;
        border: 1px solid rgba(255, 255, 255, 0.2) !important;
        backdrop-filter: blur(8px);
      }
      .preview-frame:hover .guide-segmented-wrap,
      .preview-frame:focus-within .guide-segmented-wrap {
        opacity: 1;
        pointer-events: auto;
      }

      /* 5. TRUE 2-ZONE EZ STUDIO (Opens Left Dock Dynamically When User Drags a Window There!) */
      body[data-ui-level="ez"]:not(.v39-ez-left-populated) .workspace-grid {
        --left-pane-w: 0px !important;
      }
      body[data-ui-level="ez"]:not(.v39-ez-left-populated) #leftDock,
      body[data-ui-level="ez"]:not(.v39-ez-left-populated) #leftPaneResizer,
      body[data-ui-level="ez"] #leftDockTabBar,
      body[data-ui-level="ez"] #v37InteractiveSwitchWrap,
      body[data-ui-level="ez"] #webcamSettingsCard,
      body[data-ui-level="ez"] #module-layers,
      body[data-ui-level="ez"] #module-hook,
      body[data-ui-level="ez"] #openDeckControllerModalBtn,
      body[data-ui-level="ez"] #pinStripBtn,
      body[data-ui-level="ez"] #v37ProProfileSelect,
      body[data-ui-level="ez"] #liveStreamTransportDock,
      body[data-ui-level="ez"] #shortVideoTransportDock,
      body[data-ui-level="ez"] #module-live-widgets,
      body[data-ui-level="ez"] #module-live-games,
      body[data-ui-level="ez"] #module-live-auction,
      body[data-ui-level="ez"] #copilotMasterToggleBtn,
      body[data-ui-level="ez"] #earbudTtsToggleBtn,
      body[data-ui-level="ez"] #popoutLiveChatBtn,
      body[data-ui-level="ez"] #module-live-chat .commerce-hub-tabs,
      body[data-ui-level="ez"] #chatFilterActBtn,
      body[data-ui-level="ez"] #module-live-sync > div:nth-of-type(4),
      body[data-ui-level="ez"] #module-live-sync > label {
        display: none !important;
      }
      body[data-ui-level="advanced"] #ezStageControlBar,
      body[data-ui-level="advanced"] #module-ez-boosters {
        display: none !important;
      }

      /* In EZ LIVE mode, hide Script card in Right Dock so Right Rail is strictly Connection + 4 Boosters + Chat */
      body[data-ui-level="ez"][data-v37-ws="live"] #rightDock #module-script {
        display: none !important;
      }
      body[data-ui-level="ez"] #rightDock #module-ez-boosters {
        border-bottom: 1px solid rgba(148, 163, 184, 0.16) !important;
      }

      /* EZ Bottom Stage Bar */
      #ezStageControlBar {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 8px;
        padding: 8px 12px;
        background: rgba(13, 17, 26, 0.92);
        border: 1px solid rgba(148, 163, 184, 0.2);
        border-radius: 10px;
        width: fit-content;
        max-width: 96%;
        margin: 2px auto 0;
      }
      #ezStageControlBar select {
        width: auto;
        min-width: 126px;
        max-width: 176px;
        height: 36px;
        padding: 0 26px 0 10px;
        font-size: 13px;
        background: #131926;
        border: 1px solid rgba(148, 163, 184, 0.26);
        border-radius: 7px;
        color: #f8fafc;
      }

      /* EZ 2x2 1-Tap Booster Grid */
      .v37-ez-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .v37-ez-tile {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        justify-content: space-between;
        gap: 4px;
        min-height: 58px;
        padding: 10px 11px;
        border-radius: 9px;
        background: #121722;
        border: 1px solid rgba(148, 163, 184, 0.22);
        color: #e2e8f0;
        text-align: left;
        cursor: pointer;
        transition: background 0.14s ease, border-color 0.14s ease;
      }
      .v37-ez-tile:hover {
        background: #182030;
        border-color: rgba(248, 250, 252, 0.35);
      }
      .v37-ez-tile.is-on {
        background: rgba(248, 250, 252, 0.14);
        border-color: #f8fafc;
        color: #ffffff;
      }
      .v37-ez-tile-title {
        font-size: 13px;
        font-weight: 700;
        line-height: 1.2;
      }
      .v37-ez-tile-sub {
        font-size: 12px;
        color: #94a3b8;
        line-height: 1.2;
      }
      .v37-ez-tile.is-on .v37-ez-tile-sub {
        color: #6ee7b7;
        font-weight: 600;
      }

      /* 6. PRO DESK 1-CLICK STREAM PADS & INTERACTIVE SWITCHER */
      .midi-pad-btn {
        position: relative;
        background: #121722 !important;
        border: 1px solid rgba(148, 163, 184, 0.2) !important;
        border-radius: 8px !important;
      }
      .midi-pad-btn:hover {
        border-color: rgba(248, 250, 252, 0.38) !important;
      }
      .midi-pad-btn.live-pad {
        background: rgba(248, 250, 252, 0.13) !important;
        border-color: #f8fafc !important;
        box-shadow: none !important;
      }
      .midi-pad-btn.staged-pad:not(.live-pad) {
        box-shadow: none !important;
        border-color: rgba(148, 163, 184, 0.32) !important;
      }
      .midi-pad-live-pill.on-air,
      .midi-pad-btn.live-pad .midi-pad-live-pill {
        background: #d91b42 !important;
        border-color: #fe2c55 !important;
        color: #ffffff !important;
      }
      .v37-pad-edit-btn {
        background: rgba(15, 23, 42, 0.85);
        border: 1px solid rgba(148, 163, 184, 0.28);
        color: #cbd5e1;
        border-radius: 5px;
        padding: 1px 6px;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .v37-pad-edit-btn:hover {
        color: #ffffff;
        border-color: #f8fafc;
      }
      #stagingInspectorBox:not(.v37-open),
      #module-live-games > .staging-inspector-box:not(.v37-open) {
        display: none !important;
      }

      /* Visual Background Chips in Pro Setup */
      .v37-chip-row {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 5px;
      }
      .v37-chip-btn {
        min-height: 32px;
        padding: 4px 6px;
        border-radius: 7px;
        background: #121722;
        border: 1px solid rgba(148, 163, 184, 0.22);
        color: #cbd5e1;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .v37-chip-btn:hover {
        color: #ffffff;
        border-color: rgba(248, 250, 252, 0.38);
      }

      /* Interactive Sub-Switch (3D Games | Auction) */
      #v37InteractiveSwitchWrap {
        display: none;
        padding: 10px 12px 2px;
      }
      body[data-ui-level="advanced"] #v37InteractiveSwitchWrap.v37-active {
        display: block;
      }
      .v37-seg-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 4px;
        padding: 3px;
        background: #090d16;
        border: 1px solid rgba(148, 163, 184, 0.22);
        border-radius: 8px;
      }
      .v37-seg-2 button {
        min-height: 32px;
        border-radius: 6px;
        border: 1px solid transparent;
        background: transparent;
        color: #94a3b8;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      .v37-seg-2 button.active {
        background: rgba(248, 250, 252, 0.14);
        border-color: rgba(248, 250, 252, 0.36);
        color: #ffffff;
      }

      /* Eye-Line Cold-Open & 4m Loop Banner Above 9:16 Stage */
      #v37StageCoachBanner {
        display: none;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 6px 14px;
        margin: 0 auto 4px;
        border-radius: 999px;
        background: rgba(15, 23, 42, 0.92);
        border: 1px solid rgba(248, 250, 252, 0.32);
        color: #ffffff;
        font-size: 13px;
        font-weight: 600;
        width: fit-content;
        max-width: 94%;
      }

      /* 7. 1-SCREEN GREEN ROOM MODAL */
      #xlGreenRoomModal {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 332;
        background: rgba(6, 9, 15, 0.9);
        backdrop-filter: blur(10px);
        align-items: center;
        justify-content: center;
        padding: 18px;
      }
      #xlGreenRoomModal.v37-gr-open {
        display: flex;
      }
      .v37-gr-card {
        width: min(760px, 96vw);
        background: #0d111a;
        border: 1px solid rgba(148, 163, 184, 0.24);
        border-radius: 14px;
        padding: 24px;
        display: grid;
        grid-template-columns: 240px 1fr;
        gap: 24px;
        align-items: center;
        box-shadow: 0 28px 70px rgba(0, 0, 0, 0.75);
      }
      @media (max-width: 680px) {
        .v37-gr-card {
          grid-template-columns: 1fr;
          padding: 18px;
          gap: 16px;
        }
      }
      .v37-gr-mirror-wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
      }
      .v37-gr-mirror-box {
        position: relative;
        width: 216px;
        height: 384px;
        border-radius: 12px;
        overflow: hidden;
        background: #070a10;
        border: 1px solid rgba(148, 163, 184, 0.28);
      }
      #xlGrMirrorCanvas {
        width: 100%;
        height: 100%;
        display: block;
        object-fit: cover;
      }
      .v37-gr-eyeline {
        position: absolute;
        left: 0;
        right: 0;
        top: 38%;
        border-top: 1px dashed rgba(56, 189, 248, 0.75);
        pointer-events: none;
      }
      .v37-gr-eyeline span {
        position: absolute;
        right: 8px;
        top: -20px;
        padding: 1px 7px;
        border-radius: 5px;
        background: rgba(12, 16, 26, 0.86);
        border: 1px solid rgba(56, 189, 248, 0.45);
        color: #bae6fd;
        font-size: 12px;
        font-weight: 600;
      }
      .v37-gr-prodzone {
        position: absolute;
        left: 10%;
        right: 10%;
        top: 46%;
        height: 24%;
        border: 1px dashed rgba(248, 250, 252, 0.28);
        border-radius: 8px;
        display: flex;
        align-items: flex-end;
        justify-content: center;
        padding-bottom: 6px;
        pointer-events: none;
      }
      .v37-gr-prodzone span {
        padding: 1px 8px;
        border-radius: 5px;
        background: rgba(12, 16, 26, 0.84);
        border: 1px solid rgba(255, 255, 255, 0.2);
        color: #cbd5e1;
        font-size: 12px;
        font-weight: 600;
      }
      .v37-gr-checks {
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 12px;
        color: #cbd5e1;
      }
      .v37-gr-check-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        padding: 4px 8px;
        border-radius: 6px;
        background: #121723;
      }
    `;
    document.head.appendChild(st);
  }

  function syncSelectMirror(srcSel, dstSel) {
    if (!srcSel || !dstSel) return;
    const sigSrc = Array.from(srcSel.options).map((o) => `${o.value}::${o.textContent}`).join("|");
    const sigDst = Array.from(dstSel.options).map((o) => `${o.value}::${o.textContent}`).join("|");
    if (sigSrc !== sigDst) {
      dstSel.innerHTML = "";
      Array.from(srcSel.options).forEach((opt) => {
        const c = document.createElement("option");
        c.value = opt.value;
        c.textContent = opt.textContent;
        dstSel.appendChild(c);
      });
    }
    if (dstSel.value !== srcSel.value) {
      dstSel.value = srcSel.value;
    }
  }

  function bindTwoWaySelect(realId, mirrorEl) {
    const realEl = document.getElementById(realId);
    if (!realEl || !mirrorEl) return;
    syncSelectMirror(realEl, mirrorEl);
    mirrorEl.addEventListener("change", () => {
      if (realEl.value !== mirrorEl.value) {
        realEl.value = mirrorEl.value;
        realEl.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
    realEl.addEventListener("change", () => syncSelectMirror(realEl, mirrorEl));
    const obs = new MutationObserver(() => syncSelectMirror(realEl, mirrorEl));
    obs.observe(realEl, { childList: true, subtree: true, attributes: true });
  }

  // --------------------------------------------------------------------------
  // 1. HEADER CLEANUP, PROFILE PICKER, MENU TOOLS & STAGE GUIDE RELOCATION
  // --------------------------------------------------------------------------
  function setupHeaderAndMenuCleanup() {
    const uiSwitch = document.getElementById("uiLevelSwitch");
    const syncActions = document.querySelector(".sync-actions");
    const previewFrame = document.getElementById("previewFrame");
    const guideWrap = document.querySelector(".guide-segmented-wrap");
    const menuEl = document.getElementById("viewDropdownMenu");

    // Move Preview Guide segmented toggle onto top-right corner of 9:16 stage (hover-revealed)
    if (guideWrap && previewFrame && guideWrap.parentElement !== previewFrame) {
      previewFrame.appendChild(guideWrap);
    }

    // Add "Cam & Mic" button in header to reopen 1-Screen Green Room anytime
    if (syncActions && !document.getElementById("openGreenRoomBtn")) {
      const grBtn = document.createElement("button");
      grBtn.type = "button";
      grBtn.id = "openGreenRoomBtn";
      grBtn.className = "btn-popout";
      grBtn.textContent = "Cam & Mic";
      grBtn.title = "Open Camera & Sound Check";
      grBtn.addEventListener("click", () => openGreenRoom());
      syncActions.insertBefore(grBtn, syncActions.firstChild);
    }

    // Add compact Profile picker in Pro Header (replacing the Right Dock Studio Profiles card)
    const realProfSel = document.getElementById("studioProfileSelect");
    if (syncActions && realProfSel && !document.getElementById("v37ProProfileSelect")) {
      const profSel = document.createElement("select");
      profSel.id = "v37ProProfileSelect";
      profSel.className = "adv-only";
      profSel.title = "Switch Studio Profile";
      profSel.style.cssText = "width:auto;max-width:148px;height:32px;padding:0 24px 0 9px;font-size:12.5px;background:#121722;border:1px solid rgba(148,163,184,0.25);border-radius:7px;color:#e2e8f0;";
      syncActions.insertBefore(profSel, document.getElementById("openDeckControllerModalBtn") || syncActions.lastElementChild);
      bindTwoWaySelect("studioProfileSelect", profSel);
    }

    // Single "TikTok UI" On/Off toggle in the header (works in EZ & Pro). Mode auto-follows LIVE vs Short Video.
    if (syncActions && !document.getElementById("v37TikTokUiToggleBtn")) {
      const uiBtn = document.createElement("button");
      uiBtn.type = "button";
      uiBtn.id = "v37TikTokUiToggleBtn";
      uiBtn.className = "btn-popout";
      uiBtn.title = "Show or hide the TikTok app preview overlay on the 9:16 stage (never sent to your stream)";
      const syncUiBtn = () => {
        const on = Boolean(document.querySelector('.guide-seg-btn.active[data-guide]:not([data-guide="off"])'));
        uiBtn.textContent = on ? "TikTok UI: On" : "TikTok UI: Off";
        uiBtn.classList.toggle("active", on);
      };
      uiBtn.addEventListener("click", () => {
        const on = Boolean(document.querySelector('.guide-seg-btn.active[data-guide]:not([data-guide="off"])'));
        const isLive = !document.getElementById("liveStreamTransportDock")?.classList.contains("ws-hidden");
        const target = on ? "off" : isLive ? "tiktok-live" : "tiktok-fyp";
        document.querySelector(`.guide-seg-btn[data-guide="${target}"]`)?.click();
        syncUiBtn();
      });
      document.querySelectorAll(".guide-seg-btn[data-guide], .ws-mode-btn").forEach((b) =>
        b.addEventListener("click", () => setTimeout(syncUiBtn, 0))
      );
      const camMicBtn = document.getElementById("openGreenRoomBtn");
      syncActions.insertBefore(uiBtn, camMicBtn ? camMicBtn.nextSibling : syncActions.firstChild);
      syncUiBtn();
      setInterval(syncUiBtn, 1000);
    }

    // Move Sim & Bot out of Live Chat bar into Menu, plus add Unlock Panel Layout toggle
    const simBtn = document.getElementById("practiceSimBtn");
    const botBtn = document.getElementById("autoReplyToggleBtn");
    const resetPanelsBtn = document.getElementById("resetLayoutBtn");
    if (menuEl && !document.getElementById("v37UnlockLayoutMenuBtn")) {
      const unlockBtn = document.createElement("button");
      unlockBtn.type = "button";
      unlockBtn.id = "v37UnlockLayoutMenuBtn";
      unlockBtn.className = "btn-popout";
      unlockBtn.textContent = "Unlock Panel Layout";
      unlockBtn.addEventListener("click", () => {
        const unlocked = document.body.classList.toggle("v37-layout-unlocked");
        unlockBtn.textContent = unlocked ? "Lock Panel Layout" : "Unlock Panel Layout";
      });
      if (resetPanelsBtn && resetPanelsBtn.parentElement === menuEl) {
        menuEl.insertBefore(unlockBtn, resetPanelsBtn);
      } else {
        menuEl.appendChild(unlockBtn);
      }

      if (simBtn) {
        simBtn.className = "btn-popout";
        simBtn.style.cssText = "width:100%;justify-content:flex-start;text-align:left;";
        simBtn.textContent = "Simulate Buyer Chat (Demo)";
        menuEl.insertBefore(simBtn, resetPanelsBtn || null);
      }
      if (botBtn) {
        botBtn.className = "btn-popout";
        botBtn.style.cssText = "width:100%;justify-content:flex-start;text-align:left;";
        botBtn.textContent = "Keyword Auto-Reply Bot";
        menuEl.insertBefore(botBtn, resetPanelsBtn || null);
      }
    }

    // Plain-English label cleanups (zero functional changes)
    const syncTitle = document.querySelector("#module-live-sync .card-title > span:first-child");
    if (syncTitle) syncTitle.textContent = "TikTok Connection";
    const chatTitle = document.querySelector("#module-live-chat .module-header-left > span:last-child");
    if (chatTitle) chatTitle.textContent = "Chat & Shop";
    const gamesTitle = document.querySelector("#module-live-games .module-header-left > span:last-child");
    if (gamesTitle) gamesTitle.textContent = "3D Games";
    const auctionTitle = document.querySelector("#module-live-auction .module-header-left > span:last-child");
    if (auctionTitle) auctionTitle.textContent = "LIVE Auction";
    const clearPinBtn = document.getElementById("liveChatClearPinBtn");
    if (clearPinBtn) {
      clearPinBtn.removeAttribute("style");
      clearPinBtn.textContent = "Unpin Q";
    }

    const camLayoutLabels = { cam1: "Main", cam2: "Close-Up", split: "Split", pip: "PiP" };
    document.querySelectorAll("#liveStreamTransportDock [data-cam-layout]").forEach((b) => {
      const k = b.getAttribute("data-cam-layout");
      if (camLayoutLabels[k]) b.textContent = camLayoutLabels[k];
    });
  }

  // --------------------------------------------------------------------------
  // 2. CONSOLIDATE PRO LEFT DOCK INTO 3 CLEAN TABS (Setup | Overlays | Interactive)
  //    & 1-CLICK STREAM / GAME PADS
  // --------------------------------------------------------------------------
  let currentProLeftTab = "camera"; // "camera" | "pads" | "interactive" | "layers"
  let interactiveMode = "games"; // "games" | "auction"
  let openWidgetEditId = null;
  let openGameEditId = null;
  let applyProLeftTabFn = null;

  function setupProLeftDockConsolidation() {
    const tabBar = document.getElementById("leftDockTabBar");
    const camCard = document.getElementById("webcamSettingsCard");
    const audioCard = document.getElementById("module-audio");
    const bgSelect = document.getElementById("bgSelect");
    const bgUploadBtn = document.getElementById("bgUploadBtn");

    if (!tabBar || !camCard) return;

    // Stack Camera Input and Background Chips full-width so "Real | Blur | Studio | Custom" never clips
    const topCamGrid = camCard.querySelector(":scope > .grid-2");
    if (topCamGrid) {
      topCamGrid.style.gridTemplateColumns = "1fr";
      topCamGrid.style.gap = "10px";
    }

    // Rename & restructure Left Dock Tab Bar -> Setup | Overlays | Interactive
    const tabCam = tabBar.querySelector('[data-left-tab="camera"]');
    const tabAudio = tabBar.querySelector('[data-left-tab="audio"]');
    const tabPads = document.getElementById("leftTabPadsBtn");
    const tabLayers = document.getElementById("leftTabLayersBtn");

    if (tabCam) tabCam.textContent = "Setup";
    if (tabAudio) tabAudio.style.display = "none"; // Unified into Setup!
    if (tabPads) tabPads.textContent = "Overlays";

    let tabInteractive = document.getElementById("leftTabInteractiveBtn");
    if (!tabInteractive) {
      tabInteractive = document.createElement("button");
      tabInteractive.type = "button";
      tabInteractive.className = "dock-tab-btn";
      tabInteractive.id = "leftTabInteractiveBtn";
      tabInteractive.textContent = "Interactive";
      tabBar.appendChild(tabInteractive);
    }

    // Replace Background <select> in Pro Setup with 4 clean visual chips (keeping <select> synced underneath)
    if (bgSelect && !document.getElementById("v37BgChipRow")) {
      bgSelect.style.display = "none";
      const chipRow = document.createElement("div");
      chipRow.id = "v37BgChipRow";
      chipRow.className = "v37-chip-row";
      const presets = [
        { val: "none", label: "Real" },
        { val: "blur", label: "Blur" },
        { val: "studio", label: "Studio" },
        { val: "custom", label: "Custom" }
      ];
      chipRow.innerHTML = presets
        .map((p) => `<button type="button" class="v37-chip-btn" data-v37-bg="${p.val}">${p.label}</button>`)
        .join("");
      bgSelect.parentElement.insertBefore(chipRow, bgSelect);

      const syncBgChips = () => {
        const cur = bgSelect.value || "none";
        chipRow.querySelectorAll("[data-v37-bg]").forEach((b) => {
          b.classList.toggle("active", b.getAttribute("data-v37-bg") === cur);
        });
      };
      chipRow.querySelectorAll("[data-v37-bg]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = btn.getAttribute("data-v37-bg");
          if (val === "custom" && bgUploadBtn && bgSelect.value !== "custom") {
            bgUploadBtn.click();
          }
          bgSelect.value = val;
          bgSelect.dispatchEvent(new Event("change", { bubbles: true }));
          syncBgChips();
        });
      });
      bgSelect.addEventListener("change", syncBgChips);
      syncBgChips();
    }

    // Add Microphone & Background Music pickers directly into Setup, plus 1 unified "Camera & Audio Tuning" drawer
    if (!document.getElementById("v37UnifiedAudioQuickRow")) {
      const quickAudio = document.createElement("div");
      quickAudio.id = "v37UnifiedAudioQuickRow";
      quickAudio.style.cssText = "display:flex;flex-direction:column;gap:8px;border-top:1px solid rgba(148,163,184,0.14);padding-top:10px;";
      quickAudio.innerHTML = `
        <div class="control-group">
          <label class="control-label" for="v37ProMicMirror">Microphone</label>
          <select id="v37ProMicMirror"></select>
        </div>
        <div class="control-group" id="v37ProMusicMirrorWrap">
          <label class="control-label" for="v37ProMusicMirror">Background Music (Auto-Ducks)</label>
          <select id="v37ProMusicMirror"></select>
        </div>
      `;
      const tuningDrawer = document.createElement("details");
      tuningDrawer.id = "v37ProTuningDrawer";
      tuningDrawer.className = "adv-drawer";
      tuningDrawer.innerHTML = `
        <summary>Camera &amp; Audio Tuning</summary>
        <div class="adv-drawer-body" id="v37ProTuningBody" style="display:flex;flex-direction:column;gap:10px;padding-top:8px;"></div>
      `;

      camCard.appendChild(quickAudio);
      camCard.appendChild(tuningDrawer);

      bindTwoWaySelect("micSelect", document.getElementById("v37ProMicMirror"));
      bindTwoWaySelect("liveMusicSourceSelect", document.getElementById("v37ProMusicMirror"));

      const tuningBody = document.getElementById("v37ProTuningBody");
      // Move heavy Pro Camera subcards & Sensor drawer inside unified tuning drawer
      const proCamWrap = document.getElementById("v35ProCamWrap");
      const origSensorDrawer = Array.from(camCard.querySelectorAll(":scope > details.adv-drawer")).find((d) => d !== tuningDrawer);
      if (proCamWrap && tuningBody) tuningBody.appendChild(proCamWrap);
      if (origSensorDrawer && tuningBody) {
        origSensorDrawer.open = true;
        tuningBody.appendChild(origSensorDrawer);
      }
      if (audioCard && tuningBody) {
        audioCard.classList.remove("left-tab-hidden");
        audioCard.style.cssText = "padding:8px 0 0 !important;border:none !important;border-top:1px solid rgba(148,163,184,0.14) !important;";
        tuningBody.appendChild(audioCard);
      }
    }

    // Interactive Sub-Switch (3D Games | Auction)
    let interWrap = document.getElementById("v37InteractiveSwitchWrap");
    if (!interWrap) {
      interWrap = document.createElement("div");
      interWrap.id = "v37InteractiveSwitchWrap";
      interWrap.innerHTML = `
        <div class="v37-seg-2" role="tablist" aria-label="Interactive Mode">
          <button type="button" class="active" data-v37-inter="games">3D Games</button>
          <button type="button" data-v37-inter="auction">LIVE Auction</button>
        </div>
      `;
      tabBar.insertAdjacentElement("afterend", interWrap);
    }

    function syncProLeftTabState(activeKey) {
      currentProLeftTab = activeKey || currentProLeftTab || "camera";
      const wsIsLive = !document.getElementById("liveStreamTransportDock")?.classList.contains("ws-hidden");
      if (!wsIsLive && (currentProLeftTab === "pads" || currentProLeftTab === "interactive")) {
        currentProLeftTab = "camera";
      }
      const key = currentProLeftTab;
      const layersMod = document.getElementById("module-layers");
      const hookMod = document.getElementById("module-hook");
      const widgetsMod = document.getElementById("module-live-widgets");
      const gamesMod = document.getElementById("module-live-games");
      const auctionMod = document.getElementById("module-live-auction");

      if (tabLayers) {
        tabLayers.style.display = wsIsLive ? "none" : "";
      }
      if (tabInteractive) {
        tabInteractive.style.display = wsIsLive ? "" : "none";
      }
      const proMusicWrap = document.getElementById("v37ProMusicMirrorWrap");
      if (proMusicWrap) proMusicWrap.style.display = wsIsLive ? "" : "none";

      Array.from(tabBar.querySelectorAll(".dock-tab-btn")).forEach((b) => {
        const isInter = b.id === "leftTabInteractiveBtn";
        const match = isInter ? key === "interactive" : b.getAttribute("data-left-tab") === key;
        b.classList.toggle("active", match);
      });

      interWrap.classList.toggle("v37-active", wsIsLive && key === "interactive");

      if (key === "interactive" && wsIsLive) {
        if (camCard) camCard.classList.add("left-tab-hidden");
        if (widgetsMod) widgetsMod.classList.add("pads-tab-hidden");
        if (layersMod) layersMod.classList.add("left-tab-hidden");
        if (gamesMod) gamesMod.classList.toggle("pads-tab-hidden", interactiveMode !== "games");
        if (auctionMod) auctionMod.classList.toggle("pads-tab-hidden", interactiveMode !== "auction");
      } else if (key === "pads" && wsIsLive) {
        if (camCard) camCard.classList.add("left-tab-hidden");
        if (widgetsMod) widgetsMod.classList.remove("pads-tab-hidden");
        if (layersMod) layersMod.classList.remove("left-tab-hidden");
        if (gamesMod) gamesMod.classList.add("pads-tab-hidden");
        if (auctionMod) auctionMod.classList.add("pads-tab-hidden");
      } else if (key === "layers" && !wsIsLive) {
        if (camCard) camCard.classList.add("left-tab-hidden");
        if (hookMod) hookMod.classList.remove("left-tab-hidden");
      } else {
        if (camCard) camCard.classList.remove("left-tab-hidden");
        if (widgetsMod) widgetsMod.classList.add("pads-tab-hidden");
        if (layersMod) layersMod.classList.add("left-tab-hidden");
        if (gamesMod) gamesMod.classList.add("pads-tab-hidden");
        if (auctionMod) auctionMod.classList.add("pads-tab-hidden");
        if (hookMod) hookMod.classList.add("left-tab-hidden");
      }

      // Keep #leftDockTabBar ALWAYS pinned at the very top of #leftDock, followed by #v37InteractiveSwitchWrap,
      // and keep #module-audio inside #v37ProTuningBody even if legacy profile restoreWorkspaceLayout() runs!
      const leftDockEl = document.getElementById("leftDock");
      const tuningBodyEl = document.getElementById("v37ProTuningBody");
      if (leftDockEl && tabBar.parentElement === leftDockEl && leftDockEl.firstElementChild !== tabBar) {
        leftDockEl.insertBefore(tabBar, leftDockEl.firstElementChild);
      }
      if (tabBar.parentElement && interWrap && tabBar.nextElementSibling !== interWrap) {
        tabBar.insertAdjacentElement("afterend", interWrap);
      }
      if (audioCard && tuningBodyEl && audioCard.parentElement !== tuningBodyEl) {
        tuningBodyEl.appendChild(audioCard);
      }
      if (widgetsMod && layersMod && widgetsMod.parentElement === leftDockEl && layersMod.parentElement === leftDockEl) {
        if (widgetsMod.nextElementSibling !== layersMod) {
          widgetsMod.insertAdjacentElement("afterend", layersMod);
        }
      }
      if (!document.body.classList.contains("v37-layout-unlocked")) {
        [camCard, widgetsMod, layersMod, gamesMod, auctionMod, hookMod].forEach((m) => {
          if (m && m.classList.contains("collapsed")) m.classList.remove("collapsed");
        });
      }
    }
    applyProLeftTabFn = syncProLeftTabState;

    tabBar.querySelectorAll(".dock-tab-btn").forEach((btn) => {
      btn.addEventListener(
        "click",
        (e) => {
          e.stopImmediatePropagation();
          const nextKey = btn.id === "leftTabInteractiveBtn" ? "interactive" : (btn.getAttribute("data-left-tab") || "camera");
          syncProLeftTabState(nextKey);
        },
        true
      );
    });

    interWrap.querySelectorAll("[data-v37-inter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        interactiveMode = btn.getAttribute("data-v37-inter") || "games";
        interWrap.querySelectorAll("[data-v37-inter]").forEach((b) => b.classList.toggle("active", b === btn));
        syncProLeftTabState("interactive");
      });
    });

    document.querySelectorAll(".ws-mode-btn[data-ws-mode]").forEach((b) => {
      b.addEventListener("click", () => setTimeout(() => syncProLeftTabState("camera"), 10));
    });

    // Convert 2x4 Stream Pads to 1-Click Instant ON/OFF + Corner "Edit" Popover Toggle
    const inspectorBox = document.getElementById("stagingInspectorBox");
    document.querySelectorAll("[data-pad-select]").forEach((pad) => {
      const wId = pad.getAttribute("data-pad-select");
      const topRow = pad.querySelector(".midi-pad-top");
      if (topRow && !pad.querySelector("[data-v37-pad-edit]")) {
        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "v37-pad-edit-btn";
        editBtn.setAttribute("data-v37-pad-edit", wId);
        editBtn.textContent = "Edit";
        editBtn.title = "Customize overlay text & settings";
        topRow.insertBefore(editBtn, topRow.lastElementChild);

        editBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (window.xlStudioV2 && typeof window.xlStudioV2.selectStagedPad === "function") {
            window.xlStudioV2.selectStagedPad(wId);
          }
          if (openWidgetEditId === wId && inspectorBox?.classList.contains("v37-open")) {
            inspectorBox.classList.remove("v37-open");
            openWidgetEditId = null;
          } else {
            openWidgetEditId = wId;
            inspectorBox?.classList.add("v37-open");
          }
        });
      }

      // Capture single click on pad body -> Instant Toggle ON/OFF!
      pad.addEventListener(
        "click",
        (e) => {
          if (e.target.closest("[data-v37-pad-edit]") || e.target.closest("[data-toggle-widget]")) return;
          e.stopImmediatePropagation();
          if (window.xlStudioV2) {
            if (typeof window.xlStudioV2.selectStagedPad === "function") window.xlStudioV2.selectStagedPad(wId);
            if (typeof window.xlStudioV2.setWidgetActive === "function") window.xlStudioV2.setWidgetActive(wId);
          }
        },
        true
      );
    });

    // Convert 3D Game Pads (G1-G7) to 1-Click Instant ON/OFF + Corner "Edit" Toggle
    const gameInspector = document.querySelector("#module-live-games > .staging-inspector-box");
    document.querySelectorAll("[data-game-pad]").forEach((pad) => {
      const gid = pad.getAttribute("data-game-pad");
      const topRow = pad.querySelector(".midi-pad-top");
      if (topRow && !pad.querySelector("[data-v37-game-edit]")) {
        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "v37-pad-edit-btn";
        editBtn.setAttribute("data-v37-game-edit", gid);
        editBtn.textContent = "Edit";
        editBtn.title = "Customize game goal & skin";
        topRow.insertBefore(editBtn, topRow.lastElementChild);

        editBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (window.xlLiveGames) window.xlLiveGames.setStagedGameId(gid);
          const gameSel = document.getElementById("v34GameSelect");
          if (gameSel) {
            gameSel.value = gid;
            gameSel.dispatchEvent(new Event("change", { bubbles: true }));
          }
          if (openGameEditId === gid && gameInspector?.classList.contains("v37-open")) {
            gameInspector.classList.remove("v37-open");
            openGameEditId = null;
          } else {
            openGameEditId = gid;
            gameInspector?.classList.add("v37-open");
          }
        });
      }

      pad.addEventListener(
        "click",
        (e) => {
          if (e.target.closest("[data-v37-game-edit]") || e.target.closest("[data-toggle-game-pad]")) return;
          e.stopImmediatePropagation();
          const pill = pad.querySelector("[data-toggle-game-pad]");
          if (pill) pill.click();
        },
        true
      );
    });

    // Hide obsolete Perimeter Frame & BG Opacity controls inside 3D Games (since games are frameless)
    const frameSel = document.getElementById("v34PerimFrameSelect");
    if (frameSel && frameSel.parentElement) {
      frameSel.parentElement.style.display = "none";
    }

    syncProLeftTabState("camera");
  }

  // --------------------------------------------------------------------------
  // 3. 2-ZONE EZ STUDIO STAGE BAR, 2x2 BOOSTERS, COLD-OPEN CUE & ICEBREAKERS
  // --------------------------------------------------------------------------
  function setupEzStudioUpgrade() {
    const monitorCol = document.querySelector(".monitor-column");
    const prompterCard = document.getElementById("prompterCard");
    if (!monitorCol) return;

    // Eye-line coach / 4m loop / 3-2-1 cold-open banner right above 9:16 stage
    if (!document.getElementById("v37StageCoachBanner")) {
      const coachBanner = document.createElement("div");
      coachBanner.id = "v37StageCoachBanner";
      if (prompterCard && prompterCard.parentElement === monitorCol) {
        prompterCard.insertAdjacentElement("afterend", coachBanner);
      } else {
        monitorCol.insertBefore(coachBanner, monitorCol.firstChild);
      }
    }

    // Bottom EZ Stage Control Bar ([Camera] [Mic] [Music] [Go LIVE / Record])
    if (!document.getElementById("ezStageControlBar")) {
      const bar = document.createElement("div");
      bar.id = "ezStageControlBar";
      bar.className = "director-only";
      bar.innerHTML = `
        <select id="ezBarCamSelect" title="Select Camera"></select>
        <select id="ezBarMicSelect" title="Select Microphone"></select>
        <select id="ezBarMusicSelect" title="Background Music (Auto-Lowers When You Speak)"></select>
        <button type="button" id="ezBarReplayBtn" class="btn-secondary" style="display:none;min-height:36px;padding:0 12px;font-size:13px;">Replay</button>
        <a id="ezBarExportLink" class="btn-secondary" href="/takes/latest_take_mastered.mp4?download=1" download="tiktok_studio_mastered.mp4" style="display:none;min-height:36px;padding:0 12px;font-size:13px;align-items:center;text-decoration:none;">Export MP4</a>
        <button type="button" id="ezBarPrimaryBtn">Go LIVE</button>
      `;
      monitorCol.appendChild(bar);

      bindTwoWaySelect("camSelect", document.getElementById("ezBarCamSelect"));
      bindTwoWaySelect("micSelect", document.getElementById("ezBarMicSelect"));
      bindTwoWaySelect("liveMusicSourceSelect", document.getElementById("ezBarMusicSelect"));

      const ezPrimary = document.getElementById("ezBarPrimaryBtn");
      const ezReplay = document.getElementById("ezBarReplayBtn");
      ezReplay.addEventListener("click", () => document.getElementById("replayBtn")?.click());

      ezPrimary.addEventListener("click", () => {
        const isLive = !document.getElementById("liveStreamTransportDock")?.classList.contains("ws-hidden");
        if (isLive) {
          const realGoBtn = document.getElementById("goLiveStreamBtn");
          const starting = realGoBtn && !/end|stop/i.test(realGoBtn.textContent || "");
          if (starting) {
            showStageCoachCue("Hold up Product #1 now — start pitching immediately, never wait for viewers.", 5500);
          }
          realGoBtn?.click();
        } else {
          document.getElementById("recordBtn")?.click();
        }
      });
    }

    // Upgrade #module-ez-boosters into clean 2x2 1-Tap Tile Grid + Collapsible Text Drawer + Switch to Pro link
    // and dock it cleanly in Right Rail below TikTok Connection (#module-live-sync)
    const ezBoosters = document.getElementById("module-ez-boosters");
    const rightDock = document.getElementById("rightDock");
    const liveSyncCard = document.getElementById("module-live-sync");
    if (ezBoosters && rightDock) {
      if (liveSyncCard && liveSyncCard.parentElement === rightDock) {
        liveSyncCard.insertAdjacentElement("afterend", ezBoosters);
      } else if (ezBoosters.parentElement !== rightDock) {
        rightDock.insertBefore(ezBoosters, rightDock.firstChild);
      }
    }
    if (ezBoosters && !document.getElementById("v37EzTileGrid")) {
      const oldRows = Array.from(ezBoosters.querySelectorAll(".ez-booster-row"));
      const cardTitle = ezBoosters.querySelector(".card-title");
      if (cardTitle) {
        cardTitle.innerHTML = `<span>Quick Overlays</span><span style="font-size:12px;color:#94a3b8;font-weight:500;">Tap on / off</span>`;
      }

      const grid = document.createElement("div");
      grid.id = "v37EzTileGrid";
      grid.className = "v37-ez-grid";
      grid.innerHTML = `
        <button type="button" class="v37-ez-tile" data-v37-ez-widget="spotlight">
          <span class="v37-ez-tile-title">Product Title</span>
          <span class="v37-ez-tile-sub" data-v37-ez-state="spotlight">Off</span>
        </button>
        <button type="button" class="v37-ez-tile" data-v37-ez-widget="flash_timer">
          <span class="v37-ez-tile-title">3m Countdown</span>
          <span class="v37-ez-tile-sub" data-v37-ez-state="flash_timer">Off</span>
        </button>
        <button type="button" class="v37-ez-tile" data-v37-ez-widget="group_deal">
          <span class="v37-ez-tile-title">Order Goal</span>
          <span class="v37-ez-tile-sub" data-v37-ez-state="group_deal">Off</span>
        </button>
        <button type="button" class="v37-ez-tile" data-v37-ez-widget="cta_arrow">
          <span class="v37-ez-tile-title">Shop Arrow (5s)</span>
          <span class="v37-ez-tile-sub" data-v37-ez-state="cta_arrow">Tap to point</span>
        </button>
      `;

      const editDetails = document.createElement("details");
      editDetails.className = "adv-drawer";
      editDetails.style.marginTop = "4px";
      editDetails.innerHTML = `<summary style="font-size:12.5px;">Edit Overlay Text &amp; Goal</summary><div class="adv-drawer-body" id="v37EzSavedInputsWrap" style="display:flex;flex-direction:column;gap:6px;padding-top:6px;"></div>`;

      const proLinkBtn = document.createElement("button");
      proLinkBtn.type = "button";
      proLinkBtn.id = "v37SwitchToProFooterBtn";
      proLinkBtn.style.cssText = "margin-top:4px;background:transparent;border:none;padding:4px 0;color:#94a3b8;font-size:12px;text-align:left;cursor:pointer;";
      proLinkBtn.textContent = "Need Multi-Cam, Auctions, or 3D Games? Switch to Pro →";
      proLinkBtn.addEventListener("click", () => {
        if (window.xlStudioV3 && typeof window.xlStudioV3.setUiLevel === "function") {
          window.xlStudioV3.setUiLevel("advanced");
        } else {
          document.querySelector('[data-ui-level-btn="advanced"]')?.click();
        }
      });

      ezBoosters.appendChild(grid);
      ezBoosters.appendChild(editDetails);
      ezBoosters.appendChild(proLinkBtn);

      const savedWrap = editDetails.querySelector("#v37EzSavedInputsWrap");
      oldRows.forEach((r) => savedWrap.appendChild(r));

      grid.querySelectorAll("[data-v37-ez-widget]").forEach((tile) => {
        tile.addEventListener("click", () => {
          const wId = tile.getAttribute("data-v37-ez-widget");
          if (window.xlStudioV2 && typeof window.xlStudioV2.setWidgetActive === "function") {
            window.xlStudioV2.setWidgetActive(wId);
          }
        });
      });
    }
  }

  let coachBannerTimer = null;
  function showStageCoachCue(msg, durationMs) {
    const el = document.getElementById("v37StageCoachBanner");
    if (!el) return;
    el.textContent = msg;
    el.style.display = "inline-flex";
    clearTimeout(coachBannerTimer);
    if (durationMs > 0) {
      coachBannerTimer = setTimeout(() => {
        el.style.display = "none";
      }, durationMs);
    }
  }

  // --------------------------------------------------------------------------
  // 4. 1-SCREEN GREEN ROOM (Check Camera & Sound -> Enter Studio)
  // --------------------------------------------------------------------------
  let grRafId = null;
  let grLightInterval = null;

  function mountGreenRoomModal() {
    if (document.getElementById("xlGreenRoomModal")) return;
    const modal = document.createElement("div");
    modal.id = "xlGreenRoomModal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Check Camera and Sound");
    modal.innerHTML = `
      <div class="v37-gr-card">
        <div class="v37-gr-mirror-wrap">
          <div class="v37-gr-mirror-box">
            <canvas id="xlGrMirrorCanvas" width="270" height="480"></canvas>
            <div class="v37-gr-prodzone"><span>Hold Product Here</span></div>
          </div>
          <div class="v37-gr-checks">
            <div class="v37-gr-check-row">
              <span>Lighting</span>
              <span id="xlGrLightStatus" style="color:#6ee7b7;font-weight:600;">Checking...</span>
            </div>
            <div class="v37-gr-check-row">
              <span>Mic Check</span>
              <span id="xlGrMicAdvice" style="color:#cbd5e1;font-weight:600;">-14 LUFS Auto</span>
            </div>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:14px;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <h2 style="margin:0;font-size:20px;font-weight:700;color:#ffffff;">Check Camera &amp; Sound</h2>
            <button type="button" id="xlGrCloseBtn" class="btn-popout" style="padding:4px 10px;font-size:12.5px;">Skip</button>
          </div>

          <div class="v37-seg-2" role="tablist" aria-label="Session Type">
            <button type="button" id="xlGrModeLive" class="active">TikTok LIVE</button>
            <button type="button" id="xlGrModeVideo">Short Video</button>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div class="control-group" style="gap:5px;">
              <label class="control-label" for="xlGrCamSelect" style="font-size:12.5px;">Camera</label>
              <select id="xlGrCamSelect" style="min-height:36px;font-size:13px;"></select>
            </div>
            <div class="control-group" style="gap:5px;">
              <label class="control-label" for="xlGrMicSelect" style="font-size:12.5px;">Microphone</label>
              <select id="xlGrMicSelect" style="min-height:36px;font-size:13px;"></select>
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;background:#121723;border:1px solid rgba(148,163,184,0.18);">
            <span style="font-size:12.5px;color:#94a3b8;flex-shrink:0;">Voice Level</span>
            <div style="flex:1;height:8px;border-radius:999px;background:#090d16;overflow:hidden;">
              <div id="xlGrVoiceFill" style="width:8%;height:100%;border-radius:999px;background:#34d399;transition:width 0.08s linear;"></div>
            </div>
            <span id="xlGrVoiceLabel" style="font-size:12.5px;font-weight:600;color:#cbd5e1;min-width:48px;text-align:right;">Ready</span>
          </div>

          <div id="xlGrHandleWrap" class="control-group" style="gap:5px;">
            <label class="control-label" for="xlGrHandleInput" style="font-size:12.5px;">TikTok Handle (Optional — Syncs Live Chat &amp; Shop)</label>
            <input id="xlGrHandleInput" type="text" placeholder="@tiktok_handle" style="min-height:36px;font-size:13px;padding:0 10px;" />
          </div>

          <button type="button" id="xlGrEnterBtn" style="width:100%;margin-top:4px;">Enter Studio</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    bindTwoWaySelect("camSelect", document.getElementById("xlGrCamSelect"));
    bindTwoWaySelect("micSelect", document.getElementById("xlGrMicSelect"));

    const realHandle = document.getElementById("liveSyncHandleInput");
    const grHandle = document.getElementById("xlGrHandleInput");
    if (realHandle && grHandle) {
      grHandle.value = realHandle.value || "";
      grHandle.addEventListener("input", () => {
        realHandle.value = grHandle.value;
      });
    }

    const grLiveBtn = document.getElementById("xlGrModeLive");
    const grVideoBtn = document.getElementById("xlGrModeVideo");
    const grHandleWrap = document.getElementById("xlGrHandleWrap");

    const syncGrModeUI = (mode) => {
      const isLive = mode !== "video";
      grLiveBtn.classList.toggle("active", isLive);
      grVideoBtn.classList.toggle("active", !isLive);
      if (grHandleWrap) grHandleWrap.style.display = isLive ? "flex" : "none";
    };

    grLiveBtn.addEventListener("click", () => {
      document.querySelector('.ws-mode-btn[data-ws-mode="live"]')?.click();
      syncGrModeUI("live");
    });
    grVideoBtn.addEventListener("click", () => {
      document.querySelector('.ws-mode-btn[data-ws-mode="video"]')?.click();
      syncGrModeUI("video");
    });

    const finishGreenRoom = (triggerConnect) => {
      try {
        localStorage.setItem(GREEN_ROOM_KEY, "1");
      } catch (_) {}
      closeGreenRoom();
      if (triggerConnect && grHandle && grHandle.value.trim()) {
        const badge = document.getElementById("liveSyncStatusBadge");
        const alreadyLinked = badge && /connected|live/i.test(badge.textContent || "") && !/offline|not/i.test(badge.textContent || "");
        if (!alreadyLinked) {
          document.getElementById("liveSyncConnectBtn")?.click();
        }
      }
    };

    document.getElementById("xlGrEnterBtn").addEventListener("click", () => finishGreenRoom(true));
    document.getElementById("xlGrCloseBtn").addEventListener("click", () => finishGreenRoom(false));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) finishGreenRoom(false);
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modal.classList.contains("v37-gr-open")) {
        finishGreenRoom(false);
      }
    });
  }

  function sampleLightingAndMicAdvice() {
    const lightEl = document.getElementById("xlGrLightStatus");
    const micAdvEl = document.getElementById("xlGrMicAdvice");
    const srcCanvas = document.getElementById("camCanvas");
    const micSel = document.getElementById("micSelect");

    if (lightEl && srcCanvas && srcCanvas.width > 16) {
      try {
        const tiny = document.createElement("canvas");
        tiny.width = 16;
        tiny.height = 16;
        const ctx = tiny.getContext("2d");
        ctx.drawImage(srcCanvas, 0, 0, 16, 16);
        const d = ctx.getImageData(0, 0, 16, 16).data;
        let centerLum = 0;
        let centerN = 0;
        let edgeLum = 0;
        let edgeN = 0;
        for (let y = 0; y < 16; y++) {
          for (let x = 0; x < 16; x++) {
            const idx = (y * 16 + x) * 4;
            const lum = 0.299 * d[idx] + 0.587 * d[idx + 1] + 0.114 * d[idx + 2];
            if (x >= 5 && x <= 10 && y >= 4 && y <= 10) {
              centerLum += lum;
              centerN++;
            } else if (y <= 4) {
              edgeLum += lum;
              edgeN++;
            }
          }
        }
        const cAvg = centerLum / Math.max(1, centerN);
        const eAvg = edgeLum / Math.max(1, edgeN);
        if (cAvg < 42) {
          lightEl.textContent = "Low light — add front light";
          lightEl.style.color = "#fde047";
        } else if (eAvg - cAvg > 65) {
          lightEl.textContent = "Backlit — face your light";
          lightEl.style.color = "#fde047";
        } else {
          lightEl.textContent = "Balanced";
          lightEl.style.color = "#6ee7b7";
        }
      } catch (_) {}
    }

    if (micAdvEl && micSel) {
      const opts = Array.from(micSel.options);
      const curTxt = (micSel.selectedOptions[0]?.textContent || "").toLowerCase();
      const betterOpt = opts.find((o) => /usb|shure|rode|dji|hollyland|wireless|yeti|mv7|elgato|fifine|hyperx/i.test(o.textContent || ""));
      if (betterOpt && betterOpt.value !== micSel.value && /array|webcam|integrated|realtek|default/i.test(curTxt)) {
        micAdvEl.innerHTML = `<button type="button" id="xlGrQuickSwitchMicBtn" style="background:none;border:none;color:#38bdf8;font-size:12px;font-weight:700;cursor:pointer;padding:0;">Switch to USB Mic →</button>`;
        document.getElementById("xlGrQuickSwitchMicBtn")?.addEventListener("click", () => {
          micSel.value = betterOpt.value;
          micSel.dispatchEvent(new Event("change", { bubbles: true }));
        });
      } else {
        micAdvEl.textContent = "-14 LUFS Auto";
        micAdvEl.style.color = "#6ee7b7";
      }
    }
  }

  function openGreenRoom() {
    mountGreenRoomModal();
    const modal = document.getElementById("xlGreenRoomModal");
    if (!modal) return;
    const realHandle = document.getElementById("liveSyncHandleInput");
    const grHandle = document.getElementById("xlGrHandleInput");
    if (realHandle && grHandle) grHandle.value = realHandle.value || "";

    modal.classList.add("v37-gr-open");

    const mirrorCanvas = document.getElementById("xlGrMirrorCanvas");
    const srcCanvas = document.getElementById("camCanvas");
    const mCtx = mirrorCanvas ? mirrorCanvas.getContext("2d") : null;
    const micBar = document.getElementById("micBar");
    const grVoiceFill = document.getElementById("xlGrVoiceFill");
    const grVoiceLabel = document.getElementById("xlGrVoiceLabel");

    cancelAnimationFrame(grRafId);
    const renderMirror = () => {
      if (!modal.classList.contains("v37-gr-open")) return;
      if (mCtx && srcCanvas && srcCanvas.width > 0) {
        mCtx.drawImage(srcCanvas, 0, 0, mirrorCanvas.width, mirrorCanvas.height);
      }
      if (micBar && grVoiceFill) {
        const w = parseFloat(micBar.style.width || "0") || 0;
        const shown = Math.max(6, Math.min(100, w));
        grVoiceFill.style.width = `${shown}%`;
        if (grVoiceLabel) {
          grVoiceLabel.textContent = w > 12 ? "Clear" : "Speak";
          grVoiceLabel.style.color = w > 12 ? "#6ee7b7" : "#cbd5e1";
        }
      }
      grRafId = requestAnimationFrame(renderMirror);
    };
    grRafId = requestAnimationFrame(renderMirror);

    clearInterval(grLightInterval);
    sampleLightingAndMicAdvice();
    grLightInterval = setInterval(sampleLightingAndMicAdvice, 1400);
  }

  function closeGreenRoom() {
    const modal = document.getElementById("xlGreenRoomModal");
    if (modal) modal.classList.remove("v37-gr-open");
    cancelAnimationFrame(grRafId);
    clearInterval(grLightInterval);
  }

  // --------------------------------------------------------------------------
  // 5. CONTINUOUS CONTEXTUAL UI SYNC (Idle Text, Single-Cam, EZ Tiles, Icebreakers)
  // --------------------------------------------------------------------------
  function runContextualUiSync() {
    const isLive = !document.getElementById("liveStreamTransportDock")?.classList.contains("ws-hidden");
    document.body.setAttribute("data-v37-ws", isLive ? "live" : "video");

    // Keep #module-ez-boosters pinned inside #rightDock below #module-live-sync unless user explicitly docked it elsewhere
    const ezBoostersEl = document.getElementById("module-ez-boosters");
    const rightDockEl = document.getElementById("rightDock");
    const liveSyncEl = document.getElementById("module-live-sync");
    if (ezBoostersEl && rightDockEl && !ezBoostersEl.dataset.v39Docked) {
      if (ezBoostersEl.parentElement !== rightDockEl) {
        if (liveSyncEl && liveSyncEl.parentElement === rightDockEl) {
          liveSyncEl.insertAdjacentElement("afterend", ezBoostersEl);
        } else {
          rightDockEl.insertBefore(ezBoostersEl, rightDockEl.firstChild);
        }
      }
      if (!document.body.classList.contains("v37-layout-unlocked") && ezBoostersEl.classList.contains("collapsed")) {
        ezBoostersEl.classList.remove("collapsed");
      }
    }

    if (typeof applyProLeftTabFn === "function" && document.body.getAttribute("data-ui-level") === "advanced") {
      applyProLeftTabFn(currentProLeftTab);
    }

    // Contextual Unpin Q visibility (only show when a buyer question is actually pinned)
    const clearPinBtn = document.getElementById("liveChatClearPinBtn");
    if (clearPinBtn) {
      const hasPinnedQ = Boolean(document.querySelector(".live-chat-item.pinned-q"));
      clearPinBtn.classList.toggle("v37-pin-active", hasPinnedQ);
    }

    // Highlight "ON AIR" count pills cleanly when >= 1 item is live
    ["activeGameCountLabel", "auctionOnAirCountLabel", "activeWidgetCountLabel"].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const m = (el.textContent || "").match(/^(\d+)\s*\/\s*(\d+)/);
      if (m) {
        const activeN = parseInt(m[1], 10) || 0;
        const maxN = parseInt(m[2], 10) || 1;
        const cleanTxt = `${activeN} / ${maxN} On Air`;
        if (el.textContent !== cleanTxt) el.textContent = cleanTxt;
        el.classList.toggle("v37-on-air-pill", activeN > 0);
      }
    });

    // 1. Single-camera contextual hiding of multi-cam layout buttons
    const cam2Sel = document.getElementById("cam2Select");
    const hasCam2 = Boolean(cam2Sel && cam2Sel.value && cam2Sel.value.trim() !== "");
    document.body.classList.toggle("v37-single-cam", !hasCam2);

    // 2. Clean idle status & hide idle 00:00 timer
    const stPrompt = document.getElementById("statusPrompt");
    if (stPrompt) {
      const txt = stPrompt.textContent || "";
      if (/^STANDBY\s*•/i.test(txt)) {
        stPrompt.textContent = "Ready";
      }
    }
    const timerEl = document.getElementById("timerDisplay");
    if (timerEl) {
      const tTxt = (timerEl.textContent || "").trim();
      const isIdleTimer = /^00:00(\.0)?(\s*•\s*FREE)?$/i.test(tTxt);
      document.body.classList.toggle("v37-timer-idle", isIdleTimer);
    }

    // 3. Quiet empty teleprompter prompt box until clicked or populated
    const prompterCard = document.getElementById("prompterCard");
    const scriptList = document.getElementById("scriptList");
    if (prompterCard && scriptList) {
      const rawTxt = (scriptList.textContent || "").trim();
      const isPlaceholder = /click here to paste a script/i.test(rawTxt);
      prompterCard.classList.toggle("v37-prompter-quiet", isPlaceholder);
      if (isPlaceholder) {
        const lineEl = scriptList.querySelector(".script-line");
        if (lineEl && lineEl.textContent !== "+ Add Teleprompter Script") {
          lineEl.textContent = "+ Add Teleprompter Script";
        }
      }
    }

    // 4. Sync EZ Bottom Bar controls & Primary CTA label
    const ezMusicSel = document.getElementById("ezBarMusicSelect");
    if (ezMusicSel) ezMusicSel.style.display = isLive ? "" : "none";

    const ezPrimaryBtn = document.getElementById("ezBarPrimaryBtn");
    const ezReplayBtn = document.getElementById("ezBarReplayBtn");
    const ezExportLink = document.getElementById("ezBarExportLink");
    if (ezPrimaryBtn) {
      if (isLive) {
        const realGo = document.getElementById("goLiveStreamBtn");
        ezPrimaryBtn.textContent = (realGo?.textContent || "Go LIVE").trim();
        if (ezReplayBtn) ezReplayBtn.style.display = "none";
        if (ezExportLink) ezExportLink.style.display = "none";
      } else {
        const realRec = document.getElementById("recordBtn");
        const recTxt = (realRec?.textContent || "Record").replace(/\s*Space$/i, "").trim();
        ezPrimaryBtn.textContent = recTxt || "Record";
        const realExport = document.getElementById("downloadMp4Link");
        const hasTake = Boolean(realExport && realExport.offsetParent !== null);
        if (ezReplayBtn) ezReplayBtn.style.display = !isLive ? "inline-flex" : "none";
        if (ezExportLink) ezExportLink.style.display = !isLive && hasTake ? "inline-flex" : "none";
      }
    }

    // 5. Sync EZ 2x2 Tile Active States
    const activeArr =
      window.xlStudioV2 && typeof window.xlStudioV2.getActiveWidgets === "function"
        ? window.xlStudioV2.getActiveWidgets()
        : [];
    document.querySelectorAll("[data-v37-ez-widget]").forEach((tile) => {
      const wId = tile.getAttribute("data-v37-ez-widget");
      const on = activeArr.includes(wId);
      tile.classList.toggle("is-on", on);
      const sub = tile.querySelector(`[data-v37-ez-state="${wId}"]`);
      if (sub) {
        sub.textContent = on ? "On Air" : wId === "cta_arrow" ? "Tap to point" : "Off";
      }
    });

    // 6. Sync 4m Loop Banner onto Eye-Line Stage Coach Pill when running
    const bottomLoopBtn = document.getElementById("bottomLoopToggleBtn");
    const loopClock = document.getElementById("liveLoopClock");
    const loopPhase = document.getElementById("liveLoopPhaseLabel");
    const loopActive =
      (window.xlStudioV2 && typeof window.xlStudioV2.isFourMinLoopRunning === "function" && window.xlStudioV2.isFourMinLoopRunning()) ||
      Boolean(bottomLoopBtn && /reset|stop/i.test(bottomLoopBtn.textContent || ""));
    if (loopActive && loopPhase && loopClock) {
      const banner = document.getElementById("v37StageCoachBanner");
      if (banner && !coachBannerTimer) {
        const actCue = document.getElementById("liveLoopActionCue");
        banner.textContent = actCue && actCue.textContent
          ? `${loopPhase.textContent} (${loopClock.textContent}) — ${actCue.textContent}`
          : `${loopPhase.textContent} • ${loopClock.textContent}`;
        banner.style.display = "inline-flex";
      }
    } else if (!coachBannerTimer) {
      const banner = document.getElementById("v37StageCoachBanner");
      if (banner) banner.style.display = "none";
    }

    // 7. Empty-Chat Icebreaker Prompts in EZ Mode (Prevent Beginner Freeze at 0 Viewers)
    const chatList = document.getElementById("liveChatFeedList");
    const emptyBox = chatList ? chatList.querySelector(".live-chat-empty") : null;
    if (emptyBox && !emptyBox.dataset.v37Enhanced) {
      emptyBox.dataset.v37Enhanced = "1";
      emptyBox.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:8px;text-align:left;color:#cbd5e1;font-size:12.5px;">
          <div style="font-weight:700;color:#f8fafc;">Quiet chat? Keep pitching with these 3 hooks:</div>
          <div>1. Hold the product next to an everyday item to show true size.</div>
          <div>2. Run a 10-second physical proof test right in the chest zone.</div>
          <div>3. State your US shipping speed and point down to the Orange Bag.</div>
        </div>
      `;
    }
  }

  // --------------------------------------------------------------------------
  // ALL OFF — take every on-stage overlay off air in one click (or press 0)
  // --------------------------------------------------------------------------
  function countOnAirOverlays() {
    let n = 0;
    const v2 = window.xlStudioV2;
    if (v2 && typeof v2.getActiveWidgets === "function") n += v2.getActiveWidgets().length;
    if (window.xlLiveGames && window.xlLiveGames.getActiveGameId()) n += 1;
    const auc = window.xlAuctionSuite && window.xlAuctionSuite.getState ? window.xlAuctionSuite.getState() : null;
    if (auc && auc.hudVisible) n += 1;
    if (document.querySelector(".live-chat-item.pinned-q")) n += 1;
    return n;
  }

  function clearAllOverlays() {
    const v2 = window.xlStudioV2;
    if (v2 && typeof v2.setActiveWidgets === "function") v2.setActiveWidgets([]);
    if (window.xlLiveGames && window.xlLiveGames.getActiveGameId()) window.xlLiveGames.setActiveGame("", false);
    const auc = window.xlAuctionSuite && window.xlAuctionSuite.getState ? window.xlAuctionSuite.getState() : null;
    if (auc && auc.hudVisible && typeof window.xlAuctionSuite.sendAction === "function") {
      window.xlAuctionSuite.sendAction("toggle_hud");
    }
    if (document.querySelector(".live-chat-item.pinned-q")) {
      document.getElementById("liveChatClearPinBtn")?.click();
    }
    if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
  }

  function setupAllOffControls() {
    const makeBtn = (id) => {
      const b = document.createElement("button");
      b.type = "button";
      b.id = id;
      b.className = "btn-secondary v37-all-off-btn";
      b.textContent = "All Off";
      b.title = "Take every overlay, game, auction and pinned question off air (Key: 0)";
      b.addEventListener("click", clearAllOverlays);
      return b;
    };

    const liveDock = document.getElementById("liveStreamTransportDock");
    if (liveDock && !document.getElementById("v37AllOffDockBtn")) {
      const clipBtn = document.getElementById("clipLast30Btn");
      const btn = makeBtn("v37AllOffDockBtn");
      btn.style.flex = "0 0 auto";
      liveDock.insertBefore(btn, clipBtn || liveDock.firstChild);
    }

    const ezTitle = document.querySelector("#module-ez-boosters .card-title");
    if (ezTitle && !document.getElementById("v37AllOffEzBtn")) {
      const btn = makeBtn("v37AllOffEzBtn");
      btn.style.cssText = "min-height:28px;padding:2px 10px;font-size:12px;";
      ezTitle.innerHTML = `<span>Quick Overlays</span>`;
      ezTitle.appendChild(btn);
    }

    window.addEventListener("keydown", (e) => {
      const tag = (e.target && e.target.tagName ? e.target.tagName : "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable)) return;
      if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
      if (e.code === "Digit0" || e.code === "Numpad0") {
        e.preventDefault();
        clearAllOverlays();
      }
    });

    setInterval(() => {
      const n = countOnAirOverlays();
      document.querySelectorAll(".v37-all-off-btn").forEach((b) => {
        b.disabled = n === 0;
        b.textContent = n > 0 ? `All Off (${n})` : "All Off";
      });
    }, 300);

    window.xlClearAllOverlays = clearAllOverlays;
  }

  function setupProportionalStageScaler() {
    const wrap = document.querySelector(".stage-viewport-wrap");
    const frame = document.getElementById("previewFrame");
    const lufs = document.querySelector(".lufs-vertical-meter");
    if (!wrap || !frame) return;

    ["safeZoneLiveSvg", "safeZoneVideoSvg"].forEach((svgId) => {
      const svgEl = document.getElementById(svgId);
      if (svgEl) svgEl.setAttribute("preserveAspectRatio", "xMidYMid meet");
    });

    const recomputeStageBox = () => {
      const availW = wrap.clientWidth;
      const availH = wrap.clientHeight;
      if (availW <= 20 || availH <= 20) return;

      const isEz = document.body.getAttribute("data-ui-level") === "ez";
      // Hide LUFS meter automatically if center column is squeezed very narrow (< 300px) so 9:16 preview gets room
      const showLufs = !isEz && lufs && availW >= 300;
      if (lufs && !isEz) {
        lufs.style.display = showLufs ? "flex" : "none";
      }

      const lufsReserve = showLufs ? (lufs.offsetWidth || 72) + 10 : 0;
      const maxFrameW = Math.max(90, availW - lufsReserve - 4);
      const maxFrameH = Math.max(160, availH - 4);

      const fitH = Math.floor(Math.min(maxFrameH, maxFrameW * (16 / 9)));
      const fitW = Math.round(fitH * (9 / 16));

      frame.style.width = `${fitW}px`;
      frame.style.height = `${fitH}px`;
      frame.style.maxHeight = "none";

      if (showLufs && lufs) {
        lufs.style.height = `${fitH}px`;
      }
    };

    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(() => recomputeStageBox());
      ro.observe(wrap);
    }
    window.addEventListener("resize", recomputeStageBox);
    document.querySelectorAll("[data-ui-level-btn], .ws-mode-btn").forEach((b) => {
      b.addEventListener("click", () => setTimeout(recomputeStageBox, 20));
    });
    setTimeout(recomputeStageBox, 50);
    window.__v37RecomputeStageBox = recomputeStageBox;
  }

  function initV37() {
    injectV37Styles();
    setupHeaderAndMenuCleanup();
    setupProLeftDockConsolidation();
    setupEzStudioUpgrade();
    setupProportionalStageScaler();
    setupAllOffControls();
    mountGreenRoomModal();
    runContextualUiSync();
    setInterval(runContextualUiSync, 300);

    window.xlGreenRoom = {
      open: openGreenRoom,
      close: closeGreenRoom
    };

    // Show 1-Screen Green Room automatically on genuine Day-0 human launch
    const params = new URLSearchParams(window.location.search);
    const skipParam = params.get("skipGreenRoom") === "1" || params.get("role") === "obs-clean";
    let completed = false;
    try {
      completed = localStorage.getItem(GREEN_ROOM_KEY) === "1";
    } catch (_) {}
    if (!completed && !skipParam && !navigator.webdriver) {
      setTimeout(() => openGreenRoom(), 350);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initV37);
  } else {
    initV37();
  }
})();
