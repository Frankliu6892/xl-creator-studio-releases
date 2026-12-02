// ============================================================================
// XL STUDIO v3.9 — PROFESSIONAL LIVE E-COMMERCE WORKSTATION ENGINE
// 1. 3-Zone IA Top Command Toolbar (Context/Layout | Eye-Line Rig+Mic+Tally | Settings)
// 2. Universal 3-Dock Drag-and-Drop Window System (Left | Center | Right + Float)
// 3. DSLR Capture Card (90° L/R, HDMI Range, +85ms Lip-Sync, Cable Recovery)
//    & Phone-First Rigging (HTTPS Wi-Fi Cam 1 / Cam 2 + Phone App Co-Pilot)
// 4. Unified 5-Tab Settings Window (Ctrl+,): Themes/OLED, Distance Font Scale,
//    Rig & Lip-Sync, Pocket Clicker Shortcuts, Recording Vault, Brand Facts & JSON Rig I/O
// ============================================================================
(function initXlV39ProLiveEcommerce() {
  "use strict";

  window.__xlV39UniversalDockActive = true;

  const V39_PREFS_KEY = "xl_v39_workstation_prefs_v1";
  const V39_DOCK_KEY = "xl_v39_universal_docks_v1";

  const DEFAULT_PREFS = {
    theme: "obsidian", // obsidian | oled | slate | light
    accent: "white", // white | cyan | cobalt | emerald | violet
    fontScale: "standard", // compact | standard | standing | xl
    chatScalePct: 115, // 100 .. 180
    monitorSide: "right", // right | left (swaps left & right sidebars)
    lockPanelsOnAir: true,
    endLiveConfirmGuard: true,
    pocketClickerMode: false,
    rigArchetype: "auto", // auto | dslr | phone | copilot
    brandFacts: {
      shipFrom: "US Warehouse",
      slaHours: "24h",
      freeShipNote: "Free US Shipping"
    },
    shopLinksOpenMode: "browser", // browser | linked
    customShopLinks: [],
    hiddenWindows: {}
  };

  const THEMES = {
    obsidian: {
      bg: "#090d16",
      panel: "#0d121d",
      card: "#121826",
      border: "rgba(148, 163, 184, 0.2)",
      text: "#f8fafc",
      muted: "#94a3b8",
      inputBg: "#0b101b"
    },
    oled: {
      bg: "#000000",
      panel: "#05070c",
      card: "#0a0d14",
      border: "rgba(148, 163, 184, 0.22)",
      text: "#ffffff",
      muted: "#a1a1aa",
      inputBg: "#05070c"
    },
    slate: {
      bg: "#131822",
      panel: "#181f2c",
      card: "#1e2738",
      border: "rgba(148, 163, 184, 0.24)",
      text: "#f1f5f9",
      muted: "#cbd5e1",
      inputBg: "#111620"
    },
    light: {
      bg: "#eef2f6",
      panel: "#ffffff",
      card: "#f8fafc",
      border: "rgba(15, 23, 42, 0.16)",
      text: "#0f172a",
      muted: "#475569",
      inputBg: "#ffffff"
    }
  };

  const ACCENTS = {
    white: { hex: "#f8fafc", soft: "rgba(248, 250, 252, 0.16)", textOnSoft: "#ffffff" },
    cyan: { hex: "#22d3ee", soft: "rgba(34, 211, 238, 0.16)", textOnSoft: "#ecfeff" },
    cobalt: { hex: "#3b82f6", soft: "rgba(59, 130, 246, 0.18)", textOnSoft: "#eff6ff" },
    emerald: { hex: "#10b981", soft: "rgba(16, 185, 129, 0.18)", textOnSoft: "#ecfdf5" },
    violet: { hex: "#a78bfa", soft: "rgba(167, 139, 250, 0.18)", textOnSoft: "#f5f3ff" }
  };

  const FONT_SCALES = {
    compact: 0.94,
    standard: 1.0,
    standing: 1.14,
    xl: 1.26
  };

  let prefs = cloneObj(DEFAULT_PREFS);
  try {
    const raw = JSON.parse(localStorage.getItem(V39_PREFS_KEY) || "null");
    if (raw && typeof raw === "object") {
      prefs = Object.assign(cloneObj(DEFAULT_PREFS), raw);
      prefs.brandFacts = Object.assign(cloneObj(DEFAULT_PREFS.brandFacts), raw.brandFacts || {});
      prefs.customShopLinks = Array.isArray(raw.customShopLinks) ? raw.customShopLinks : [];
      prefs.hiddenWindows = Object.assign({}, raw.hiddenWindows || {});
    }
  } catch (_) {}

  function cloneObj(o) {
    return JSON.parse(JSON.stringify(o));
  }

  function savePrefs() {
    try {
      localStorage.setItem(V39_PREFS_KEY, JSON.stringify(prefs));
    } catch (_) {}
  }

  function escHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // --------------------------------------------------------------------------
  // 1. CSS ENGINE: 3-ZONE TOOLBAR, UNIVERSAL DOCKING, THEMES & FONT SCALING
  // --------------------------------------------------------------------------
  function injectV39Styles() {
    if (document.getElementById("v39ProWorkstationStyles")) return;
    const st = document.createElement("style");
    st.id = "v39ProWorkstationStyles";
    st.textContent = `
      :root {
        --v39-bg: #090d16;
        --v39-panel: #0d121d;
        --v39-card: #121826;
        --v39-border: rgba(148, 163, 184, 0.2);
        --v39-text: #f8fafc;
        --v39-muted: #94a3b8;
        --v39-input-bg: #0b101b;
        --v39-accent: #f8fafc;
        --v39-accent-soft: rgba(248, 250, 252, 0.16);
        --v39-font-scale: 1;
        --v39-chat-scale: 1.15;
      }

      /* Apply Surface Theme Variables Safely Without Touching Crimson/Amber/Emerald Broadcast Tally States */
      body,
      .workspace-grid,
      .monitor-column {
        background: var(--v39-bg) !important;
        color: var(--v39-text) !important;
      }
      header.top-bar,
      .engineering-column,
      .operator-column {
        background: var(--v39-panel) !important;
        border-color: var(--v39-border) !important;
        color: var(--v39-text) !important;
      }
      body[data-v39-theme="light"] .card-title,
      body[data-v39-theme="light"] .control-label,
      body[data-v39-theme="light"] .live-chat-body,
      body[data-v39-theme="light"] .v37-ez-tile-title,
      body[data-v39-theme="light"] .v38-q-card-text {
        color: #0f172a !important;
      }
      body[data-v39-theme="light"] select,
      body[data-v39-theme="light"] input[type="text"],
      body[data-v39-theme="light"] input[type="number"],
      body[data-v39-theme="light"] .btn-secondary,
      body[data-v39-theme="light"] .btn-popout,
      body[data-v39-theme="light"] .v38-stage-btn,
      body[data-v39-theme="light"] .v37-ez-tile,
      body[data-v39-theme="light"] .v38-sku-pill,
      body[data-v39-theme="light"] .v38-q-card,
      body[data-v39-theme="light"] #v38LiveMiniScoreboard {
        background: #ffffff !important;
        color: #0f172a !important;
        border-color: rgba(15, 23, 42, 0.22) !important;
      }

      /* Accent Color Mapping (Active Tabs, Focus Rings, Sliders — Never Tally Red!) */
      .ws-mode-btn.active::after,
      .dock-tab-btn.active::after,
      .commerce-tab-btn.active::after {
        background: var(--v39-accent) !important;
      }
      .dock-tab-btn.active,
      .commerce-tab-btn.active {
        border-bottom-color: var(--v39-accent) !important;
      }
      .ws-mode-btn.active,
      .ui-level-btn.active,
      body[data-ui-level="ez"] .ui-level-btn[data-ui-level-btn="ez"],
      body[data-ui-level="advanced"] .ui-level-btn[data-ui-level-btn="advanced"],
      .live-chat-filter-btn.active,
      .seg-mini-btn.active,
      .v37-chip-btn.active,
      .v38-stage-btn.is-active {
        background: var(--v39-accent-soft) !important;
        border-color: var(--v39-accent) !important;
      }
      input[type="range"] {
        accent-color: var(--v39-accent) !important;
      }

      /* Global Viewing-Distance Font Scale + Independent Chat/Teleprompter Scale */
      .engineering-column .card-title,
      .operator-column .card-title,
      .monitor-column .card-title {
        font-size: calc(14px * var(--v39-font-scale)) !important;
      }
      .engineering-column select,
      .operator-column select,
      .engineering-column input[type="text"],
      .operator-column input[type="text"],
      .engineering-column .btn-secondary,
      .operator-column .btn-secondary,
      .v37-ez-tile-title,
      .v38-sku-pill,
      .v38-stage-btn {
        font-size: calc(13px * var(--v39-font-scale)) !important;
      }
      #liveChatFeedList .live-chat-body {
        font-size: calc(13.5px * var(--v39-chat-scale)) !important;
        line-height: 1.38 !important;
      }
      body.v38-five-foot-chat #liveChatFeedList .live-chat-body {
        font-size: calc(16px * var(--v39-chat-scale)) !important;
      }
      .v38-q-card-text {
        font-size: calc(17px * var(--v39-chat-scale)) !important;
      }
      #prompterCard:not(.v37-prompter-quiet) #scriptList .script-line {
        font-size: calc(18px * var(--v39-chat-scale)) !important;
      }

      /* 1. 3-ZONE IA TOP COMMAND TOOLBAR (48px) */
      header.top-bar {
        display: grid !important;
        grid-template-columns: 1fr auto 1fr !important;
        align-items: center !important;
        gap: 12px !important;
        height: 48px !important;
        padding: 0 14px !important;
      }
      header.top-bar > .header-left {
        justify-self: start;
        display: flex !important;
        align-items: center !important;
        gap: 10px !important;
        min-width: 0;
      }
      #v39ToolbarCenterZone {
        justify-self: center;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      header.top-bar > .sync-actions {
        justify-self: end;
        display: flex !important;
        align-items: center !important;
        gap: 7px !important;
      }
      /* Hide legacy scattered header pills replaced by 3-zone IA bar */
      #wizardStepperBar,
      #openGreenRoomBtn,
      #v37ProProfileSelect,
      #openDeckControllerModalBtn,
      #pinStripBtn,
      .view-dropdown-wrap {
        display: none !important;
      }

      /* Center Rig + Inline Mic Meter Pill */
      #v39CenterRigPill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        height: 32px;
        padding: 0 11px;
        border-radius: 7px;
        background: rgba(148, 163, 184, 0.1);
        border: 1px solid var(--v39-border);
        color: var(--v39-text);
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        white-space: nowrap;
      }
      #v39CenterRigPill:hover {
        border-color: var(--v39-accent);
      }
      .v39-mini-mic-bars {
        display: inline-flex;
        align-items: flex-end;
        gap: 2px;
        height: 13px;
        padding-left: 4px;
        border-left: 1px solid rgba(148, 163, 184, 0.25);
      }
      .v39-mini-mic-bars i {
        display: block;
        width: 3px;
        height: 4px;
        border-radius: 1.5px;
        background: rgba(148, 163, 184, 0.35);
        transition: height 0.08s linear, background 0.08s linear;
      }
      .v39-mini-mic-bars.is-muted i {
        background: #fb7185 !important;
        height: 3px !important;
      }

      /* Layout Dropdown Popover */
      .v39-layout-menu-wrap {
        position: relative;
      }
      #v39LayoutDropdown {
        display: none;
        position: absolute;
        top: calc(100% + 6px);
        left: 0;
        z-index: 420;
        min-width: 248px;
        padding: 8px;
        border-radius: 10px;
        background: #0e1421;
        border: 1px solid rgba(148, 163, 184, 0.28);
        box-shadow: 0 20px 48px rgba(0, 0, 0, 0.72);
        flex-direction: column;
        gap: 3px;
      }
      #v39LayoutDropdown.is-open {
        display: flex;
      }
      .v39-menu-sec {
        font-size: 11px;
        font-weight: 700;
        color: #94a3b8;
        padding: 4px 8px 2px;
      }
      .v39-menu-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        width: 100%;
        min-height: 31px;
        padding: 4px 9px;
        border-radius: 6px;
        border: none;
        background: transparent;
        color: #e2e8f0;
        font-size: 12.5px;
        font-weight: 600;
        text-align: left;
        cursor: pointer;
      }
      .v39-menu-item:hover {
        background: rgba(248, 250, 252, 0.1);
        color: #ffffff;
      }
      .v39-menu-div {
        height: 1px;
        background: rgba(148, 163, 184, 0.16);
        margin: 4px 0;
      }

      /* 2. UNIVERSAL 3-DOCK DRAG-AND-DROP WINDOW SYSTEM */
      /* Monitor Side Swap (Left <-> Right Sidebars) */
      body.v39-monitor-left #leftDock { order: 5; }
      body.v39-monitor-left #leftPaneResizer { order: 4; }
      body.v39-monitor-left .monitor-column { order: 3; }
      body.v39-monitor-left #rightPaneResizer { order: 2; }
      body.v39-monitor-left #rightDock { order: 1; }

      /* Clean Draggable Window Headers Across All Modes */
      #module-stage-monitor > .card-title,
      #prompterCard > .v39-prompter-header,
      #rightDock .deck-card > .card-title,
      #leftDock .deck-card > .card-title,
      .monitor-column .deck-card > .card-title {
        cursor: grab !important;
        user-select: none;
      }
      body.v39-dragging-window * {
        cursor: grabbing !important;
        user-select: none !important;
      }

      /* Stage Monitor Window Card */
      #module-stage-monitor {
        display: flex;
        flex-direction: column;
        flex: 1 1 0;
        min-height: 0;
        width: 100%;
        background: transparent !important;
        border: none !important;
        padding: 0 !important;
        gap: 6px;
      }
      #module-stage-monitor > .card-title {
        padding: 4px 10px !important;
        min-height: 28px;
        border-radius: 7px;
        background: rgba(148, 163, 184, 0.07);
        border: 1px solid rgba(148, 163, 184, 0.14);
        flex-shrink: 0;
      }

      /* When Stage Monitor Is Stowed Into Left or Right Sidebar! */
      #leftDock #module-stage-monitor,
      #rightDock #module-stage-monitor {
        flex: 0 0 auto !important;
        padding: 10px 12px 12px !important;
        border-bottom: 1px solid var(--v39-border) !important;
      }
      #leftDock #module-stage-monitor .stage-viewport-wrap,
      #rightDock #module-stage-monitor .stage-viewport-wrap {
        flex: 0 0 auto !important;
        height: 288px !important;
        max-height: 288px !important;
        width: 100% !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
      }
      #leftDock #module-stage-monitor .lufs-vertical-meter,
      #rightDock #module-stage-monitor .lufs-vertical-meter {
        display: none !important;
      }
      #leftDock #module-stage-monitor #ezStageControlBar,
      #rightDock #module-stage-monitor #ezStageControlBar,
      #leftDock #module-stage-monitor #liveStreamTransportDock,
      #rightDock #module-stage-monitor #liveStreamTransportDock {
        width: 100% !important;
        max-width: 100% !important;
        padding: 6px 8px !important;
        gap: 5px !important;
      }

      /* De-Clutter EZ Stage Bar & Move Legacy Setup + TikTok Sync Card Into Settings */
      #ezBarCamSelect,
      #ezBarMicSelect,
      #ezBarMusicSelect,
      #module-ez-setup,
      #module-live-sync {
        display: none !important;
      }

      /* Clean Teleprompter Drag Header (Hidden When Empty Quiet Pill, Full-Width Spaced When Populated) */
      #prompterCard .v39-prompter-header {
        width: 100% !important;
        display: flex !important;
        align-items: center !important;
        justify-content: space-between !important;
        gap: 12px !important;
        padding-bottom: 4px !important;
      }
      #prompterCard.v37-prompter-quiet .v39-prompter-header {
        display: none !important;
      }
      #prompterCard.v37-prompter-quiet {
        cursor: grab !important;
      }

      /* Prevent Accidental Text Highlighting & Native HTML5 Text Drag on Window Headers */
      .deck-card .card-title,
      .v39-prompter-header,
      body.v39-dragging-window,
      body.v39-dragging-window * {
        user-select: none !important;
        -webkit-user-select: none !important;
      }
      .mod-ctrl-btn[data-mod-action="float"] {
        display: none !important;
      }

      /* When Chat & Shop (or Other Module) Is Docked in Center Eye-Line Column! */
      .monitor-column {
        min-height: 100% !important;
        height: 100% !important;
        overflow-y: auto !important;
        align-items: stretch !important;
      }
      .monitor-column > #prompterCard {
        width: 100%;
        max-width: 880px;
        margin: 0 auto;
        flex-shrink: 0;
      }
      .monitor-column > #module-live-chat {
        display: flex !important;
        flex-direction: column !important;
        flex: 1 1 0 !important;
        min-height: 360px !important;
        max-height: none !important;
        width: 100% !important;
        max-width: 900px !important;
        margin: 0 auto !important;
        background: var(--v39-panel) !important;
        border: 1px solid var(--v39-border) !important;
        border-radius: 12px !important;
        padding: 14px 16px !important;
      }
      .monitor-column > #module-live-chat #liveChatFeedList .live-chat-body {
        font-size: calc(18px * var(--v39-chat-scale)) !important;
        line-height: 1.4 !important;
      }
      .monitor-column > #module-live-chat .v38-q-card-text {
        font-size: calc(21px * var(--v39-chat-scale)) !important;
      }
      .monitor-column > .deck-card:not(#module-stage-monitor):not(#module-live-chat) {
        width: 100% !important;
        max-width: 900px !important;
        margin: 0 auto !important;
        background: var(--v39-panel) !important;
        border: 1px solid var(--v39-border) !important;
        border-radius: 12px !important;
        padding: 14px 16px !important;
      }

      /* Visual Drop Zones & Insertion Line During Universal Window Drag */
      body.v39-dragging-window #leftDock,
      body.v39-dragging-window .monitor-column,
      body.v39-dragging-window #rightDock {
        outline: 1.5px dashed rgba(148, 163, 184, 0.35);
        outline-offset: -4px;
      }
      .v39-dock-hovered {
        outline: 2px solid var(--v39-accent) !important;
        background: rgba(56, 189, 248, 0.04) !important;
      }
      #v39DropSlotIndicator {
        height: 4px;
        border-radius: 999px;
        background: #38bdf8;
        margin: 4px 6px;
        pointer-events: none;
        box-shadow: 0 0 12px rgba(56, 189, 248, 0.8);
      }
      #v39DragGhost {
        position: fixed;
        z-index: 9999;
        pointer-events: none;
        padding: 7px 14px;
        border-radius: 8px;
        background: rgba(15, 23, 42, 0.95);
        border: 1px solid #38bdf8;
        color: #ffffff;
        font-size: 13px;
        font-weight: 700;
        box-shadow: 0 14px 34px rgba(0, 0, 0, 0.65);
      }
      /* Left Edge Wake-Up Drop Zone When Left Dock Is Collapsed in EZ Mode */
      #v39LeftEdgeDropZone {
        display: none;
        position: fixed;
        top: 48px;
        left: 0;
        bottom: 0;
        width: 72px;
        z-index: 410;
        background: rgba(56, 189, 248, 0.12);
        border-right: 2px dashed #38bdf8;
        align-items: center;
        justify-content: center;
        writing-mode: vertical-rl;
        text-orientation: mixed;
        color: #bae6fd;
        font-size: 12.5px;
        font-weight: 700;
        letter-spacing: 0.04em;
      }
      body.v39-dragging-window[data-ui-level="ez"]:not(.v39-ez-left-populated) #v39LeftEdgeDropZone {
        display: flex;
      }

      /* 3. RIG-FIRST GREEN ROOM CARDS */
      .v39-rig-cards {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }
      .v39-rig-card {
        padding: 9px 10px;
        border-radius: 9px;
        background: #121723;
        border: 1px solid rgba(148, 163, 184, 0.24);
        color: #cbd5e1;
        text-align: left;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .v39-rig-card:hover {
        border-color: rgba(248, 250, 252, 0.45);
        color: #ffffff;
      }
      .v39-rig-card.active {
        background: rgba(248, 250, 252, 0.13);
        border-color: #f8fafc;
        color: #ffffff;
      }
      .v39-rig-card strong {
        font-size: 12.5px;
        font-weight: 700;
      }
      .v39-rig-card span {
        font-size: 11px;
        color: #94a3b8;
        line-height: 1.25;
      }

      /* 4. UNIFIED 5-TAB SETTINGS WINDOW (Ctrl+,) */
      #v39SettingsModal {
        display: none;
        position: fixed;
        inset: 0;
        z-index: 450;
        background: rgba(4, 7, 14, 0.86);
        backdrop-filter: blur(8px);
        align-items: center;
        justify-content: center;
        padding: 18px;
      }
      #v39SettingsModal.is-open {
        display: flex;
      }
      .v39-settings-shell {
        width: min(860px, 96vw);
        height: min(620px, 90vh);
        background: #0d121d;
        border: 1px solid rgba(148, 163, 184, 0.26);
        border-radius: 14px;
        display: grid;
        grid-template-columns: 210px 1fr;
        overflow: hidden;
        box-shadow: 0 28px 80px rgba(0, 0, 0, 0.78);
        color: #f8fafc;
      }
      @media (max-width: 700px) {
        .v39-settings-shell {
          grid-template-columns: 1fr;
          grid-template-rows: auto 1fr;
        }
      }
      .v39-settings-nav {
        background: #090d16;
        border-right: 1px solid rgba(148, 163, 184, 0.16);
        padding: 16px 10px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .v39-settings-nav-btn {
        width: 100%;
        min-height: 36px;
        padding: 7px 11px;
        border-radius: 8px;
        border: 1px solid transparent;
        background: transparent;
        color: #94a3b8;
        font-size: 13px;
        font-weight: 600;
        text-align: left;
        cursor: pointer;
      }
      .v39-settings-nav-btn:hover {
        color: #f8fafc;
        background: rgba(248, 250, 252, 0.06);
      }
      .v39-settings-nav-btn.active {
        color: #ffffff;
        background: rgba(248, 250, 252, 0.13);
        border-color: rgba(248, 250, 252, 0.3);
      }
      .v39-settings-body {
        padding: 20px 24px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .v39-set-pane {
        display: none;
        flex-direction: column;
        gap: 16px;
      }
      .v39-set-pane.active {
        display: flex;
      }
      .v39-set-group {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding-bottom: 14px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.14);
      }
      .v39-set-group-title {
        font-size: 13.5px;
        font-weight: 700;
        color: #f8fafc;
      }
      .v39-set-desc {
        font-size: 12px;
        color: #94a3b8;
        line-height: 1.35;
      }
      .v39-swatch-row {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(115px, 1fr));
        gap: 8px;
      }
      .v39-choice-btn {
        min-height: 36px;
        padding: 6px 10px;
        border-radius: 8px;
        background: #131926;
        border: 1px solid rgba(148, 163, 184, 0.25);
        color: #e2e8f0;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
      }
      .v39-choice-btn.active {
        background: rgba(248, 250, 252, 0.15);
        border-color: #f8fafc;
        color: #ffffff;
      }
      .v39-swatch-dot {
        width: 12px;
        height: 12px;
        border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.4);
        flex-shrink: 0;
      }
      .v39-hk-table {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 6px 12px;
        font-size: 12.5px;
        align-items: center;
      }
      .v39-kbd {
        font-family: var(--font-mono);
        font-size: 11.5px;
        font-weight: 700;
        padding: 3px 8px;
        border-radius: 5px;
        background: #141b29;
        border: 1px solid rgba(148, 163, 184, 0.3);
        color: #e2e8f0;
      }
      .v39-portal-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      @media (max-width: 640px) {
        .v39-portal-grid {
          grid-template-columns: 1fr;
        }
      }
      .v39-portal-btn {
        min-height: 40px;
        padding: 7px 12px;
        border-radius: 8px;
        background: #131926;
        border: 1px solid rgba(148, 163, 184, 0.24);
        color: #f1f5f9;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        text-align: left;
      }
      .v39-portal-btn:hover {
        background: rgba(248, 250, 252, 0.1);
        border-color: rgba(248, 250, 252, 0.45);
        color: #ffffff;
      }
      .v39-portal-sub {
        font-family: var(--font-mono);
        font-size: 10.5px;
        color: #94a3b8;
        flex-shrink: 0;
      }
      .v39-saved-link-row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto auto auto;
        align-items: center;
        gap: 6px;
        padding: 7px 10px;
        border-radius: 8px;
        background: #111723;
        border: 1px solid rgba(148, 163, 184, 0.2);
      }
    `;
    document.head.appendChild(st);
  }

  function applyAppearancePrefs() {
    const t = THEMES[prefs.theme] || THEMES.obsidian;
    const a = ACCENTS[prefs.accent] || ACCENTS.white;
    const fScale = FONT_SCALES[prefs.fontScale] || 1.0;
    const cScale = Math.max(1.0, Math.min(1.8, (Number(prefs.chatScalePct) || 115) / 100));

    const root = document.documentElement;
    root.style.setProperty("--v39-bg", t.bg);
    root.style.setProperty("--v39-panel", t.panel);
    root.style.setProperty("--v39-card", t.card);
    root.style.setProperty("--v39-border", t.border);
    root.style.setProperty("--v39-text", t.text);
    root.style.setProperty("--v39-muted", t.muted);
    root.style.setProperty("--v39-input-bg", t.inputBg);
    root.style.setProperty("--v39-accent", a.hex);
    root.style.setProperty("--v39-accent-soft", a.soft);
    root.style.setProperty("--v39-font-scale", String(fScale));
    root.style.setProperty("--v39-chat-scale", String(cScale));

    document.body.setAttribute("data-v39-theme", prefs.theme);
    document.body.classList.toggle("v39-monitor-left", prefs.monitorSide === "left");

    // Sync Settings UI active states if open
    document.querySelectorAll("[data-v39-theme-btn]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-v39-theme-btn") === prefs.theme);
    });
    document.querySelectorAll("[data-v39-accent-btn]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-v39-accent-btn") === prefs.accent);
    });
    document.querySelectorAll("[data-v39-fscale-btn]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-v39-fscale-btn") === prefs.fontScale);
    });
    document.querySelectorAll("[data-v39-mside-btn]").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-v39-mside-btn") === prefs.monitorSide);
    });
    const chatRange = document.getElementById("v39ChatScaleRange");
    const chatVal = document.getElementById("v39ChatScaleVal");
    if (chatRange && document.activeElement !== chatRange) chatRange.value = String(prefs.chatScalePct);
    if (chatVal) chatVal.textContent = `${prefs.chatScalePct}%`;

    if (typeof window.__v37RecomputeStageBox === "function") {
      setTimeout(window.__v37RecomputeStageBox, 20);
    }
  }

  // --------------------------------------------------------------------------
  // 2. WRAP STAGE MONITOR WINDOW & BUILD UNIVERSAL 3-DOCK DRAG-AND-DROP ENGINE
  // --------------------------------------------------------------------------
  const DOCKABLE_WINDOWS = [
    { id: "module-stage-monitor", label: "Camera Monitor" },
    { id: "prompterCard", label: "Teleprompter" },
    { id: "module-live-chat", label: "Chat & Shop" },
    { id: "module-ez-boosters", label: "Quick Overlays" },
    { id: "module-script", label: "Script Editor" },
    { id: "module-takes", label: "Recorded Takes" }
  ];

  function ensureStageMonitorWrapped() {
    const monitorCol = document.querySelector(".monitor-column");
    const viewportWrap = document.querySelector(".stage-viewport-wrap");
    if (!monitorCol || !viewportWrap) return null;
    monitorCol.id = monitorCol.id || "centerDock";
    monitorCol.setAttribute("data-dock", "center");

    let stageMod = document.getElementById("module-stage-monitor");
    if (!stageMod) {
      stageMod = document.createElement("div");
      stageMod.id = "module-stage-monitor";
      stageMod.className = "deck-card";
      stageMod.setAttribute("data-module-id", "module-stage-monitor");
      stageMod.innerHTML = `
        <div class="card-title" title="Drag header to move Camera Monitor into Left, Center, or Right Dock">
          <span style="display:inline-flex;align-items:center;gap:6px;">
            <span style="opacity:0.55;font-size:12px;">⋮⋮</span>
            <span>Camera Monitor</span>
          </span>
          <span id="v39StageMonitorSubLabel" class="mono-readout" style="font-size:11.5px;color:var(--v39-muted);">9:16 • 0°</span>
        </div>
      `;
      viewportWrap.parentElement.insertBefore(stageMod, viewportWrap);

      const coachBanner = document.getElementById("v37StageCoachBanner");
      if (coachBanner) stageMod.appendChild(coachBanner);
      stageMod.appendChild(viewportWrap);

      ["liveStreamTransportDock", "shortVideoTransportDock", "ezStageControlBar"].forEach((barId) => {
        const bar = document.getElementById(barId);
        if (bar) stageMod.appendChild(bar);
      });
    }

    const prompter = document.getElementById("prompterCard");
    if (prompter && !prompter.getAttribute("data-module-id")) {
      prompter.setAttribute("data-module-id", "prompterCard");
      if (!prompter.querySelector(".v39-prompter-header")) {
        const hdr = document.createElement("div");
        hdr.className = "v39-prompter-header";
        hdr.style.cssText = "display:flex;align-items:center;justify-content:space-between;font-size:11.5px;font-weight:700;color:var(--v39-muted);padding-bottom:3px;";
        hdr.title = "Drag to move Teleprompter between Center, Left, or Right Dock";
        hdr.innerHTML = `<span>⋮⋮ Teleprompter</span><button type="button" id="v39PrompterQuickEditBtn" style="background:none;border:none;color:var(--v39-muted);font-size:11.5px;font-weight:600;cursor:pointer;padding:0;">Edit Script</button>`;
        prompter.insertBefore(hdr, prompter.firstChild);
        hdr.querySelector("#v39PrompterQuickEditBtn")?.addEventListener("click", (e) => {
          e.stopPropagation();
          document.getElementById("headerEditScriptBtn")?.click();
        });
      }
    }

    if (!document.getElementById("v39LeftEdgeDropZone")) {
      const edge = document.createElement("div");
      edge.id = "v39LeftEdgeDropZone";
      edge.textContent = "Drop to Dock Left";
      document.body.appendChild(edge);
    }

    return stageMod;
  }

  function getDockElement(name) {
    if (name === "left") return document.getElementById("leftDock");
    if (name === "center") return document.querySelector(".monitor-column");
    return document.getElementById("rightDock");
  }

  function getDockNameOfElement(dockEl, fallbackMod = null) {
    if (!dockEl) return "right";
    if (dockEl.id === "leftDock") return "left";
    if (dockEl.classList && dockEl.classList.contains("monitor-column")) return "center";
    if (dockEl.id === "floatingModulesLayer" && fallbackMod) {
      return fallbackMod.dataset.v39Docked || fallbackMod.dataset.homeDock || "right";
    }
    return "right";
  }

  function clearFloatingStylesFromModule(mod) {
    if (!mod) return;
    mod.classList.remove("is-floating-module");
    mod.style.left = "";
    mod.style.top = "";
    mod.style.width = "";
    mod.style.position = "";
    mod.style.zIndex = "";
  }

  function healStrandedFloatingModules(savedV39Map = null) {
    // 1. Scrub stale floating flags from legacy v33 layout storage so restarts never re-float windows
    try {
      const LEGACY_KEY = "xl_tiktok_live_studio_layout_v33";
      const legacyRaw = JSON.parse(localStorage.getItem(LEGACY_KEY) || "null");
      if (legacyRaw && legacyRaw.modules && typeof legacyRaw.modules === "object") {
        let dirty = false;
        Object.values(legacyRaw.modules).forEach((cfg) => {
          if (cfg && cfg.floating) {
            cfg.floating = false;
            dirty = true;
          }
        });
        if (dirty) localStorage.setItem(LEGACY_KEY, JSON.stringify(legacyRaw));
      }
    } catch (_) {}

    // 2. Recover any DOM module stranded in #floatingModulesLayer or carrying .is-floating-module
    const centerEl = getDockElement("center");
    const stageMod = document.getElementById("module-stage-monitor");
    const stageMovedOutOfCenter = Boolean(stageMod && centerEl && stageMod.parentElement !== centerEl);

    const stranded = Array.from(
      document.querySelectorAll(".is-floating-module, #floatingModulesLayer > [data-module-id]")
    );
    stranded.forEach((mod) => {
      clearFloatingStylesFromModule(mod);
      const mid = mod.getAttribute("data-module-id") || mod.id;
      let targetName =
        (savedV39Map && savedV39Map[mid] && savedV39Map[mid].dock) ||
        mod.dataset.v39Docked ||
        "";
      if (!targetName || (mid === "module-live-chat" && stageMovedOutOfCenter)) {
        if (mid === "module-live-chat" && stageMovedOutOfCenter) {
          targetName = "center";
        } else {
          targetName = mod.dataset.homeDock === "left" ? "left" : "right";
        }
      }
      const dest = getDockElement(targetName) || getDockElement("right");
      if (dest && mod.parentElement !== dest) {
        mod.dataset.v39Docked = getDockNameOfElement(dest);
        dest.appendChild(mod);
      }
    });

    if (centerEl) {
      const prompter = document.getElementById("prompterCard");
      if (prompter && prompter.parentElement === centerEl && centerEl.firstElementChild !== prompter) {
        centerEl.insertBefore(prompter, centerEl.firstElementChild);
      }
    }
  }

  function recomputeDynamicDockColumns() {
    const grid = document.querySelector(".workspace-grid");
    const leftDock = getDockElement("left");
    const rightDock = getDockElement("right");
    if (!grid || !leftDock || !rightDock) return;

    const isEz = document.body.getAttribute("data-ui-level") === "ez";
    const isVisibleCard = (el) => {
      if (!el || el.classList.contains("is-floating-module")) return false;
      if (el.style.display === "none") return false;
      const cs = getComputedStyle(el);
      return cs.display !== "none";
    };

    const leftCards = Array.from(leftDock.children).filter(
      (c) => (c.hasAttribute("data-module-id") || c.id === "module-stage-monitor") && isVisibleCard(c)
    );
    const rightCards = Array.from(rightDock.children).filter(
      (c) => (c.hasAttribute("data-module-id") || c.id === "module-stage-monitor") && isVisibleCard(c)
    );

    if (isEz) {
      const hasEzLeft = leftCards.length > 0;
      document.body.classList.toggle("v39-ez-left-populated", hasEzLeft);
      if (hasEzLeft && (!grid.style.getPropertyValue("--left-pane-w") || parseInt(grid.style.getPropertyValue("--left-pane-w"), 10) < 220)) {
        grid.style.setProperty("--left-pane-w", "320px");
      }
      grid.classList.toggle("left-collapsed", !hasEzLeft);
    } else {
      document.body.classList.remove("v39-ez-left-populated");
      grid.classList.toggle("left-collapsed", leftCards.length === 0 && !leftDock.querySelector("#leftDockTabBar"));
    }

    grid.classList.toggle("right-collapsed", rightCards.length === 0);

    if (typeof window.__v37RecomputeStageBox === "function") {
      setTimeout(window.__v37RecomputeStageBox, 15);
      setTimeout(window.__v37RecomputeStageBox, 120);
    }
  }

  function persistUniversalDockState() {
    try {
      const snap = {};
      ["left", "center", "right"].forEach((dName) => {
        const dockEl = getDockElement(dName);
        if (!dockEl) return;
        Array.from(dockEl.children).forEach((child, idx) => {
          const mid = child.getAttribute("data-module-id");
          if (mid) {
            snap[mid] = { dock: dName, order: idx };
          }
        });
      });
      localStorage.setItem(V39_DOCK_KEY, JSON.stringify(snap));
    } catch (_) {}
    recomputeDynamicDockColumns();
  }

  function restoreUniversalDockState() {
    let raw = null;
    try {
      raw = JSON.parse(localStorage.getItem(V39_DOCK_KEY) || "null");
      if (raw && typeof raw === "object") {
        const entries = Object.entries(raw).sort((a, b) => (a[1].order || 0) - (b[1].order || 0));
        entries.forEach(([mid, cfg]) => {
          const mod = document.querySelector(`[data-module-id="${mid}"]`) || document.getElementById(mid);
          const dest = getDockElement(cfg.dock);
          if (mod && dest) {
            clearFloatingStylesFromModule(mod);
            mod.dataset.v39Docked = cfg.dock;
            dest.appendChild(mod);
          }
        });
      }
    } catch (_) {}
    healStrandedFloatingModules(raw);
    applyHiddenWindowsState();
    recomputeDynamicDockColumns();
    persistUniversalDockState();
  }

  function dockWindowTo(moduleId, targetDockName, beforeEl = null, performSmartSwap = true) {
    const mod = document.querySelector(`[data-module-id="${moduleId}"]`) || document.getElementById(moduleId);
    const destDock = getDockElement(targetDockName);
    if (!mod || !destDock) return false;

    const prevDock = mod.parentElement;
    const prevDockName = getDockNameOfElement(prevDock, mod);

    // Smart Swap: if a major panel (e.g. Chat & Shop) is dropped into Center while Stage Monitor is in Center,
    // automatically stow Stage Monitor into the sidebar the panel came from!
    if (
      performSmartSwap &&
      targetDockName === "center" &&
      moduleId !== "module-stage-monitor" &&
      moduleId !== "prompterCard" &&
      prevDockName !== "center"
    ) {
      const stageMod = document.getElementById("module-stage-monitor");
      if (stageMod && stageMod.parentElement === destDock) {
        const returnSidebar = getDockElement(prevDockName) || getDockElement("right");
        if (returnSidebar) {
          clearFloatingStylesFromModule(stageMod);
          stageMod.dataset.v39Docked = getDockNameOfElement(returnSidebar);
          returnSidebar.insertBefore(stageMod, returnSidebar.firstChild);
        }
      }
    } else if (
      performSmartSwap &&
      targetDockName === "center" &&
      moduleId === "module-stage-monitor" &&
      prevDockName !== "center"
    ) {
      // Moving Camera Monitor back to Center -> return Chat & Shop (if in Center) back to the sidebar Stage Monitor vacated
      const centerChat = destDock.querySelector("#module-live-chat");
      if (centerChat) {
        const returnSidebar = getDockElement(prevDockName) || getDockElement("right");
        if (returnSidebar) {
          clearFloatingStylesFromModule(centerChat);
          centerChat.dataset.v39Docked = getDockNameOfElement(returnSidebar);
          returnSidebar.appendChild(centerChat);
        }
      }
    }

    clearFloatingStylesFromModule(mod);
    mod.dataset.v39Docked = targetDockName;

    if (beforeEl && beforeEl.parentElement === destDock && beforeEl !== mod) {
      destDock.insertBefore(mod, beforeEl);
    } else {
      destDock.appendChild(mod);
    }

    // Keep Teleprompter at top of Center Dock when present in Center
    const centerEl = getDockElement("center");
    const prompter = document.getElementById("prompterCard");
    if (centerEl && prompter && prompter.parentElement === centerEl && centerEl.firstElementChild !== prompter) {
      centerEl.insertBefore(prompter, centerEl.firstElementChild);
    }

    persistUniversalDockState();
    return true;
  }

  function applyWorkspaceLayoutPreset(presetName) {
    const stageMod = document.getElementById("module-stage-monitor");
    const prompter = document.getElementById("prompterCard");
    const chatMod = document.getElementById("module-live-chat");
    const syncMod = document.getElementById("module-live-sync");
    const ezBoostMod = document.getElementById("module-ez-boosters");
    const centerDock = getDockElement("center");
    const rightDock = getDockElement("right");

    if (!centerDock || !rightDock) return;

    // Unhide core windows on preset apply
    prefs.hiddenWindows = {};
    savePrefs();
    applyHiddenWindowsState();

    healStrandedFloatingModules();

    if (presetName === "chat_center" || presetName === "copilot") {
      [prompter, chatMod, stageMod, syncMod, ezBoostMod].forEach(clearFloatingStylesFromModule);
      if (prompter) { prompter.dataset.v39Docked = "center"; centerDock.appendChild(prompter); }
      if (chatMod) { chatMod.dataset.v39Docked = "center"; centerDock.appendChild(chatMod); }
      if (stageMod) { stageMod.dataset.v39Docked = "right"; rightDock.insertBefore(stageMod, rightDock.firstChild); }
      if (syncMod) { syncMod.dataset.v39Docked = "right"; rightDock.appendChild(syncMod); }
      if (ezBoostMod) { ezBoostMod.dataset.v39Docked = "right"; rightDock.appendChild(ezBoostMod); }
      if (presetName === "copilot") {
        if (stageMod) prefs.hiddenWindows["module-stage-monitor"] = true;
        const camSel = document.getElementById("camSelect");
        if (camSel && camSel.value !== "__none__") {
          camSel.value = "__none__";
          camSel.dispatchEvent(new Event("change", { bubbles: true }));
        }
        savePrefs();
        applyHiddenWindowsState();
      }
    } else {
      // Default Camera-Center Layout
      try { localStorage.removeItem(V39_DOCK_KEY); } catch (_) {}
      [stageMod, prompter, chatMod, syncMod, ezBoostMod].forEach((el) => {
        if (el) {
          clearFloatingStylesFromModule(el);
          delete el.dataset.v39Docked;
        }
      });
      if (prompter) centerDock.appendChild(prompter);
      if (stageMod) centerDock.appendChild(stageMod);
      if (syncMod) rightDock.appendChild(syncMod);
      if (ezBoostMod) rightDock.appendChild(ezBoostMod);
      if (chatMod) rightDock.appendChild(chatMod);
    }

    persistUniversalDockState();
  }

  function applyHiddenWindowsState() {
    DOCKABLE_WINDOWS.forEach((w) => {
      const el = document.getElementById(w.id);
      if (!el) return;
      const hidden = Boolean(prefs.hiddenWindows && prefs.hiddenWindows[w.id]);
      el.style.display = hidden ? "none" : "";
    });
    recomputeDynamicDockColumns();
  }

  function setupUniversalDragAndDropEngine() {
    ensureStageMonitorWrapped();

    const indicator = document.createElement("div");
    indicator.id = "v39DropSlotIndicator";

    let dragState = null;

    const resolveHeaderModule = (target) => {
      if (!target || target.closest("button, select, input, textarea, a, label, .module-ctrl-bar")) return null;
      const quietPrompter = target.closest("#prompterCard.v37-prompter-quiet");
      if (quietPrompter) {
        return { mod: quietPrompter, mid: "prompterCard", titleText: "Teleprompter" };
      }
      const hdr = target.closest(".card-title, .v39-prompter-header");
      if (!hdr) return null;
      const mod = hdr.closest("[data-module-id]");
      if (!mod) return null;
      const mid = mod.getAttribute("data-module-id");
      if (!mid || mid === "webcamSettingsCard") return null;
      return { mod, mid, titleText: (hdr.textContent || mid).replace(/⋮⋮/g, "").trim().slice(0, 28) };
    };

    const computeInsertionBefore = (dockEl, y) => {
      if (!dockEl) return null;
      const cards = Array.from(dockEl.children).filter(
        (c) => c.hasAttribute("data-module-id") && getComputedStyle(c).display !== "none" && c !== dragState?.mod
      );
      for (const c of cards) {
        const cr = c.getBoundingClientRect();
        if (y < cr.top + cr.height / 2) {
          return c;
        }
      }
      return null;
    };

    const resolveDropTargetAtPoint = (x, y) => {
      if (y < 36) return null;

      const leftEdge = document.getElementById("v39LeftEdgeDropZone");
      if (leftEdge && getComputedStyle(leftEdge).display !== "none") {
        const er = leftEdge.getBoundingClientRect();
        if (x >= er.left && x <= er.right && y >= er.top && y <= er.bottom) {
          return { dockName: "left", dockEl: getDockElement("left"), beforeEl: null };
        }
      }

      const leftEl = getDockElement("left");
      const centerEl = getDockElement("center");
      const rightEl = getDockElement("right");

      const leftActive = Boolean(leftEl && getComputedStyle(leftEl).display !== "none" && leftEl.getBoundingClientRect().width > 30);
      const rightActive = Boolean(rightEl && getComputedStyle(rightEl).display !== "none" && rightEl.getBoundingClientRect().width > 30);

      if (leftActive) {
        const lr = leftEl.getBoundingClientRect();
        if (x >= lr.left - 8 && x <= lr.right + 4) {
          return { dockName: "left", dockEl: leftEl, beforeEl: computeInsertionBefore(leftEl, y) };
        }
      }

      if (rightActive) {
        const rr = rightEl.getBoundingClientRect();
        if (x >= rr.left - 4 && x <= rr.right + 8) {
          return { dockName: "right", dockEl: rightEl, beforeEl: computeInsertionBefore(rightEl, y) };
        }
      }

      if (centerEl && getComputedStyle(centerEl).display !== "none") {
        return { dockName: "center", dockEl: centerEl, beforeEl: computeInsertionBefore(centerEl, y) };
      }

      return null;
    };

    // Block native HTML5 text/link drag from firing pointercancel when dragging window headers
    window.addEventListener(
      "dragstart",
      (e) => {
        if (dragState || resolveHeaderModule(e.target)) {
          e.preventDefault();
        }
      },
      true
    );

    window.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0) return;
        const found = resolveHeaderModule(e.target);
        if (!found) return;
        if (prefs.lockPanelsOnAir && window.__xlV3IsLiveActive) return;

        dragState = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          mod: found.mod,
          mid: found.mid,
          titleText: found.titleText,
          started: false,
          ghost: null,
          dropTarget: null
        };
      },
      true
    );

    window.addEventListener(
      "pointermove",
      (e) => {
        if (!dragState || e.pointerId !== dragState.pointerId) return;
        const dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
        if (!dragState.started) {
          if (dist < 5) return;
          dragState.started = true;
          try {
            window.getSelection()?.removeAllRanges();
          } catch (_) {}
          document.body.classList.add("v39-dragging-window");
          const g = document.createElement("div");
          g.id = "v39DragGhost";
          g.textContent = dragState.titleText;
          document.body.appendChild(g);
          dragState.ghost = g;
        }

        e.preventDefault();
        if (dragState.ghost) {
          dragState.ghost.style.left = `${e.clientX + 12}px`;
          dragState.ghost.style.top = `${e.clientY + 12}px`;
        }

        ["left", "center", "right"].forEach((n) => getDockElement(n)?.classList.remove("v39-dock-hovered"));
        const target = resolveDropTargetAtPoint(e.clientX, e.clientY);
        dragState.dropTarget = target;
        if (target && target.dockEl) {
          target.dockEl.classList.add("v39-dock-hovered");
          if (target.beforeEl && target.beforeEl.parentElement === target.dockEl) {
            target.dockEl.insertBefore(indicator, target.beforeEl);
          } else {
            target.dockEl.appendChild(indicator);
          }
        } else if (indicator.parentElement) {
          indicator.remove();
        }
      },
      { passive: false, capture: true }
    );

    const endDrag = (e) => {
      if (!dragState || (e && e.pointerId !== dragState.pointerId)) return;
      const st = dragState;
      dragState = null;
      document.body.classList.remove("v39-dragging-window");
      ["left", "center", "right"].forEach((n) => getDockElement(n)?.classList.remove("v39-dock-hovered"));
      if (indicator.parentElement) indicator.remove();
      if (st.ghost) st.ghost.remove();

      if (st.started && st.dropTarget) {
        dockWindowTo(st.mid, st.dropTarget.dockName, st.dropTarget.beforeEl, true);
      }
    };

    window.addEventListener("pointerup", endDrag, true);
    window.addEventListener("pointercancel", endDrag, true);
  }

  // --------------------------------------------------------------------------
  // 3. 3-ZONE IA TOP COMMAND TOOLBAR, END-LIVE GUARD & HIGHLIGHT MARKER
  // --------------------------------------------------------------------------
  let endLiveConfirmTimer = null;
  let endLiveArmedUntilMs = 0;

  async function triggerHighlightMarker(customLabel) {
    const timerTxt = (document.getElementById("timerDisplay")?.textContent || "").replace(/\s*•.*$/, "").trim();
    try {
      const r = await fetch("/live-telemetry/mark-highlight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          elapsedText: timerTxt && timerTxt !== "00:00" ? timerTxt : "",
          label: customLabel || "Highlight Moment"
        })
      });
      const d = await r.json();
      if (d && d.ok && d.marker) {
        const banner = document.getElementById("v37StageCoachBanner");
        if (banner) {
          banner.textContent = `Marked Highlight at ${d.marker.elapsedText}`;
          banner.style.display = "inline-flex";
          setTimeout(() => { banner.style.display = "none"; }, 2800);
        }
      }
      return d;
    } catch (_) {
      return null;
    }
  }

  function setupIaTopToolbar() {
    const header = document.querySelector("header.top-bar");
    const headerLeft = header ? header.querySelector(".header-left") : null;
    const syncActions = header ? header.querySelector(".sync-actions") : null;
    if (!header || !headerLeft || !syncActions) return;

    // Update brand title from "LIVE Studio" -> "XL Studio" (Professional Live E-Commerce Workstation)
    const brandSpan = headerLeft.querySelector("span");
    if (brandSpan) brandSpan.textContent = "XL Studio";

    // A. Left Zone: Add "Layout ▾" Popover Menu
    if (!document.getElementById("v39LayoutMenuWrap")) {
      const wrap = document.createElement("div");
      wrap.id = "v39LayoutMenuWrap";
      wrap.className = "v39-layout-menu-wrap";
      wrap.innerHTML = `
        <button type="button" id="v39LayoutMenuBtn" class="btn-popout" title="Workspace layout presets, window visibility & panel lock">Layout ▾</button>
        <div id="v39LayoutDropdown" role="menu">
          <div class="v39-menu-sec">Workspace Presets</div>
          <button type="button" class="v39-menu-item" data-v39-preset="camera_center"><span>Camera Center (Default)</span></button>
          <button type="button" class="v39-menu-item" data-v39-preset="chat_center"><span>Chat Center (Standing 6-Ft)</span></button>
          <button type="button" class="v39-menu-item" data-v39-preset="copilot"><span>Phone App Co-Pilot</span></button>
          <button type="button" class="v39-menu-item" id="v39SwapSidebarsMenuBtn"><span>Swap Left / Right Sidebars</span></button>
          <div class="v39-menu-div"></div>
          <div class="v39-menu-sec">Windows (Drag Any Header to Dock)</div>
          <div id="v39WindowChecklistWrap" style="display:flex;flex-direction:column;gap:2px;"></div>
          <div class="v39-menu-div"></div>
          <label class="v39-menu-item" style="cursor:pointer;">
            <span>Lock Panels While On Air</span>
            <input type="checkbox" id="v39LockOnAirMenuCheck" />
          </label>
          <button type="button" class="v39-menu-item" id="v39MarkHighlightMenuBtn"><span>Mark Highlight</span><span class="mono-readout" style="font-size:11px;color:#94a3b8;">B</span></button>
          <button type="button" class="v39-menu-item" id="v39PinPrompterMenuBtn"><span>Pin Mini Teleprompter Strip</span></button>
          <button type="button" class="v39-menu-item" id="v39TikTokShopMenuBtn"><span>TikTok &amp; Shop Links...</span></button>
          <button type="button" class="v39-menu-item" id="v39ResetLayoutMenuBtn" style="color:#fda4af;"><span>Reset Default Layout</span></button>
        </div>
      `;
      headerLeft.appendChild(wrap);

      const menuBtn = document.getElementById("v39LayoutMenuBtn");
      const dropdown = document.getElementById("v39LayoutDropdown");
      const renderChecklist = () => {
        const listWrap = document.getElementById("v39WindowChecklistWrap");
        if (!listWrap) return;
        listWrap.innerHTML = DOCKABLE_WINDOWS.map((w) => {
          const shown = !(prefs.hiddenWindows && prefs.hiddenWindows[w.id]);
          return `
            <label class="v39-menu-item" style="cursor:pointer;">
              <span>${escHtml(w.label)}</span>
              <input type="checkbox" data-v39-win-toggle="${escHtml(w.id)}" ${shown ? "checked" : ""} />
            </label>
          `;
        }).join("");
      };

      menuBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        renderChecklist();
        const lockChk = document.getElementById("v39LockOnAirMenuCheck");
        if (lockChk) lockChk.checked = Boolean(prefs.lockPanelsOnAir);
        dropdown.classList.toggle("is-open");
      });

      dropdown.addEventListener("click", (e) => e.stopPropagation());
      window.addEventListener("click", () => dropdown.classList.remove("is-open"));

      dropdown.querySelectorAll("[data-v39-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          applyWorkspaceLayoutPreset(btn.getAttribute("data-v39-preset"));
          dropdown.classList.remove("is-open");
        });
      });

      document.getElementById("v39SwapSidebarsMenuBtn")?.addEventListener("click", () => {
        prefs.monitorSide = prefs.monitorSide === "left" ? "right" : "left";
        savePrefs();
        applyAppearancePrefs();
        dropdown.classList.remove("is-open");
      });

      document.getElementById("v39WindowChecklistWrap")?.addEventListener("change", (e) => {
        const chk = e.target.closest("[data-v39-win-toggle]");
        if (!chk) return;
        const wid = chk.getAttribute("data-v39-win-toggle");
        if (chk.checked) delete prefs.hiddenWindows[wid];
        else prefs.hiddenWindows[wid] = true;
        savePrefs();
        applyHiddenWindowsState();
      });

      document.getElementById("v39LockOnAirMenuCheck")?.addEventListener("change", (e) => {
        prefs.lockPanelsOnAir = Boolean(e.target.checked);
        savePrefs();
      });

      document.getElementById("v39MarkHighlightMenuBtn")?.addEventListener("click", () => {
        triggerHighlightMarker();
        dropdown.classList.remove("is-open");
      });

      document.getElementById("v39PinPrompterMenuBtn")?.addEventListener("click", () => {
        dropdown.classList.remove("is-open");
        document.getElementById("pinStripBtn")?.click();
      });

      document.getElementById("v39TikTokShopMenuBtn")?.addEventListener("click", () => {
        dropdown.classList.remove("is-open");
        openSettingsModal("tiktok_shop");
      });

      document.getElementById("v39ResetLayoutMenuBtn")?.addEventListener("click", () => {
        applyWorkspaceLayoutPreset("camera_center");
        dropdown.classList.remove("is-open");
      });
    }

    // B. Center Zone: Eye-Line Active Rig + Inline Mini Mic Meter + Tally/Health Pill
    if (!document.getElementById("v39ToolbarCenterZone")) {
      const centerZone = document.createElement("div");
      centerZone.id = "v39ToolbarCenterZone";
      centerZone.innerHTML = `
        <button type="button" id="v39CenterRigPill" title="Active Camera Rig & Live Voice Meter — Click to open Rig & Sound Check">
          <span id="v39CenterRigText">Rig Check</span>
          <span class="v39-mini-mic-bars" id="v39MiniMicBars"><i></i><i></i><i></i><i></i><i></i></span>
        </button>
      `;
      header.insertBefore(centerZone, syncActions);

      const tallyBox = document.getElementById("tallyBox");
      const timerDisplay = document.getElementById("timerDisplay");
      if (tallyBox) centerZone.appendChild(tallyBox);
      if (timerDisplay) centerZone.appendChild(timerDisplay);

      document.getElementById("v39CenterRigPill").addEventListener("click", () => {
        if (window.xlGreenRoom && typeof window.xlGreenRoom.open === "function") {
          window.xlGreenRoom.open();
        }
      });
    }

    // C. Right Zone: Strictly 3 Clean Controls (TikTok UI | Remote Deck | Settings)
    if (!document.getElementById("v39RemoteDeckTopBtn")) {
      const deckBtn = document.createElement("button");
      deckBtn.type = "button";
      deckBtn.id = "v39RemoteDeckTopBtn";
      deckBtn.className = "btn-popout";
      deckBtn.textContent = "Remote Deck";
      deckBtn.title = "Open Phone Remote Touch Deck (QR), Stream Deck & MIDI Controller";
      deckBtn.addEventListener("click", () => document.getElementById("openDeckControllerModalBtn")?.click());
      syncActions.appendChild(deckBtn);
    }

    if (!document.getElementById("v39OpenSettingsBtn")) {
      const setBtn = document.createElement("button");
      setBtn.type = "button";
      setBtn.id = "v39OpenSettingsBtn";
      setBtn.className = "btn-popout";
      setBtn.textContent = "Settings";
      setBtn.title = "Open Studio Settings — Appearance, Font Size, Camera Rig, Lip-Sync & Shortcuts (Ctrl+,)";
      setBtn.addEventListener("click", () => openSettingsModal());
      syncActions.appendChild(setBtn);
    }

    // D. 2-Step "Confirm End LIVE?" Safety Guard (Prevents Accidental Mid-Stream Disconnect)
    ["goLiveStreamBtn", "ezBarPrimaryBtn"].forEach((btnId) => {
      const btn = document.getElementById(btnId);
      if (!btn || btn.dataset.v39EndGuardHooked) return;
      btn.dataset.v39EndGuardHooked = "1";
      btn.addEventListener(
        "click",
        (e) => {
          if (!prefs.endLiveConfirmGuard || !window.__xlV3IsLiveActive) return;
          if (Date.now() < endLiveArmedUntilMs) {
            endLiveArmedUntilMs = 0;
            clearTimeout(endLiveConfirmTimer);
            return;
          }
          e.stopImmediatePropagation();
          e.preventDefault();
          endLiveArmedUntilMs = Date.now() + 3800;
          const prevTxt = btn.textContent;
          btn.textContent = "Confirm End LIVE?";
          clearTimeout(endLiveConfirmTimer);
          endLiveConfirmTimer = setTimeout(() => {
            endLiveArmedUntilMs = 0;
            if (window.__xlV3IsLiveActive) {
              btn.textContent = prevTxt && /confirm/i.test(prevTxt) ? "End LIVE" : prevTxt;
            }
          }, 3800);
        },
        true
      );
    });
  }

  // --------------------------------------------------------------------------
  // 4. WIRELESS PHONE CAM (CAM 1 & CAM 2), RIG GREEN ROOM & PRO SETUP CONTROLS
  // --------------------------------------------------------------------------
  let phoneCam1PollTimer = null;

  function ensurePhoneCam1Receiver() {
    if (!window.__xlPhoneCam1Canvas) {
      const c = document.createElement("canvas");
      c.width = 720;
      c.height = 1280;
      window.__xlPhoneCam1Canvas = c;
      window.__xlPhoneCam1Active = false;
    }
    if (phoneCam1PollTimer) return;
    let inFlight = false;
    phoneCam1PollTimer = setInterval(async () => {
      const camSel = document.getElementById("camSelect");
      const modalOpen = document.getElementById("mobileCamModal")?.style.display === "flex";
      if ((camSel?.value !== "__phone_wifi__" && !modalOpen) || inFlight) return;
      inFlight = true;
      try {
        const r = await fetch(`/mobile-cam/latest?slot=cam1&t=${Date.now()}`);
        if (r.status === 200) {
          const blob = await r.blob();
          const bmp = await createImageBitmap(blob);
          const c = window.__xlPhoneCam1Canvas;
          const ctx = c.getContext("2d");
          ctx.drawImage(bmp, 0, 0, c.width, c.height);
          bmp.close();
          window.__xlPhoneCam1Active = true;
          const mModal = document.getElementById("mobileCamModal");
          if (mModal && mModal.style.display === "flex" && mModal.dataset.v39Slot === "cam1") {
            mModal.style.display = "none";
          }
        } else if (r.status === 204) {
          window.__xlPhoneCam1Active = false;
        }
      } catch (_) {}
      inFlight = false;
    }, 65);
  }

  async function openPhoneCamQrModal(slot = "cam1") {
    ensurePhoneCam1Receiver();
    const modal = document.getElementById("mobileCamModal");
    const qrWrap = document.getElementById("mobileCamQrWrap");
    const urlTxt = document.getElementById("mobileCamUrlText");
    if (!modal) return;
    modal.dataset.v39Slot = slot;
    const h3 = modal.querySelector("h3");
    if (h3) {
      h3.textContent = slot === "cam1" ? "Wireless Phone Camera (Main Cam 1)" : "Wireless Phone Macro Cam (Camera 2)";
    }
    if (slot === "cam1") {
      const camSel = document.getElementById("camSelect");
      if (camSel && camSel.value !== "__phone_wifi__") {
        camSel.value = "__phone_wifi__";
        camSel.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
    try {
      const r = await fetch(`/mobile-cam/qr?slot=${encodeURIComponent(slot)}`);
      const d = await r.json();
      if (d && d.ok) {
        if (qrWrap) qrWrap.innerHTML = d.qrSvg || "";
        if (urlTxt) urlTxt.textContent = d.url || "";
      }
    } catch (_) {}
    modal.style.display = "flex";
  }

  function enhanceGreenRoomAndProSetupForRigs() {
    // A. Upgrade Green Room with 3-Card Rig Selector + DSLR 90° Rotation + Phone Cam QR
    const grCard = document.querySelector("#xlGreenRoomModal .v37-gr-card");
    const grCamSelect = document.getElementById("xlGrCamSelect");
    if (grCard && grCamSelect && !document.getElementById("v39GrRigCards")) {
      const rightCol = grCamSelect.closest(".control-group")?.parentElement?.parentElement;
      const modeSeg = document.getElementById("xlGrModeLive")?.parentElement;
      if (rightCol && modeSeg) {
        const rigWrap = document.createElement("div");
        rigWrap.id = "v39GrRigCards";
        rigWrap.innerHTML = `
          <div style="font-size:12px;font-weight:700;color:#cbd5e1;margin-bottom:5px;">Select Your Production Rig</div>
          <div class="v39-rig-cards">
            <button type="button" class="v39-rig-card active" data-v39-gr-rig="dslr">
              <strong>DSLR / Capture</strong>
              <span>HDMI Cam Link / ATEM + 90° Portrait</span>
            </button>
            <button type="button" class="v39-rig-card" data-v39-gr-rig="phone">
              <strong>Phone Camera</strong>
              <span>USB Camo/DroidCam or Wi-Fi QR</span>
            </button>
            <button type="button" class="v39-rig-card" data-v39-gr-rig="copilot">
              <strong>Phone App Co-Pilot</strong>
              <span>Stream on Phone • Chat in Center</span>
            </button>
          </div>
          <div id="v39GrRigHelperBar" style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-top:7px;">
            <div style="display:inline-flex;gap:4px;" id="v39GrRotBtns">
              <button type="button" class="seg-mini-btn active" data-v39-rot="0">0° Landscape</button>
              <button type="button" class="seg-mini-btn" data-v39-rot="90">90° Vertical L</button>
              <button type="button" class="seg-mini-btn" data-v39-rot="-90">90° Vertical R</button>
            </div>
            <button type="button" id="v39GrPhoneQrBtn" class="seg-mini-btn" style="padding:4px 9px;">Wi-Fi Phone Cam QR</button>
          </div>
        `;
        modeSeg.insertAdjacentElement("afterend", rigWrap);

        rigWrap.querySelectorAll("[data-v39-gr-rig]").forEach((card) => {
          card.addEventListener("click", () => {
            const rig = card.getAttribute("data-v39-gr-rig");
            prefs.rigArchetype = rig;
            savePrefs();
            rigWrap.querySelectorAll("[data-v39-gr-rig]").forEach((c) => c.classList.toggle("active", c === card));
            const camSel = document.getElementById("camSelect");
            if (!camSel) return;
            if (rig === "copilot") {
              camSel.value = "__none__";
              camSel.dispatchEvent(new Event("change", { bubbles: true }));
              applyWorkspaceLayoutPreset("copilot");
            } else if (rig === "phone") {
              const opts = Array.from(camSel.options);
              const usbPhone = opts.find((o) => window.xlStudioRig && window.xlStudioRig.classifyCameraLabel(o.textContent, o.value) === "phone" && o.value !== "__phone_wifi__");
              camSel.value = usbPhone ? usbPhone.value : "__phone_wifi__";
              camSel.dispatchEvent(new Event("change", { bubbles: true }));
            } else if (rig === "dslr") {
              const opts = Array.from(camSel.options);
              const capOpt = opts.find((o) => window.xlStudioRig && window.xlStudioRig.classifyCameraLabel(o.textContent, o.value) === "dslr_capture");
              const firstReal = opts.find((o) => o.value && o.value !== "__none__" && o.value !== "__phone_wifi__");
              if (capOpt || firstReal) {
                camSel.value = (capOpt || firstReal).value;
                camSel.dispatchEvent(new Event("change", { bubbles: true }));
              }
            }
          });
        });

        rigWrap.querySelectorAll("[data-v39-rot]").forEach((b) => {
          b.addEventListener("click", () => {
            const deg = Number(b.getAttribute("data-v39-rot")) || 0;
            if (window.xlStudioRig) window.xlStudioRig.setRotationDeg(deg);
            syncRigControlsUI();
          });
        });

        document.getElementById("v39GrPhoneQrBtn")?.addEventListener("click", () => {
          if (window.xlGreenRoom) window.xlGreenRoom.close();
          openPhoneCamQrModal("cam1");
        });
      }
    }

    // B. Re-Prioritize Pro Setup (#webcamSettingsCard): DSLR Orientation, HDMI Range & Phone QR First; Tuck AI BG Into Drawer
    const camCard = document.getElementById("webcamSettingsCard");
    if (camCard && !document.getElementById("v39ProRigSignalBox")) {
      const bgChipRow = document.getElementById("v37BgChipRow");
      const bgGroup = bgChipRow ? bgChipRow.closest(".control-group") : null;

      const sigBox = document.createElement("div");
      sigBox.id = "v39ProRigSignalBox";
      sigBox.style.cssText = "display:flex;flex-direction:column;gap:8px;padding:8px 0;border-top:1px solid var(--v39-border);";
      sigBox.innerHTML = `
        <div class="control-group" style="gap:4px;">
          <label class="control-label">Sensor Orientation (Vertical DSLR Rig)</label>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;">
            <button type="button" class="v37-chip-btn active" data-v39-rot="0">0° Landscape</button>
            <button type="button" class="v37-chip-btn" data-v39-rot="90">90° Left</button>
            <button type="button" class="v37-chip-btn" data-v39-rot="-90">90° Right</button>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
          <button type="button" id="v39ProPhoneCam1Btn" class="btn-secondary" style="font-size:12px;">Phone QR (Cam 1)</button>
          <button type="button" id="v39ProHdmiRangeBtn" class="btn-secondary" style="font-size:12px;" title="Expand 16-235 Limited HDMI video levels to Full 0-255 studio blacks">HDMI: Full Range</button>
        </div>
      `;

      const audioQuick = document.getElementById("v37UnifiedAudioQuickRow");
      if (audioQuick && audioQuick.parentElement === camCard) {
        camCard.insertBefore(sigBox, audioQuick);
      } else {
        camCard.appendChild(sigBox);
      }

      // Move Virtual Background group into a clean collapsed optional drawer
      if (bgGroup) {
        const bgDrawer = document.createElement("details");
        bgDrawer.className = "adv-drawer";
        bgDrawer.innerHTML = `<summary>Virtual Background (Webcam Optional)</summary><div class="adv-drawer-body" style="padding-top:6px;"></div>`;
        bgDrawer.querySelector(".adv-drawer-body").appendChild(bgGroup);
        const tuningDrawer = document.getElementById("v37ProTuningDrawer");
        if (tuningDrawer && tuningDrawer.parentElement === camCard) {
          camCard.insertBefore(bgDrawer, tuningDrawer);
        } else {
          camCard.appendChild(bgDrawer);
        }
      }

      sigBox.querySelectorAll("[data-v39-rot]").forEach((b) => {
        b.addEventListener("click", () => {
          const deg = Number(b.getAttribute("data-v39-rot")) || 0;
          if (window.xlStudioRig) window.xlStudioRig.setRotationDeg(deg);
          syncRigControlsUI();
        });
      });

      document.getElementById("v39ProPhoneCam1Btn")?.addEventListener("click", () => openPhoneCamQrModal("cam1"));
      document.getElementById("v39ProHdmiRangeBtn")?.addEventListener("click", () => {
        if (!window.xlCamAudioPro) return;
        const cur = window.xlCamAudioPro.getState().hdmiRange || "full";
        const next = cur === "limited" ? "full" : "limited";
        window.xlCamAudioPro.updateState({ hdmiRange: next });
        syncRigControlsUI();
      });
    }
  }

  // --------------------------------------------------------------------------
  // 5. UNIFIED 5-TAB SETTINGS WINDOW (Ctrl+,)
  // --------------------------------------------------------------------------
  function mountSettingsModal() {
    if (document.getElementById("v39SettingsModal")) return;
    const modal = document.createElement("div");
    modal.id = "v39SettingsModal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "Studio Settings");
    modal.innerHTML = `
      <div class="v39-settings-shell">
        <nav class="v39-settings-nav" role="tablist" aria-label="Settings Categories">
          <div style="font-size:15px;font-weight:800;color:#ffffff;padding:2px 10px 10px;">Studio Settings</div>
          <button type="button" class="v39-settings-nav-btn active" data-v39-set-tab="appearance">Appearance &amp; Layout</button>
          <button type="button" class="v39-settings-nav-btn" data-v39-set-tab="tiktok_shop" style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <span>TikTok &amp; Shop</span>
            <span id="v39NavTikTokDot" style="width:7px;height:7px;border-radius:999px;background:rgba(148,163,184,0.4);flex-shrink:0;"></span>
          </button>
          <button type="button" class="v39-settings-nav-btn" data-v39-set-tab="rig">Camera &amp; Rig</button>
          <button type="button" class="v39-settings-nav-btn" data-v39-set-tab="audio">Audio &amp; Lip-Sync</button>
          <button type="button" class="v39-settings-nav-btn" data-v39-set-tab="shortcuts">Shortcuts &amp; Clicker</button>
          <button type="button" class="v39-settings-nav-btn" data-v39-set-tab="system">Output, Brand &amp; System</button>
          <div style="margin-top:auto;padding-top:10px;">
            <button type="button" id="v39CloseSettingsBtn" class="btn-secondary" style="width:100%;">Done</button>
          </div>
        </nav>

        <div class="v39-settings-body">
          <!-- TAB 1: APPEARANCE & LAYOUT -->
          <div class="v39-set-pane active" data-v39-set-pane="appearance">
            <div class="v39-set-group">
              <div class="v39-set-group-title">Surface Theme</div>
              <div class="v39-set-desc">OLED Pitch Black eliminates monitor reflection on eyeglasses and glossy packaging. Broadcast tally states (Red / Amber / Green) remain locked.</div>
              <div class="v39-swatch-row">
                <button type="button" class="v39-choice-btn" data-v39-theme-btn="obsidian"><span class="v39-swatch-dot" style="background:#090d16;"></span>Obsidian Dark</button>
                <button type="button" class="v39-choice-btn" data-v39-theme-btn="oled"><span class="v39-swatch-dot" style="background:#000000;"></span>OLED Pitch Black</button>
                <button type="button" class="v39-choice-btn" data-v39-theme-btn="slate"><span class="v39-swatch-dot" style="background:#1e2738;"></span>Slate Neutral</button>
                <button type="button" class="v39-choice-btn" data-v39-theme-btn="light"><span class="v39-swatch-dot" style="background:#f8fafc;"></span>Studio Light</button>
              </div>
            </div>

            <div class="v39-set-group">
              <div class="v39-set-group-title">Interface Accent Color</div>
              <div class="v39-swatch-row">
                <button type="button" class="v39-choice-btn" data-v39-accent-btn="white"><span class="v39-swatch-dot" style="background:#f8fafc;"></span>Clean White</button>
                <button type="button" class="v39-choice-btn" data-v39-accent-btn="cyan"><span class="v39-swatch-dot" style="background:#22d3ee;"></span>Cyan</button>
                <button type="button" class="v39-choice-btn" data-v39-accent-btn="cobalt"><span class="v39-swatch-dot" style="background:#3b82f6;"></span>Cobalt</button>
                <button type="button" class="v39-choice-btn" data-v39-accent-btn="emerald"><span class="v39-swatch-dot" style="background:#10b981;"></span>Emerald</button>
                <button type="button" class="v39-choice-btn" data-v39-accent-btn="violet"><span class="v39-swatch-dot" style="background:#a78bfa;"></span>Violet</button>
              </div>
            </div>

            <div class="v39-set-group">
              <div class="v39-set-group-title">Viewing-Distance Font Scale</div>
              <div class="v39-set-desc">Scale controls for standing 5–8 feet behind your product table, and size Live Chat &amp; Teleprompter independently.</div>
              <div class="v39-swatch-row">
                <button type="button" class="v39-choice-btn" data-v39-fscale-btn="compact">Compact (Desk)</button>
                <button type="button" class="v39-choice-btn" data-v39-fscale-btn="standard">Standard</button>
                <button type="button" class="v39-choice-btn" data-v39-fscale-btn="standing">Standing (5–7 ft)</button>
                <button type="button" class="v39-choice-btn" data-v39-fscale-btn="xl">XL Stage (8+ ft)</button>
              </div>
              <div style="display:grid;grid-template-columns:180px 1fr 52px;align-items:center;gap:10px;margin-top:6px;">
                <span style="font-size:12.5px;color:#cbd5e1;">Chat &amp; Teleprompter Zoom</span>
                <input id="v39ChatScaleRange" type="range" min="100" max="180" step="5" value="115" />
                <span id="v39ChatScaleVal" class="mono-readout" style="text-align:right;font-size:12px;">115%</span>
              </div>
            </div>

            <div class="v39-set-group" style="border-bottom:none;">
              <div class="v39-set-group-title">Workspace Layout &amp; Monitor Side</div>
              <div class="v39-set-desc">Drag any window header directly to dock Left, Center, or Right, or apply a 1-click preset below.</div>
              <div class="v39-swatch-row">
                <button type="button" class="v39-choice-btn" data-v39-set-preset="camera_center">Camera in Center</button>
                <button type="button" class="v39-choice-btn" data-v39-set-preset="chat_center">Chat in Center (6-Ft)</button>
                <button type="button" class="v39-choice-btn" data-v39-set-preset="copilot">Phone App Co-Pilot</button>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px;">
                <button type="button" class="v39-choice-btn" data-v39-mside-btn="right">Primary Sidebar: Right of Lens</button>
                <button type="button" class="v39-choice-btn" data-v39-mside-btn="left">Primary Sidebar: Left of Lens</button>
              </div>
            </div>
          </div>

          <!-- TAB 2: TIKTOK LIVE MANAGER & SHOP LINKS -->
          <div class="v39-set-pane" data-v39-set-pane="tiktok_shop">
            <div class="v39-set-group">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div class="v39-set-group-title">TikTok LIVE Room Connection</div>
                <span id="v39SetSyncStatusText" class="mono-readout" style="font-size:12px;color:#94a3b8;">Offline</span>
              </div>
              <div class="v39-set-desc">Enter your @handle to sync live buyer comments, questions, orders, and product pins automatically once your stream goes live.</div>
              <div style="display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;">
                <input id="v39SetHandleInput" type="text" placeholder="@tiktok_handle" />
                <button type="button" id="v39SetConnectHandleBtn" class="btn-primary-rec" style="min-height:36px;padding:0 16px;">Connect</button>
              </div>
              <label style="display:flex;justify-content:space-between;align-items:center;font-size:13px;cursor:pointer;margin-top:2px;">
                <span>Auto-sync Live Orders, Pinned Product &amp; Votes</span>
                <input type="checkbox" id="v39SetAutoSyncCheck" checked />
              </label>
            </div>

            <div class="v39-set-group">
              <div class="v39-set-group-title">TikTok LIVE Manager &amp; Broadcast Consoles</div>
              <div class="v39-set-desc">Launch the linked desktop TikTok LIVE Manager window for keyless Virtual Camera streaming and 1-tap Shop Bag relay.</div>
              <div class="v39-portal-grid">
                <button type="button" id="v39OpenLiveMgrBtn" class="v39-portal-btn">
                  <span>Open TikTok LIVE Manager</span>
                  <span class="v39-portal-sub">Linked</span>
                </button>
                <button type="button" id="v39OpenLiveMgrTileBtn" class="v39-portal-btn">
                  <span>Open &amp; Tile Side-by-Side</span>
                  <span class="v39-portal-sub">Split View</span>
                </button>
                <button type="button" id="v39OpenShopLiveConsoleBtn" class="v39-portal-btn">
                  <span>Open Shop LIVE Console</span>
                  <span class="v39-portal-sub">Linked</span>
                </button>
                <button type="button" id="v39CopyChromeBridgeBtn" class="v39-portal-btn">
                  <span id="v39CopyChromeBridgeLabel">Copy Chrome Sync Snippet</span>
                  <span class="v39-portal-sub">Clipboard</span>
                </button>
              </div>
            </div>

            <div class="v39-set-group">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <div class="v39-set-group-title">TikTok Shop &amp; Seller Center Links</div>
                <div style="display:inline-flex;gap:4px;">
                  <button type="button" class="v39-choice-btn" data-v39-shop-open-mode="browser" style="min-height:28px;padding:2px 9px;font-size:11.5px;">Default Browser</button>
                  <button type="button" class="v39-choice-btn" data-v39-shop-open-mode="linked" style="min-height:28px;padding:2px 9px;font-size:11.5px;">Linked Window</button>
                </div>
              </div>
              <div class="v39-portal-grid">
                <button type="button" class="v39-portal-btn" data-v39-tt-portal="seller_center" data-v39-tt-url="https://seller-us.tiktok.com/">
                  <span>Seller Center Home</span>
                  <span class="v39-portal-sub">seller-us</span>
                </button>
                <button type="button" class="v39-portal-btn" data-v39-tt-portal="shop_products" data-v39-tt-url="https://seller-us.tiktok.com/product/manage">
                  <span>Manage Shop Products</span>
                  <span class="v39-portal-sub">Catalog</span>
                </button>
                <button type="button" class="v39-portal-btn" data-v39-tt-portal="shop_orders" data-v39-tt-url="https://seller-us.tiktok.com/order">
                  <span>Orders &amp; Fulfillment</span>
                  <span class="v39-portal-sub">48h SLA</span>
                </button>
                <button type="button" class="v39-portal-btn" data-v39-tt-portal="shop_promotions" data-v39-tt-url="https://seller-us.tiktok.com/promotion/marketing-tools">
                  <span>Promotions &amp; Flash Deals</span>
                  <span class="v39-portal-sub">Deals</span>
                </button>
                <button type="button" class="v39-portal-btn" data-v39-tt-portal="live_analytics" data-v39-tt-url="https://seller-us.tiktok.com/compass/live-analysis">
                  <span>LIVE Analytics (Compass)</span>
                  <span class="v39-portal-sub">Post-LIVE</span>
                </button>
                <button type="button" class="v39-portal-btn" data-v39-tt-portal="affiliate_center" data-v39-tt-url="https://affiliate-us.tiktok.com/">
                  <span>Affiliate Center</span>
                  <span class="v39-portal-sub">Collab</span>
                </button>
                <button type="button" class="v39-portal-btn" data-v39-tt-portal="gmv_max_ads" data-v39-tt-url="https://ads.tiktok.com/">
                  <span>Ads Manager &amp; LIVE GMV Max</span>
                  <span class="v39-portal-sub">Ads</span>
                </button>
                <button type="button" class="v39-portal-btn" data-v39-tt-portal="tiktok_studio" data-v39-tt-url="https://www.tiktok.com/tiktokstudio">
                  <span>Creator Center / TikTok Studio</span>
                  <span class="v39-portal-sub">Creator</span>
                </button>
              </div>
            </div>

            <div class="v39-set-group" style="border-bottom:none;">
              <div class="v39-set-group-title">Saved Custom Shop &amp; Product Links</div>
              <div class="v39-set-desc">Save brand storefront URLs, hero product links, or Seller Center contract links for 1-click access.</div>
              <form id="v39CustomShopLinkForm" style="display:grid;grid-template-columns:160px 1fr auto;gap:8px;align-items:center;" autocomplete="off">
                <input id="v39CustomLinkLabelIn" type="text" placeholder="Label (e.g. Storefront)" />
                <input id="v39CustomLinkUrlIn" type="url" placeholder="https://..." />
                <button type="submit" class="btn-secondary" style="min-height:36px;">Save Link</button>
              </form>
              <div id="v39CustomShopLinksList" style="display:flex;flex-direction:column;gap:6px;margin-top:4px;"></div>
            </div>
          </div>

          <!-- TAB 3: CAMERA & RIG -->
          <div class="v39-set-pane" data-v39-set-pane="rig">
            <div class="v39-set-group">
              <div class="v39-set-group-title">Camera Inputs (DSLR Capture Cards &amp; Phone Ranked First)</div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                <div class="control-group" style="gap:4px;">
                  <label class="control-label" for="v39SetCam1Select">Primary Camera 1</label>
                  <select id="v39SetCam1Select"></select>
                </div>
                <div class="control-group" style="gap:4px;">
                  <label class="control-label" for="v39SetCam2Select">Macro / Close-Up Camera 2</label>
                  <select id="v39SetCam2Select"></select>
                </div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px;">
                <button type="button" id="v39SetPhoneQrCam1Btn" class="btn-secondary">Connect Phone via Wi-Fi QR (Cam 1)</button>
                <button type="button" id="v39SetPhoneQrCam2Btn" class="btn-secondary">Connect Phone Macro QR (Cam 2)</button>
              </div>
            </div>

            <div class="v39-set-group">
              <div class="v39-set-group-title">DSLR Orientation, HDMI Levels &amp; Color Calibration</div>
              <div class="v39-swatch-row">
                <button type="button" class="v39-choice-btn" data-v39-rot="0">0° Landscape</button>
                <button type="button" class="v39-choice-btn" data-v39-rot="90">90° Vertical Left</button>
                <button type="button" class="v39-choice-btn" data-v39-rot="-90">90° Vertical Right</button>
                <button type="button" class="v39-choice-btn" data-v39-rot="180">180° Inverted</button>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px;">
                <button type="button" id="v39SetHdmiRangeBtn" class="v39-choice-btn">HDMI Range: Full (0–255)</button>
                <button type="button" id="v39SetGreyCardBtn" class="v39-choice-btn">18% Grey Card Calibrate</button>
              </div>
            </div>

            <div class="v39-set-group" style="border-bottom:none;">
              <div class="v39-set-group-title">Signal Safety &amp; Preview</div>
              <label style="display:flex;justify-content:space-between;align-items:center;font-size:13px;cursor:pointer;">
                <span>HDMI / USB Cable-Bump Auto-Recovery (Hold Clean Frame &amp; Hot-Reconnect)</span>
                <input type="checkbox" id="v39SetCableRecovCheck" checked />
              </label>
              <label style="display:flex;justify-content:space-between;align-items:center;font-size:13px;cursor:pointer;">
                <span>Mirror Local Camera Preview (Stream Text Stays Forward)</span>
                <input type="checkbox" id="v39SetMirrorCheck" />
              </label>
            </div>
          </div>

          <!-- TAB 3: AUDIO & LIP-SYNC -->
          <div class="v39-set-pane" data-v39-set-pane="audio">
            <div class="v39-set-group">
              <div class="v39-set-group-title">Microphone &amp; -14 LUFS Broadcast Mastering</div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                <div class="control-group" style="gap:4px;">
                  <label class="control-label" for="v39SetMicSelect">Microphone Input</label>
                  <select id="v39SetMicSelect"></select>
                </div>
                <div class="control-group" style="gap:4px;">
                  <label class="control-label" for="v39SetAudioPresetSelect">Voice Mastering Chain</label>
                  <select id="v39SetAudioPresetSelect"></select>
                </div>
              </div>
              <div style="display:flex;gap:8px;margin-top:4px;">
                <button type="button" id="v39SetSoundCheckBtn" class="btn-secondary">Run 5s Room Sound Check</button>
              </div>
            </div>

            <div class="v39-set-group">
              <div class="v39-set-group-title">HDMI Capture Card Lip-Sync Delay (0–200 ms)</div>
              <div class="v39-set-desc">HDMI capture cards add ~85 ms of video decode latency. Enable Auto Sync when pairing a DSLR capture card with a USB wireless mic (DJI / Rode / Hollyland).</div>
              <label style="display:flex;justify-content:space-between;align-items:center;font-size:13px;cursor:pointer;">
                <span>Auto +85 ms Delay When Capture Card + Separate USB Mic Detected</span>
                <input type="checkbox" id="v39SetAutoLipSyncCheck" checked />
              </label>
              <div style="display:grid;grid-template-columns:130px 1fr 64px;align-items:center;gap:10px;">
                <span style="font-size:12.5px;color:#cbd5e1;">Voice Delay Offset</span>
                <input id="v39SetLipSyncRange" type="range" min="0" max="200" step="5" value="0" />
                <span id="v39SetLipSyncVal" class="mono-readout" style="text-align:right;font-size:12px;">0 ms</span>
              </div>
            </div>

            <div class="v39-set-group" style="border-bottom:none;">
              <div class="v39-set-group-title">Background Music (Auto-Ducks Under Voice)</div>
              <select id="v39SetMusicSelect"></select>
            </div>
          </div>

          <!-- TAB 4: SHORTCUTS & POCKET CLICKER -->
          <div class="v39-set-pane" data-v39-set-pane="shortcuts">
            <div class="v39-set-group">
              <div class="v39-set-group-title">Standing-Host Bluetooth Presentation Clicker Mode</div>
              <div class="v39-set-desc">Use any pocket Bluetooth presentation remote from 6–10 feet away: <strong>PageDown / Next</strong> re-pins SKU #1 + fires the 5s Shop Bag Arrow; <strong>PageUp / Prev</strong> advances your Teleprompter beat.</div>
              <label style="display:flex;justify-content:space-between;align-items:center;font-size:13px;cursor:pointer;">
                <span>Enable Pocket Clicker Mode (PageUp / PageDown)</span>
                <input type="checkbox" id="v39SetClickerCheck" />
              </label>
              <label style="display:flex;justify-content:space-between;align-items:center;font-size:13px;cursor:pointer;">
                <span>Require 2-Step Confirmation Before Ending Active LIVE Stream</span>
                <input type="checkbox" id="v39SetEndGuardCheck" checked />
              </label>
            </div>

            <div class="v39-set-group" style="border-bottom:none;">
              <div class="v39-set-group-title">Live Production Keyboard Shortcuts</div>
              <div class="v39-hk-table">
                <span>Mute / Unmute Microphone</span><span class="v39-kbd">M</span>
                <span>Toggle 1x Wide / 2x Product Close-Up</span><span class="v39-kbd">Z</span>
                <span>Toggle Be Right Back (BRB) Slate</span><span class="v39-kbd">F4</span>
                <span>Take All Overlays, Games &amp; Auctions Off Air</span><span class="v39-kbd">0</span>
                <span>Mark Timestamp Highlight in Post-LIVE Scorecard</span><span class="v39-kbd">B</span>
                <span>Clip Last 30s to 9:16 MP4</span><span class="v39-kbd">C</span>
                <span>Open / Close Studio Settings</span><span class="v39-kbd">Ctrl + ,</span>
              </div>
            </div>
          </div>

          <!-- TAB 5: OUTPUT, BRAND & SYSTEM -->
          <div class="v39-set-pane" data-v39-set-pane="system">
            <div class="v39-set-group">
              <div class="v39-set-group-title">Recording Vault &amp; Disk Health</div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <div style="font-size:12px;color:#cbd5e1;">
                  <div id="v39VaultPathText" class="mono-readout" style="word-break:break-all;">Loading vault path...</div>
                  <div id="v39VaultFreeText" style="color:#6ee7b7;font-weight:600;margin-top:2px;"></div>
                </div>
                <button type="button" id="v39OpenVaultFolderBtn" class="btn-secondary">Open Recordings Folder</button>
              </div>
            </div>

            <div class="v39-set-group">
              <div class="v39-set-group-title">Verified Brand Fulfillment Facts</div>
              <div class="v39-set-desc">Powers accurate Proof Callout overlays and Keyword Auto-Reply Bot responses without generic placeholders.</div>
              <div style="display:grid;grid-template-columns:1fr 110px 1fr auto;gap:8px;align-items:center;">
                <input id="v39BrandShipFromIn" type="text" placeholder="e.g. Ships from Utah" />
                <select id="v39BrandSlaSel">
                  <option value="24h">24h Dispatch</option>
                  <option value="48h">48h Dispatch</option>
                  <option value="Same-Day">Same-Day</option>
                </select>
                <input id="v39BrandFreeShipIn" type="text" placeholder="e.g. Free Ship $35+" />
                <button type="button" id="v39ApplyBrandFactsBtn" class="btn-secondary">Apply</button>
              </div>
            </div>

            <div class="v39-set-group">
              <div class="v39-set-group-title">Studio Rig Backup &amp; Profiles (.json)</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                <select id="v39SetProfileSelect" style="max-width:210px;"></select>
                <button type="button" id="v39ExportRigJsonBtn" class="btn-secondary">Export Rig (.json)</button>
                <button type="button" id="v39ImportRigJsonBtn" class="btn-secondary">Import Rig (.json)</button>
                <input type="file" id="v39ImportRigFileIn" accept="application/json,.json" style="display:none;" />
              </div>
            </div>

            <div class="v39-set-group" style="border-bottom:none;">
              <div class="v39-set-group-title">Tools, Diagnostics &amp; Updates</div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" id="v39SysSimChatBtn" class="btn-secondary">Simulate Buyer Chat</button>
                <button type="button" id="v39SysBotBtn" class="btn-secondary">Keyword Auto-Reply Bot</button>
                <button type="button" id="v39SysObsUrlBtn" class="btn-secondary">Copy Clean Feed URL</button>
                <button type="button" id="v39SysDiagBtn" class="btn-secondary">Copy Diagnostics</button>
                <button type="button" id="v39SysUpdateBtn" class="btn-secondary">Check Updates</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    // Tab switching
    modal.querySelectorAll("[data-v39-set-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-v39-set-tab");
        modal.querySelectorAll("[data-v39-set-tab]").forEach((b) => b.classList.toggle("active", b === btn));
        modal.querySelectorAll("[data-v39-set-pane]").forEach((p) => p.classList.toggle("active", p.getAttribute("data-v39-set-pane") === key));
      });
    });

    const close = () => modal.classList.remove("is-open");
    document.getElementById("v39CloseSettingsBtn").addEventListener("click", close);
    modal.addEventListener("click", (e) => { if (e.target === modal) close(); });

    // Appearance controls
    modal.querySelectorAll("[data-v39-theme-btn]").forEach((b) => {
      b.addEventListener("click", () => {
        prefs.theme = b.getAttribute("data-v39-theme-btn");
        savePrefs();
        applyAppearancePrefs();
      });
    });
    modal.querySelectorAll("[data-v39-accent-btn]").forEach((b) => {
      b.addEventListener("click", () => {
        prefs.accent = b.getAttribute("data-v39-accent-btn");
        savePrefs();
        applyAppearancePrefs();
      });
    });
    modal.querySelectorAll("[data-v39-fscale-btn]").forEach((b) => {
      b.addEventListener("click", () => {
        prefs.fontScale = b.getAttribute("data-v39-fscale-btn");
        savePrefs();
        applyAppearancePrefs();
      });
    });
    document.getElementById("v39ChatScaleRange")?.addEventListener("input", (e) => {
      prefs.chatScalePct = Number(e.target.value) || 115;
      savePrefs();
      applyAppearancePrefs();
    });
    modal.querySelectorAll("[data-v39-set-preset]").forEach((b) => {
      b.addEventListener("click", () => applyWorkspaceLayoutPreset(b.getAttribute("data-v39-set-preset")));
    });
    modal.querySelectorAll("[data-v39-mside-btn]").forEach((b) => {
      b.addEventListener("click", () => {
        prefs.monitorSide = b.getAttribute("data-v39-mside-btn");
        savePrefs();
        applyAppearancePrefs();
      });
    });

    // Bind two-way selects inside Settings
    const bindMirrorSelect = (realId, setSelId) => {
      const real = document.getElementById(realId);
      const mir = document.getElementById(setSelId);
      if (!real || !mir) return;
      const sync = () => {
        mir.innerHTML = Array.from(real.options)
          .map((o) => `<option value="${escHtml(o.value)}">${escHtml(o.textContent)}</option>`)
          .join("");
        mir.value = real.value;
      };
      sync();
      mir.addEventListener("change", () => {
        real.value = mir.value;
        real.dispatchEvent(new Event("change", { bubbles: true }));
      });
      real.addEventListener("change", sync);
      window.addEventListener("xl-devices-updated", sync);
    };

    bindMirrorSelect("camSelect", "v39SetCam1Select");
    bindMirrorSelect("cam2Select", "v39SetCam2Select");
    bindMirrorSelect("micSelect", "v39SetMicSelect");
    bindMirrorSelect("audioPresetSelect", "v39SetAudioPresetSelect");
    bindMirrorSelect("liveMusicSourceSelect", "v39SetMusicSelect");
    bindMirrorSelect("studioProfileSelect", "v39SetProfileSelect");

    // Camera & Rig tab actions
    modal.querySelectorAll('[data-v39-set-pane="rig"] [data-v39-rot]').forEach((b) => {
      b.addEventListener("click", () => {
        const deg = Number(b.getAttribute("data-v39-rot")) || 0;
        if (window.xlStudioRig) window.xlStudioRig.setRotationDeg(deg);
        syncRigControlsUI();
      });
    });
    document.getElementById("v39SetPhoneQrCam1Btn")?.addEventListener("click", () => { close(); openPhoneCamQrModal("cam1"); });
    document.getElementById("v39SetPhoneQrCam2Btn")?.addEventListener("click", () => { close(); openPhoneCamQrModal("cam2"); });
    document.getElementById("v39SetHdmiRangeBtn")?.addEventListener("click", () => {
      if (!window.xlCamAudioPro) return;
      const next = window.xlCamAudioPro.getState().hdmiRange === "limited" ? "full" : "limited";
      window.xlCamAudioPro.updateState({ hdmiRange: next });
      syncRigControlsUI();
    });
    document.getElementById("v39SetGreyCardBtn")?.addEventListener("click", () => {
      close();
      document.getElementById("v35GreyPickStageBtn")?.click();
    });
    document.getElementById("v39SetCableRecovCheck")?.addEventListener("change", (e) => {
      if (window.xlStudioRig) window.xlStudioRig.setCableAutoRecovery(e.target.checked);
    });
    document.getElementById("v39SetMirrorCheck")?.addEventListener("change", (e) => {
      if (window.xlStudioV38) window.xlStudioV38.setMirrorPreview(e.target.checked);
    });

    // Audio & Lip-Sync tab actions
    document.getElementById("v39SetSoundCheckBtn")?.addEventListener("click", () => {
      document.getElementById("soundCheckBtn")?.click();
    });
    document.getElementById("v39SetAutoLipSyncCheck")?.addEventListener("change", (e) => {
      if (window.xlStudioRig) window.xlStudioRig.setAutoLipSync(e.target.checked);
      syncRigControlsUI();
    });
    document.getElementById("v39SetLipSyncRange")?.addEventListener("input", (e) => {
      const ms = Number(e.target.value) || 0;
      if (window.xlStudioRig) window.xlStudioRig.setLipSyncMs(ms, true);
      syncRigControlsUI();
    });

    // Shortcuts & Clicker tab
    document.getElementById("v39SetClickerCheck")?.addEventListener("change", (e) => {
      prefs.pocketClickerMode = Boolean(e.target.checked);
      savePrefs();
    });
    document.getElementById("v39SetEndGuardCheck")?.addEventListener("change", (e) => {
      prefs.endLiveConfirmGuard = Boolean(e.target.checked);
      savePrefs();
    });

    // Output, Brand & System tab
    document.getElementById("v39OpenVaultFolderBtn")?.addEventListener("click", () => {
      fetch("/api/storage/open-folder", { method: "POST" }).catch(() => {});
    });

    const shipIn = document.getElementById("v39BrandShipFromIn");
    const slaSel = document.getElementById("v39BrandSlaSel");
    const freeIn = document.getElementById("v39BrandFreeShipIn");
    if (shipIn) shipIn.value = prefs.brandFacts.shipFrom || "US Warehouse";
    if (slaSel) slaSel.value = prefs.brandFacts.slaHours || "24h";
    if (freeIn) freeIn.value = prefs.brandFacts.freeShipNote || "Free US Shipping";

    document.getElementById("v39ApplyBrandFactsBtn")?.addEventListener("click", () => {
      prefs.brandFacts = {
        shipFrom: (shipIn?.value || "US Warehouse").trim(),
        slaHours: slaSel?.value || "24h",
        freeShipNote: (freeIn?.value || "Free US Shipping").trim()
      };
      savePrefs();
      const proofLine = `Ships in ${prefs.brandFacts.slaHours} • ${prefs.brandFacts.shipFrom} • ${prefs.brandFacts.freeShipNote}`;
      const wProof = document.getElementById("wProofInput");
      if (wProof) {
        wProof.value = proofLine;
        wProof.dispatchEvent(new Event("input", { bubbles: true }));
      }
      const arShip = document.getElementById("arRuleShippingInput");
      if (arShip) {
        arShip.value = `Orders dispatch within ${prefs.brandFacts.slaHours} from ${prefs.brandFacts.shipFrom} (${prefs.brandFacts.freeShipNote}).`;
      }
      document.getElementById("saveAutoReplyRulesBtn")?.click();
    });

    // Export / Import Full Studio Rig JSON
    document.getElementById("v39ExportRigJsonBtn")?.addEventListener("click", () => {
      const payload = {
        version: "3.9.0",
        exportedAt: new Date().toISOString(),
        prefs: cloneObj(prefs),
        docks: JSON.parse(localStorage.getItem(V39_DOCK_KEY) || "{}"),
        rig: window.xlStudioRig ? window.xlStudioRig.getActiveRigInfo() : {},
        camAudio: window.xlCamAudioPro && window.xlCamAudioPro.exportProfileConfig ? window.xlCamAudioPro.exportProfileConfig() : {},
        shopProducts: window.xlStudioV3 && window.xlStudioV3.getShopProducts ? window.xlStudioV3.getShopProducts() : []
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "xl_studio_rig_preset.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });

    const impBtn = document.getElementById("v39ImportRigJsonBtn");
    const impFile = document.getElementById("v39ImportRigFileIn");
    if (impBtn && impFile) {
      impBtn.addEventListener("click", () => impFile.click());
      impFile.addEventListener("change", async () => {
        const f = impFile.files && impFile.files[0];
        if (!f) return;
        try {
          const parsed = JSON.parse(await f.text());
          await importStudioRigObject(parsed);
        } catch (_) {}
        impFile.value = "";
      });
    }

    // Legacy Menu Tool Bridges
    document.getElementById("v39SysSimChatBtn")?.addEventListener("click", () => { close(); document.getElementById("practiceSimBtn")?.click(); });
    document.getElementById("v39SysBotBtn")?.addEventListener("click", () => { close(); document.getElementById("autoReplyToggleBtn")?.click(); });
    document.getElementById("v39SysObsUrlBtn")?.addEventListener("click", () => { document.getElementById("copyObsCleanUrlBtn")?.click(); });
    document.getElementById("v39SysDiagBtn")?.addEventListener("click", () => { document.getElementById("copyDiagnosticsMenuBtn")?.click(); });
    document.getElementById("v39SysUpdateBtn")?.addEventListener("click", () => { document.getElementById("appUpdateBtn")?.click(); });

    // TikTok & Shop Tab Wiring
    const setHandleIn = document.getElementById("v39SetHandleInput");
    const setConnBtn = document.getElementById("v39SetConnectHandleBtn");
    const setAutoSyncChk = document.getElementById("v39SetAutoSyncCheck");
    const realHandleIn = document.getElementById("liveSyncHandleInput");
    const realConnBtn = document.getElementById("liveSyncConnectBtn");
    const realAutoSyncChk = document.getElementById("liveAutoSyncCheck");

    if (setHandleIn && realHandleIn) {
      setHandleIn.value = realHandleIn.value || "";
      setHandleIn.addEventListener("input", () => {
        realHandleIn.value = setHandleIn.value;
        realHandleIn.dispatchEvent(new Event("input", { bubbles: true }));
      });
      setHandleIn.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          setConnBtn?.click();
        }
      });
    }
    if (setConnBtn && realConnBtn) {
      setConnBtn.addEventListener("click", () => {
        if (setHandleIn && realHandleIn && realHandleIn.value !== setHandleIn.value) {
          realHandleIn.value = setHandleIn.value;
        }
        realConnBtn.click();
        setTimeout(syncTikTokShopSettingsUI, 80);
      });
    }
    if (setAutoSyncChk && realAutoSyncChk) {
      setAutoSyncChk.checked = Boolean(realAutoSyncChk.checked);
      setAutoSyncChk.addEventListener("change", () => {
        realAutoSyncChk.checked = Boolean(setAutoSyncChk.checked);
        realAutoSyncChk.dispatchEvent(new Event("change", { bubbles: true }));
      });
    }

    document.getElementById("v39OpenLiveMgrBtn")?.addEventListener("click", () => {
      openTikTokPortalTarget("livecenter", { openIn: "linked", tileSideBySide: false });
    });
    document.getElementById("v39OpenLiveMgrTileBtn")?.addEventListener("click", () => {
      close();
      openTikTokPortalTarget("livecenter", { openIn: "linked", tileSideBySide: true });
    });
    document.getElementById("v39OpenShopLiveConsoleBtn")?.addEventListener("click", () => {
      openTikTokPortalTarget("shop_console", { openIn: "linked", reloadUrl: true });
    });
    document.getElementById("v39CopyChromeBridgeBtn")?.addEventListener("click", () => {
      document.getElementById("copyChromeSyncBtn")?.click();
      const lbl = document.getElementById("v39CopyChromeBridgeLabel");
      if (lbl) {
        lbl.textContent = "Copied Sync Snippet!";
        setTimeout(() => { lbl.textContent = "Copy Chrome Sync Snippet"; }, 1800);
      }
    });

    modal.querySelectorAll("[data-v39-shop-open-mode]").forEach((b) => {
      b.addEventListener("click", () => {
        prefs.shopLinksOpenMode = b.getAttribute("data-v39-shop-open-mode") === "linked" ? "linked" : "browser";
        savePrefs();
        syncTikTokShopSettingsUI();
      });
    });

    modal.querySelectorAll("[data-v39-tt-portal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const portal = btn.getAttribute("data-v39-tt-portal");
        const fallbackUrl = btn.getAttribute("data-v39-tt-url") || "";
        const mode = prefs.shopLinksOpenMode === "linked" ? "linked" : "browser";
        openTikTokPortalTarget(portal, { openIn: mode, reloadUrl: true, fallbackUrl });
      });
    });

    const linkForm = document.getElementById("v39CustomShopLinkForm");
    const linkLblIn = document.getElementById("v39CustomLinkLabelIn");
    const linkUrlIn = document.getElementById("v39CustomLinkUrlIn");
    const linkListEl = document.getElementById("v39CustomShopLinksList");

    if (linkForm) {
      linkForm.addEventListener("submit", (e) => {
        e.preventDefault();
        let rawUrl = (linkUrlIn?.value || "").trim();
        if (!rawUrl) return;
        if (!/^https?:\/\//i.test(rawUrl)) rawUrl = `https://${rawUrl}`;
        try {
          const parsed = new URL(rawUrl);
          if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return;
          const label = (linkLblIn?.value || "").trim() || parsed.hostname.replace(/^www\./, "");
          if (!Array.isArray(prefs.customShopLinks)) prefs.customShopLinks = [];
          const normalizedUrl = parsed.toString();
          const existingIdx = prefs.customShopLinks.findIndex((x) => x && x.url === normalizedUrl);
          if (existingIdx >= 0) {
            prefs.customShopLinks[existingIdx].label = label;
          } else {
            prefs.customShopLinks.push({
              id: `lnk_${Date.now().toString(36)}`,
              label,
              url: normalizedUrl
            });
          }
          savePrefs();
          if (linkLblIn) linkLblIn.value = "";
          if (linkUrlIn) linkUrlIn.value = "";
          renderCustomShopLinksList();
        } catch (_) {}
      });
    }

    if (linkListEl) {
      linkListEl.addEventListener("click", (e) => {
        const openBtn = e.target.closest("[data-v39-open-custom-link]");
        if (openBtn) {
          openExternalHttpUrl(openBtn.getAttribute("data-v39-open-custom-link"));
          return;
        }
        const copyBtn = e.target.closest("[data-v39-copy-custom-link]");
        if (copyBtn) {
          const u = copyBtn.getAttribute("data-v39-copy-custom-link") || "";
          if (navigator.clipboard && u) navigator.clipboard.writeText(u).catch(() => {});
          copyBtn.textContent = "Copied";
          setTimeout(() => { copyBtn.textContent = "Copy"; }, 1400);
          return;
        }
        const delBtn = e.target.closest("[data-v39-del-custom-link]");
        if (delBtn) {
          const id = delBtn.getAttribute("data-v39-del-custom-link");
          prefs.customShopLinks = (prefs.customShopLinks || []).filter((x) => x.id !== id);
          savePrefs();
          renderCustomShopLinksList();
        }
      });
    }

    renderCustomShopLinksList();
    syncTikTokShopSettingsUI();
  }

  async function openExternalHttpUrl(url) {
    if (!url) return;
    try {
      const r = await fetch("/api/system/open-external-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url })
      });
      const d = await r.json();
      if (!d || !d.ok) {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    } catch (_) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  }

  async function openTikTokPortalTarget(target, opts = {}) {
    const openIn = opts.openIn === "browser" ? "browser" : "linked";
    try {
      const r = await fetch("/live-telemetry/open-manager", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target,
          openIn,
          tileSideBySide: Boolean(opts.tileSideBySide),
          reloadUrl: Boolean(opts.reloadUrl)
        })
      });
      const d = await r.json();
      if ((!d || !d.ok) && opts.fallbackUrl) {
        openExternalHttpUrl(opts.fallbackUrl);
      }
    } catch (_) {
      if (opts.fallbackUrl) openExternalHttpUrl(opts.fallbackUrl);
    }
  }

  function renderCustomShopLinksList() {
    const listEl = document.getElementById("v39CustomShopLinksList");
    if (!listEl) return;
    const links = Array.isArray(prefs.customShopLinks) ? prefs.customShopLinks : [];
    if (!links.length) {
      listEl.innerHTML = `<div style="font-size:12px;color:#64748b;">No saved custom links yet.</div>`;
      return;
    }
    listEl.innerHTML = links
      .map(
        (item) => `
        <div class="v39-saved-link-row">
          <div style="min-width:0;">
            <div style="font-size:12.5px;font-weight:700;color:#f8fafc;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(item.label)}</div>
            <div class="mono-readout" style="font-size:11px;color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(item.url)}</div>
          </div>
          <button type="button" class="btn-secondary" data-v39-open-custom-link="${escHtml(item.url)}" style="min-height:28px;padding:2px 10px;font-size:12px;">Open</button>
          <button type="button" class="btn-secondary" data-v39-copy-custom-link="${escHtml(item.url)}" style="min-height:28px;padding:2px 9px;font-size:12px;">Copy</button>
          <button type="button" class="btn-secondary" data-v39-del-custom-link="${escHtml(item.id)}" style="min-height:28px;padding:2px 8px;font-size:12px;color:#fda4af;">Remove</button>
        </div>
      `
      )
      .join("");
  }

  function syncTikTokShopSettingsUI() {
    const realBadge = document.getElementById("liveSyncStatusBadge");
    const realHandle = document.getElementById("liveSyncHandleInput");
    const realBtn = document.getElementById("liveSyncConnectBtn");
    const realAuto = document.getElementById("liveAutoSyncCheck");

    const setStatus = document.getElementById("v39SetSyncStatusText");
    const setHandle = document.getElementById("v39SetHandleInput");
    const setBtn = document.getElementById("v39SetConnectHandleBtn");
    const setAuto = document.getElementById("v39SetAutoSyncCheck");
    const navDot = document.getElementById("v39NavTikTokDot");

    const statusTxt = (realBadge?.textContent || "Offline").trim();
    const isConnected = /connected|live/i.test(statusTxt) && !/offline|error/i.test(statusTxt);
    const isArmed = /^armed/i.test(statusTxt);

    if (setStatus) {
      setStatus.textContent = statusTxt;
      setStatus.style.color = isConnected ? "#34d399" : isArmed ? "#7dd3fc" : "#94a3b8";
    }
    if (navDot) {
      navDot.style.background = isConnected ? "#34d399" : isArmed ? "#38bdf8" : "rgba(148,163,184,0.38)";
    }
    if (setHandle && realHandle && document.activeElement !== setHandle && setHandle.value !== realHandle.value) {
      setHandle.value = realHandle.value;
    }
    if (setBtn && realBtn) {
      setBtn.textContent = (realBtn.textContent || "Connect").trim();
      setBtn.disabled = Boolean(realBtn.disabled);
    }
    if (setAuto && realAuto) {
      setAuto.checked = Boolean(realAuto.checked);
    }

    document.querySelectorAll("[data-v39-shop-open-mode]").forEach((b) => {
      const m = b.getAttribute("data-v39-shop-open-mode");
      b.classList.toggle("active", (prefs.shopLinksOpenMode || "browser") === m);
    });
  }

  async function importStudioRigObject(parsed) {
    if (!parsed || typeof parsed !== "object") return false;
    if (parsed.prefs && typeof parsed.prefs === "object") {
      prefs = Object.assign(cloneObj(DEFAULT_PREFS), parsed.prefs);
      prefs.brandFacts = Object.assign(cloneObj(DEFAULT_PREFS.brandFacts), parsed.prefs.brandFacts || {});
      prefs.customShopLinks = Array.isArray(parsed.prefs.customShopLinks) ? parsed.prefs.customShopLinks : [];
      prefs.hiddenWindows = Object.assign({}, parsed.prefs.hiddenWindows || {});
      savePrefs();
      applyAppearancePrefs();
      renderCustomShopLinksList();
    }
    if (parsed.docks && typeof parsed.docks === "object") {
      localStorage.setItem(V39_DOCK_KEY, JSON.stringify(parsed.docks));
      restoreUniversalDockState();
    }
    if (parsed.rig && window.xlStudioRig) {
      if (typeof parsed.rig.rotateDeg === "number") window.xlStudioRig.setRotationDeg(parsed.rig.rotateDeg);
      if (typeof parsed.rig.lipSyncMs === "number") window.xlStudioRig.setLipSyncMs(parsed.rig.lipSyncMs, !parsed.rig.autoLipSync);
    }
    if (parsed.camAudio && window.xlCamAudioPro && typeof window.xlCamAudioPro.importProfileConfig === "function") {
      window.xlCamAudioPro.importProfileConfig(parsed.camAudio);
    }
    if (Array.isArray(parsed.shopProducts) && parsed.shopProducts.length > 0 && window.xlStudioV3) {
      for (const p of parsed.shopProducts) {
        if (p && p.title) await window.xlStudioV3.addLocalShopSku(p.title, p.price || "$29.99", Boolean(p.isPinned));
      }
    }
    syncRigControlsUI();
    return true;
  }

  function openSettingsModal(tabKey = "") {
    mountSettingsModal();
    const modal = document.getElementById("v39SettingsModal");
    if (!modal) return;
    if (tabKey) {
      const btn = modal.querySelector(`[data-v39-set-tab="${tabKey}"]`);
      if (btn) btn.click();
    }
    syncRigControlsUI();
    fetch("/api/storage/status")
      .then((r) => r.json())
      .then((d) => {
        if (d && d.ok) {
          const pEl = document.getElementById("v39VaultPathText");
          const fEl = document.getElementById("v39VaultFreeText");
          if (pEl) pEl.textContent = d.vaultDir || "";
          if (fEl) {
            fEl.textContent =
              typeof d.freeGb === "number"
                ? `${d.freeGb} GB Free Disk Space • ${d.mp4Count || 0} Saved MP4s`
                : `${d.mp4Count || 0} Saved MP4s`;
          }
        }
      })
      .catch(() => {});
    modal.classList.add("is-open");
  }

  function closeSettingsModal() {
    document.getElementById("v39SettingsModal")?.classList.remove("is-open");
  }

  // --------------------------------------------------------------------------
  // 6. CONTINUOUS CENTER RIG / MIC PILL TICK & GLOBAL SHORTCUTS
  // --------------------------------------------------------------------------
  function syncRigControlsUI() {
    const info = window.xlStudioRig ? window.xlStudioRig.getActiveRigInfo() : { label: "Camera", kind: "usb_webcam", rotateDeg: 0, lipSyncMs: 0, autoLipSync: true, cableAutoRecovery: true };
    const hdmiMode = window.xlCamAudioPro && window.xlCamAudioPro.getState ? window.xlCamAudioPro.getState().hdmiRange || "full" : "full";

    // Center Rig Pill text
    const rigTxtEl = document.getElementById("v39CenterRigText");
    if (rigTxtEl) {
      let shortName = info.label || "Camera";
      if (info.kind === "dslr_capture") shortName = shortName.length > 18 ? "HDMI Capture" : shortName;
      else if (info.kind === "phone") shortName = shortName.length > 18 ? "Phone Cam" : shortName;
      else if (info.kind === "copilot") shortName = "Phone Co-Pilot";
      else if (shortName.length > 18) shortName = shortName.slice(0, 16) + "…";

      const parts = [shortName];
      if (info.rotateDeg !== 0 && info.kind !== "copilot") parts.push(`${info.rotateDeg}°`);
      if (info.lipSyncMs > 0) parts.push(`+${info.lipSyncMs}ms`);
      if (info.reconnecting) parts.push("Reconnecting");
      rigTxtEl.textContent = parts.join(" • ");
    }

    const stageSub = document.getElementById("v39StageMonitorSubLabel");
    if (stageSub) {
      stageSub.textContent = info.kind === "copilot" ? "Co-Pilot" : `9:16 • ${info.rotateDeg}°${hdmiMode === "limited" ? " • 16-235" : ""}`;
    }

    document.querySelectorAll("[data-v39-rot]").forEach((b) => {
      b.classList.toggle("active", Number(b.getAttribute("data-v39-rot")) === info.rotateDeg);
    });

    const proHdmiBtn = document.getElementById("v39ProHdmiRangeBtn");
    const setHdmiBtn = document.getElementById("v39SetHdmiRangeBtn");
    if (proHdmiBtn) {
      proHdmiBtn.textContent = hdmiMode === "limited" ? "HDMI: 16–235 Expand" : "HDMI: Full Range";
      proHdmiBtn.classList.toggle("active", hdmiMode === "limited");
    }
    if (setHdmiBtn) {
      setHdmiBtn.textContent = hdmiMode === "limited" ? "HDMI Range: Limited (16–235 -> Full)" : "HDMI Range: Full (0–255)";
      setHdmiBtn.classList.toggle("active", hdmiMode === "limited");
    }

    const autoChk = document.getElementById("v39SetAutoLipSyncCheck");
    const lipRange = document.getElementById("v39SetLipSyncRange");
    const lipVal = document.getElementById("v39SetLipSyncVal");
    if (autoChk) autoChk.checked = Boolean(info.autoLipSync);
    if (lipRange && document.activeElement !== lipRange) lipRange.value = String(info.lipSyncMs || 0);
    if (lipVal) lipVal.textContent = `${info.lipSyncMs || 0} ms`;

    const cabChk = document.getElementById("v39SetCableRecovCheck");
    if (cabChk) cabChk.checked = Boolean(info.cableAutoRecovery);
    const mirChk = document.getElementById("v39SetMirrorCheck");
    if (mirChk && window.xlStudioV38) mirChk.checked = Boolean(window.xlStudioV38.isMirrorPreview());
    const clkChk = document.getElementById("v39SetClickerCheck");
    if (clkChk) clkChk.checked = Boolean(prefs.pocketClickerMode);
    const grdChk = document.getElementById("v39SetEndGuardCheck");
    if (grdChk) grdChk.checked = Boolean(prefs.endLiveConfirmGuard);
    syncTikTokShopSettingsUI();
  }

  function updateInlineMicMeterTick() {
    const barsWrap = document.getElementById("v39MiniMicBars");
    if (!barsWrap) return;
    const muted = Boolean(window.xlStudioMic && window.xlStudioMic.isMuted());
    barsWrap.classList.toggle("is-muted", muted);
    if (muted) return;

    const micBar = document.getElementById("micBar");
    const pct = micBar ? parseFloat(micBar.style.width || "0") || 0 : 0;
    const bars = barsWrap.querySelectorAll("i");
    const heights = [4, 6, 9, 11, 13];
    const thresholds = [4, 18, 36, 56, 78];
    bars.forEach((b, i) => {
      const lit = pct >= thresholds[i];
      b.style.height = `${lit ? heights[i] : 3}px`;
      b.style.background = lit ? (i === 4 && pct > 90 ? "#f59e0b" : "#34d399") : "rgba(148, 163, 184, 0.32)";
    });
  }

  function bindGlobalWorkstationHotkeys() {
    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === ",") {
        e.preventDefault();
        const modal = document.getElementById("v39SettingsModal");
        if (modal && modal.classList.contains("is-open")) closeSettingsModal();
        else openSettingsModal();
        return;
      }

      if (e.key === "Escape") {
        closeSettingsModal();
        document.getElementById("v39LayoutDropdown")?.classList.remove("is-open");
      }

      const tag = (e.target && e.target.tagName ? e.target.tagName : "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable)) return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      if (e.code === "KeyB" && !e.shiftKey) {
        e.preventDefault();
        triggerHighlightMarker();
      } else if (prefs.pocketClickerMode && (e.code === "PageDown" || e.code === "ArrowRight")) {
        e.preventDefault();
        const prods = (window.xlStudioV3 && window.xlStudioV3.getShopProducts && window.xlStudioV3.getShopProducts()) || [];
        const hero = prods.find((p) => p.isPinned) || prods[0];
        if (hero && window.xlStudioV3) {
          window.xlStudioV3.triggerShopBagAction("repin", hero.index || "1", hero.title, hero.price, false);
        }
        if (window.xlStudioV2 && typeof window.xlStudioV2.setWidgetActive === "function") {
          window.xlStudioV2.setWidgetActive("cta_arrow", true);
        }
      } else if (prefs.pocketClickerMode && (e.code === "PageUp" || e.code === "ArrowLeft")) {
        e.preventDefault();
        document.getElementById("nextLineBtn")?.click();
      }
    });
  }

  function initV39() {
    injectV39Styles();
    setupUniversalDragAndDropEngine();
    setupIaTopToolbar();
    enhanceGreenRoomAndProSetupForRigs();
    mountSettingsModal();
    ensurePhoneCam1Receiver();
    bindGlobalWorkstationHotkeys();

    restoreUniversalDockState();
    applyAppearancePrefs();
    syncRigControlsUI();

    window.addEventListener("xl-rig-state-changed", syncRigControlsUI);
    window.addEventListener("xl-devices-updated", syncRigControlsUI);
    if (window.xlCamAudioPro && typeof window.xlCamAudioPro.onStateChange === "function") {
      window.xlCamAudioPro.onStateChange(syncRigControlsUI);
    }

    setInterval(updateInlineMicMeterTick, 120);
    setInterval(() => {
      recomputeDynamicDockColumns();
      syncTikTokShopSettingsUI();
    }, 800);

    window.xlStudioV39 = {
      getPrefs: () => cloneObj(prefs),
      setTheme: (theme) => { prefs.theme = theme; savePrefs(); applyAppearancePrefs(); },
      setAccent: (accent) => { prefs.accent = accent; savePrefs(); applyAppearancePrefs(); },
      setFontScale: (scale) => { prefs.fontScale = scale; savePrefs(); applyAppearancePrefs(); },
      setChatScalePct: (pct) => { prefs.chatScalePct = Number(pct) || 115; savePrefs(); applyAppearancePrefs(); },
      setMonitorSide: (side) => { prefs.monitorSide = side === "left" ? "left" : "right"; savePrefs(); applyAppearancePrefs(); },
      dockWindowTo,
      restoreUniversalDockState,
      healStrandedFloatingModules,
      applyWorkspaceLayoutPreset,
      openSettingsModal,
      closeSettingsModal,
      openPhoneCamQrModal,
      triggerHighlightMarker,
      importStudioRigObject
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initV39);
  } else {
    initV39();
  }
})();
