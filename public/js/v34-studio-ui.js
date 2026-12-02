// ============================================================================
// XL CREATOR STUDIO v3.4 — STUDIO UI CONTROLLER
// Wires 7 Interactive Games, 8-Handle Stage Perimeter Controls, Celebratory SFX,
// Shop Session QoL (Search, Re-Pin, Auto Re-Pin, Coupon, Giveaway), Earbud TTS,
// LIVE Growth Co-Pilot Card, & Hardware / Phone Touch Deck Modal
// ============================================================================
(function initXlV34StudioUI() {
  const baseHost = window.location.origin;
  const games = window.xlLiveGames;
  const sfx = window.xlCelebrationSfx;
  const tts = window.xlEarbudTts;
  const copilot = window.xlGrowthCopilot;
  const hwDeck = window.xlHardwareDeck;

  if (!games) return;

  // --------------------------------------------------------------------------
  // 1. INTERACTIVE LIVE GAMES MODULE WIRING (#module-live-games)
  // --------------------------------------------------------------------------
  const gameSelectEl = document.getElementById("v34GameSelect");
  const skinWrapEl = document.getElementById("v34SkinSelectWrap");
  const skinSelectEl = document.getElementById("v34GameSkinSelect");
  const toggleLiveBtn = document.getElementById("v34GameToggleLiveBtn");
  const burstBtn = document.getElementById("v34GameBurstBtn");
  const resetBtn = document.getElementById("v34GameResetBtn");
  const statusLineEl = document.getElementById("v34GameStatusReadout");

  const headlineIn = document.getElementById("v34GameHeadlineInput");
  const goalIn = document.getElementById("v34GameGoalInput");
  const skuIdxIn = document.getElementById("v34GameSkuInput");
  const completeActSel = document.getElementById("v34GameCompleteActionSelect");
  const gravityCheck = document.getElementById("v34GameGravityCheck");

  const abRowEl = document.getElementById("v34GameAbOptionsRow");
  const optAIn = document.getElementById("v34GameOptAInput");
  const optBIn = document.getElementById("v34GameOptBInput");
  const sprintRowEl = document.getElementById("v34GameSprintRow");
  const specKwIn = document.getElementById("v34GameSpecKwInput");
  const specDispIn = document.getElementById("v34GameSpecDispInput");

  // Perimeter & Audio Drawer Controls
  const perimWRange = document.getElementById("v34PerimWidthRange");
  const perimWVal = document.getElementById("v34PerimWidthVal");
  const perimHRange = document.getElementById("v34PerimHeightRange");
  const perimHVal = document.getElementById("v34PerimHeightVal");
  const frameStyleSel = document.getElementById("v34PerimFrameSelect");
  const bgOpacityRange = document.getElementById("v34PerimOpacityRange");
  const bgOpacityVal = document.getElementById("v34PerimOpacityVal");
  const safeClampCheck = document.getElementById("v34PerimSafeClampCheck");
  const resetPerimBtn = document.getElementById("v34PerimResetBtn");

  const sfxPresetSel = document.getElementById("v34SfxPresetSelect");
  const sfxVolRange = document.getElementById("v34SfxVolRange");
  const sfxVolVal = document.getElementById("v34SfxVolVal");
  const sfxTicksCheck = document.getElementById("v34SfxTicksCheck");
  const sfxTestBtn = document.getElementById("v34SfxTestBtn");
  const complianceNoticeEl = document.getElementById("v34ComplianceGuardToast");

  window.onXlComplianceSanitized = function () {
    if (!complianceNoticeEl) return;
    complianceNoticeEl.style.display = "block";
    clearTimeout(complianceNoticeEl.__hideT);
    complianceNoticeEl.__hideT = setTimeout(() => {
      complianceNoticeEl.style.display = "none";
    }, 4500);
  };

  const GAME_PAD_ORDER = [
    { id: "climber_game", keycap: "G1", shortTitle: "Like-Climber" },
    { id: "filler_game", keycap: "G2", shortTitle: "Share-Filler" },
    { id: "tug_of_war", keycap: "G3", shortTitle: "A vs. B Tug" },
    { id: "ice_melt", keycap: "G4", shortTitle: "Frost Reveal" },
    { id: "conveyor", keycap: "G5", shortTitle: "24h Conveyor" },
    { id: "vault_dial", keycap: "G6", shortTitle: "Titanium Vault" },
    { id: "spec_sprint", keycap: "G7", shortTitle: "Spec Keyword Sprint" }
  ];

  const activeGameCountLabel = document.getElementById("activeGameCountLabel");
  const stagedGameTitleEl = document.getElementById("v34StagedGameTitle");

  function syncGameInspectorUI() {
    const gid = games.getStagedGameId();
    const activeId = games.getActiveGameId();
    const spec = games.catalog[gid];
    const st = games.getGameState(gid);
    if (!spec || !st) return;

    if (gameSelectEl && gameSelectEl.value !== gid) gameSelectEl.value = gid;

    // Update header ON AIR counter + all 7 Tactile MIDI Game Pads (G1-G7)
    if (activeGameCountLabel) {
      activeGameCountLabel.textContent = activeId ? "1 / 1 ON AIR" : "0 / 1 ON AIR";
      activeGameCountLabel.style.color = activeId ? "#fe2c55" : "#94a3b8";
    }
    const stagedMeta = GAME_PAD_ORDER.find((m) => m.id === gid) || GAME_PAD_ORDER[0];
    if (stagedGameTitleEl) {
      stagedGameTitleEl.textContent = `${stagedMeta.keycap}. ${spec.name}`;
    }

    GAME_PAD_ORDER.forEach((meta) => {
      const padEl = document.querySelector(`[data-game-pad="${meta.id}"]`);
      const pillEl = document.querySelector(`[data-toggle-game-pad="${meta.id}"]`);
      const subEl = document.getElementById(`gamePadSub_${meta.id}`);
      const barEl = document.getElementById(`gamePadBar_${meta.id}`);
      const gSpec = games.catalog[meta.id];
      const gState = games.getGameState(meta.id);
      const padIsLive = activeId === meta.id;
      const padIsStaged = gid === meta.id;

      if (padEl) {
        padEl.classList.toggle("staged-pad", padIsStaged);
        padEl.classList.toggle("live-pad", padIsLive);
      }
      if (pillEl) {
        pillEl.textContent = padIsLive ? "ON AIR" : "LIVE";
        pillEl.style.background = padIsLive ? "#d91b42" : "";
        pillEl.style.borderColor = padIsLive ? "#fe2c55" : "";
        pillEl.style.color = padIsLive ? "#ffffff" : "";
      }
      if (gSpec && gState && gState.params) {
        const gp = gState.params;
        if (meta.id === "tug_of_war") {
          const va = Number(gp.votesA) || 0;
          const vb = Number(gp.votesB) || 0;
          const goal = Math.max(1, Number(gp.targetGoal) || 12);
          const pct = Math.max(5, Math.min(95, Math.round((0.5 + (vb - va) / (goal * 2)) * 100)));
          if (subEl) subEl.textContent = `A: ${va} vs B: ${vb}`;
          if (barEl) barEl.style.width = `${pct}%`;
        } else {
          const cur = Math.round(Number(gp.currentVal) || 0);
          const goal = Math.max(1, Number(gp.targetGoal) || 10);
          const pct = Math.max(0, Math.min(100, Math.round((cur / goal) * 100)));
          if (subEl) {
            subEl.textContent =
              meta.id === "spec_sprint"
                ? `${cur} / ${goal} Quiz ('${gp.specKeyword || "24"}')`
                : `${cur} / ${goal} ${gSpec.metricLabel}`;
          }
          if (barEl) barEl.style.width = `${pct}%`;
        }
      }
    });

    // Populate visual skins if > 1 skin
    if (skinWrapEl && skinSelectEl) {
      if (spec.skins && spec.skins.length > 1) {
        skinWrapEl.style.display = "flex";
        const curSig = Array.from(skinSelectEl.options).map((o) => o.value).join(",");
        const wantSig = spec.skins.map((s) => s.id).join(",");
        if (curSig !== wantSig) {
          skinSelectEl.innerHTML = spec.skins
            .map((s) => `<option value="${s.id}">${s.label}</option>`)
            .join("");
        }
        skinSelectEl.value = st.skin || spec.defaultSkin;
      } else {
        skinWrapEl.style.display = "none";
      }
    }

    const isLive = activeId === gid;
    if (toggleLiveBtn) {
      toggleLiveBtn.textContent = isLive ? "Take Off Air" : "Send LIVE";
      toggleLiveBtn.classList.toggle("is-on-air", isLive);
      toggleLiveBtn.style.background = isLive ? "rgba(254, 44, 85, 0.22)" : "";
      toggleLiveBtn.style.borderColor = isLive ? "#fe2c55" : "";
      toggleLiveBtn.style.color = isLive ? "#ffffff" : "";
    }

    const p = st.params || {};
    if (headlineIn && document.activeElement !== headlineIn) headlineIn.value = p.headline || "";
    if (goalIn && document.activeElement !== goalIn) goalIn.value = String(p.targetGoal || 10);
    if (skuIdxIn && document.activeElement !== skuIdxIn) skuIdxIn.value = String(p.targetSkuIndex || "1");
    if (completeActSel && document.activeElement !== completeActSel) completeActSel.value = p.onCompleteAction || "flash_pinned";
    if (gravityCheck) gravityCheck.checked = Boolean(p.gravityDrift);

    if (abRowEl) abRowEl.style.display = gid === "tug_of_war" || gid === "ice_melt" ? "grid" : "none";
    if (optAIn && document.activeElement !== optAIn) optAIn.value = p.optionA || "";
    if (optBIn && document.activeElement !== optBIn) optBIn.value = p.optionB || "";

    if (sprintRowEl) sprintRowEl.style.display = gid === "spec_sprint" ? "grid" : "none";
    if (specKwIn && document.activeElement !== specKwIn) specKwIn.value = p.specKeyword || "24";
    if (specDispIn && document.activeElement !== specDispIn) specDispIn.value = p.specDisplay || "24 HOURS";

    // Perimeter sliders
    if (perimWRange && document.activeElement !== perimWRange) perimWRange.value = String(Math.round(st.box.w));
    if (perimWVal) perimWVal.textContent = `${Math.round(st.box.w)}px`;
    if (perimHRange && document.activeElement !== perimHRange) perimHRange.value = String(Math.round(st.box.h));
    if (perimHVal) perimHVal.textContent = `${Math.round(st.box.h)}px`;

    const pStyle = games.getPerimeterStyle();
    if (frameStyleSel && document.activeElement !== frameStyleSel) frameStyleSel.value = pStyle.frameStyle || "glass";
    if (bgOpacityRange && document.activeElement !== bgOpacityRange) bgOpacityRange.value = String(pStyle.backdropOpacity ?? 78);
    if (bgOpacityVal) bgOpacityVal.textContent = `${pStyle.backdropOpacity ?? 78}%`;
    if (safeClampCheck) safeClampCheck.checked = games.getSafeZoneClamp();

    if (sfxPresetSel && document.activeElement !== sfxPresetSel) {
      sfxPresetSel.value = p.sfxPreset || (sfx ? sfx.getPreset() : "warm_fanfare");
    }

    if (statusLineEl) {
      if (gid === "tug_of_war") {
        statusLineEl.textContent = `${isLive ? "LIVE" : "Staged"} • A: ${p.votesA || 0} vs B: ${p.votesB || 0} (Win Margin: ${p.targetGoal})`;
      } else {
        const pct = Math.min(100, Math.round(((Number(p.currentVal) || 0) / Math.max(1, Number(p.targetGoal) || 1)) * 100));
        statusLineEl.textContent = `${isLive ? "LIVE" : "Staged"} • ${Math.round(p.currentVal || 0)} / ${p.targetGoal} ${spec.metricLabel} (${pct}%)`;
      }
    }
  }

  if (gameSelectEl) {
    gameSelectEl.addEventListener("change", () => {
      const next = gameSelectEl.value;
      games.setStagedGameId(next);
      syncGameInspectorUI();
      if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
    });
  }

  // Tactile MIDI Game Pads: Click body = Stage | Click LIVE pill / Double-click / Alt+1..7 = Toggle On Air
  document.querySelectorAll("[data-game-pad]").forEach((pad) => {
    pad.addEventListener("click", (e) => {
      if (e.target.closest("[data-toggle-game-pad]")) return;
      const gid = pad.getAttribute("data-game-pad");
      games.setStagedGameId(gid);
      syncGameInspectorUI();
      if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
    });
    pad.addEventListener("dblclick", (e) => {
      if (e.target.closest("[data-toggle-game-pad]")) return;
      const gid = pad.getAttribute("data-game-pad");
      games.setStagedGameId(gid);
      games.toggleGame(gid);
      syncGameInspectorUI();
      if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
    });
  });

  document.querySelectorAll("[data-toggle-game-pad]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const gid = btn.getAttribute("data-toggle-game-pad");
      games.setStagedGameId(gid);
      games.toggleGame(gid);
      syncGameInspectorUI();
      if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
    });
  });

  window.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    if (tag === "input" || tag === "textarea" || tag === "select" || (e.target && e.target.isContentEditable)) return;
    if (!e.altKey || e.ctrlKey || e.metaKey) return;
    const m = String(e.code || "").match(/^(?:Digit|Numpad)([1-7])$/);
    if (!m) return;
    const entry = GAME_PAD_ORDER[parseInt(m[1], 10) - 1];
    if (!entry) return;
    e.preventDefault();
    games.setStagedGameId(entry.id);
    games.toggleGame(entry.id);
    syncGameInspectorUI();
  });

  if (skinSelectEl) {
    skinSelectEl.addEventListener("change", () => {
      games.setGameSkin(games.getStagedGameId(), skinSelectEl.value);
      if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
    });
  }

  if (toggleLiveBtn) {
    toggleLiveBtn.addEventListener("click", () => {
      games.toggleGame(games.getStagedGameId());
      if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
    });
  }
  if (burstBtn) burstBtn.addEventListener("click", () => games.triggerManualBurst(0.25));
  if (resetBtn) resetBtn.addEventListener("click", () => games.resetGameProgress(games.getStagedGameId()));

  function pushParamPatch(patch) {
    games.updateGameParams(games.getStagedGameId(), patch);
    if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
  }

  if (headlineIn) headlineIn.addEventListener("change", () => pushParamPatch({ headline: headlineIn.value }));
  if (goalIn) goalIn.addEventListener("input", () => pushParamPatch({ targetGoal: Math.max(1, parseInt(goalIn.value, 10) || 10) }));
  if (skuIdxIn) skuIdxIn.addEventListener("input", () => pushParamPatch({ targetSkuIndex: skuIdxIn.value.replace(/[^0-9]/g, "") || "1" }));
  if (completeActSel) completeActSel.addEventListener("change", () => pushParamPatch({ onCompleteAction: completeActSel.value }));
  if (gravityCheck) gravityCheck.addEventListener("change", () => pushParamPatch({ gravityDrift: gravityCheck.checked }));
  if (optAIn) optAIn.addEventListener("change", () => pushParamPatch({ optionA: optAIn.value }));
  if (optBIn) optBIn.addEventListener("change", () => pushParamPatch({ optionB: optBIn.value }));
  if (specKwIn) specKwIn.addEventListener("input", () => pushParamPatch({ specKeyword: specKwIn.value.trim() || "24" }));
  if (specDispIn) specDispIn.addEventListener("change", () => pushParamPatch({ specDisplay: specDispIn.value }));

  // Perimeter Controls
  if (perimWRange) {
    perimWRange.addEventListener("input", () => {
      games.setGamePerimeterBox(games.getStagedGameId(), { w: Number(perimWRange.value) });
      if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
    });
  }
  if (perimHRange) {
    perimHRange.addEventListener("input", () => {
      games.setGamePerimeterBox(games.getStagedGameId(), { h: Number(perimHRange.value) });
      if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
    });
  }
  if (frameStyleSel) {
    frameStyleSel.addEventListener("change", () => {
      games.setPerimeterStyle({ frameStyle: frameStyleSel.value });
      if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
    });
  }
  if (bgOpacityRange) {
    bgOpacityRange.addEventListener("input", () => {
      games.setPerimeterStyle({ backdropOpacity: Number(bgOpacityRange.value) });
      if (bgOpacityVal) bgOpacityVal.textContent = `${bgOpacityRange.value}%`;
      if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
    });
  }
  if (safeClampCheck) {
    safeClampCheck.addEventListener("change", () => {
      games.setSafeZoneClamp(safeClampCheck.checked);
      if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
    });
  }
  if (resetPerimBtn) {
    resetPerimBtn.addEventListener("click", () => {
      games.resetGamePerimeterBox(games.getStagedGameId());
      if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
    });
  }

  // Celebratory SFX Controls
  if (sfxPresetSel && sfx) {
    sfxPresetSel.addEventListener("change", () => {
      sfx.setPreset(sfxPresetSel.value);
      pushParamPatch({ sfxPreset: sfxPresetSel.value });
    });
  }
  if (sfxVolRange && sfx) {
    sfxVolRange.addEventListener("input", () => {
      const v = Number(sfxVolRange.value);
      sfx.setVolume(v);
      if (sfxVolVal) sfxVolVal.textContent = `${v}%`;
    });
  }
  if (sfxTicksCheck && sfx) {
    sfxTicksCheck.addEventListener("change", () => sfx.setMilestoneTicks(sfxTicksCheck.checked));
  }
  if (sfxTestBtn && sfx) {
    sfxTestBtn.addEventListener("click", () => {
      sfx.playFinale(sfxPresetSel ? sfxPresetSel.value : "warm_fanfare");
    });
  }

  games.onChange(syncGameInspectorUI);
  syncGameInspectorUI();

  // --------------------------------------------------------------------------
  // 2. SHOP SESSION QOL (SKU SEARCH, 1-CLICK RE-PIN, AUTO RE-PIN, COUPON, GIVEAWAY)
  // --------------------------------------------------------------------------
  const bagSearchIn = document.getElementById("shopBagSearchInput");
  const autoRepinSel = document.getElementById("shopAutoRepinSelect");
  const quickRepinBtn = document.getElementById("shopQuickRepinBtn");
  const quickCouponBtn = document.getElementById("shopQuickCouponBtn");
  const quickGiveawayBtn = document.getElementById("shopQuickGiveawayBtn");
  const shopActionToastEl = document.getElementById("shopQolStatusNote");

  function showShopToast(msg) {
    if (!shopActionToastEl) return;
    shopActionToastEl.textContent = msg;
    shopActionToastEl.style.display = "block";
    clearTimeout(shopActionToastEl.__t);
    shopActionToastEl.__t = setTimeout(() => { shopActionToastEl.style.display = "none"; }, 3800);
  }

  if (bagSearchIn) {
    bagSearchIn.addEventListener("input", () => {
      const q = bagSearchIn.value.trim().toLowerCase();
      document.querySelectorAll("#shopBagList .shop-sku-row").forEach((row) => {
        const txt = (row.textContent || "").toLowerCase();
        row.style.display = !q || txt.includes(q) ? "flex" : "none";
      });
    });
  }

  if (autoRepinSel) {
    autoRepinSel.addEventListener("change", async () => {
      const mode = autoRepinSel.value;
      await fetch(`${baseHost}/live-telemetry/auto-repin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode })
      }).catch(() => {});
      showShopToast(
        mode === "keepalive_3m"
          ? "Auto Re-Pin Keep-Alive active (every 3m)"
          : mode === "rotate_4m"
          ? "Hero #01 <-> #02 Rotation active (every 4m)"
          : "Auto Re-Pin turned off"
      );
    });
  }

  async function runQuickShopConsoleAction(action) {
    try {
      const r = await fetch(`${baseHost}/live-telemetry/shop-action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action })
      });
      const d = await r.json();
      if (d && d.note) showShopToast(d.note);
    } catch (e) {}
  }

  if (quickRepinBtn) quickRepinBtn.addEventListener("click", () => runQuickShopConsoleAction("repin"));
  if (quickCouponBtn) quickCouponBtn.addEventListener("click", () => runQuickShopConsoleAction("coupon"));
  if (quickGiveawayBtn) quickGiveawayBtn.addEventListener("click", () => runQuickShopConsoleAction("giveaway"));

  // --------------------------------------------------------------------------
  // 3. ISOLATED HOST-ONLY EARBUD TTS DRAWER & GROWTH CO-PILOT CARD
  // --------------------------------------------------------------------------
  const earbudToggleBtn = document.getElementById("earbudTtsToggleBtn");
  const earbudDrawer = document.getElementById("earbudTtsDrawer");
  const earbudEnableCheck = document.getElementById("earbudTtsEnableCheck");
  const earbudDeviceSel = document.getElementById("earbudDeviceSelect");
  const earbudTestBtn = document.getElementById("earbudTtsTestBtn");

  async function populateEarbudDevices() {
    if (!tts || !earbudDeviceSel) return;
    const list = await tts.listOutputDevices();
    earbudDeviceSel.innerHTML =
      `<option value="default">Default Headphones / Output</option>` +
      list
        .filter((d) => d.deviceId !== "default")
        .map((d) => `<option value="${d.deviceId}">${d.label}</option>`)
        .join("");
  }

  if (earbudToggleBtn && earbudDrawer) {
    earbudToggleBtn.addEventListener("click", () => {
      const open = earbudDrawer.style.display !== "none";
      earbudDrawer.style.display = open ? "none" : "flex";
      if (!open) populateEarbudDevices();
    });
  }
  if (earbudEnableCheck && tts) {
    earbudEnableCheck.addEventListener("change", () => {
      tts.setEnabled(earbudEnableCheck.checked);
      if (earbudToggleBtn) earbudToggleBtn.classList.toggle("active", earbudEnableCheck.checked);
    });
  }
  if (earbudDeviceSel && tts) {
    earbudDeviceSel.addEventListener("change", () => tts.setOutputDevice(earbudDeviceSel.value));
  }
  if (earbudTestBtn && tts) {
    earbudTestBtn.addEventListener("click", () => {
      tts.speak("Earbud monitor active. Only you can hear buyer questions here.", true);
    });
  }

  // LIVE Growth Co-Pilot Card
  const copilotCard = document.getElementById("copilotSuggestCard");
  const copilotTagEl = document.getElementById("copilotMetricTag");
  const copilotTitleEl = document.getElementById("copilotSuggestTitle");
  const copilotReasonEl = document.getElementById("copilotSuggestReason");
  const copilotLaunchBtn = document.getElementById("copilotLaunchBtn");
  const copilotDismissBtn = document.getElementById("copilotDismissBtn");
  const copilotToggleBtn = document.getElementById("copilotMasterToggleBtn");

  function renderCopilotCard(sug) {
    if (!copilotCard) return;
    if (!sug || !sug.title) {
      copilotCard.style.display = "none";
      return;
    }
    copilotCard.style.display = "flex";
    if (copilotTagEl) copilotTagEl.textContent = sug.metricTag || "Suggested Event";
    if (copilotTitleEl) copilotTitleEl.textContent = sug.title;
    if (copilotReasonEl) copilotReasonEl.textContent = sug.reason || "";
  }

  if (copilot) {
    copilot.onChange(renderCopilotCard);
    if (copilotLaunchBtn) copilotLaunchBtn.addEventListener("click", () => copilot.launchActive());
    if (copilotDismissBtn) copilotDismissBtn.addEventListener("click", () => copilot.dismissActive());
    if (copilotToggleBtn) {
      copilotToggleBtn.classList.toggle("active", copilot.isEnabled());
      copilotToggleBtn.addEventListener("click", () => {
        const next = !copilot.isEnabled();
        copilot.setEnabled(next);
        copilotToggleBtn.classList.toggle("active", next);
      });
    }
  }

  // --------------------------------------------------------------------------
  // 4. HARDWARE STREAM DECK, WEB MIDI ("MIDI LEARN") & PHONE TOUCH DECK MODAL
  // --------------------------------------------------------------------------
  const openDeckBtn = document.getElementById("openDeckControllerModalBtn");
  const deckModal = document.getElementById("deckControllerModal");
  const closeDeckBtn = document.getElementById("closeDeckModalBtn");
  const deckQrWrap = document.getElementById("deckTouchQrWrap");
  const deckPinText = document.getElementById("deckTouchPinVal");
  const deckUrlLink = document.getElementById("deckTouchUrlLink");
  const globalHkCheck = document.getElementById("deckGlobalHotkeysCheck");
  const streamDeckUrlList = document.getElementById("streamDeckUrlTable");
  const midiStatusEl = document.getElementById("midiDevicesStatusText");
  const midiLearnActionSel = document.getElementById("midiLearnTargetSelect");
  const midiLearnArmBtn = document.getElementById("midiLearnArmBtn");
  const midiClearBtn = document.getElementById("midiClearMappingsBtn");

  const STREAM_DECK_PRESET_URLS = [
    { name: "Scene 1: Host Cam", path: "/scene/s1" },
    { name: "Scene 2: Macro Cam", path: "/scene/s2" },
    { name: "Re-Pin Active SKU", path: "/shop/repin" },
    { name: "Flash Active SKU", path: "/shop/flash_active" },
    { name: "Auction: HUD On/Off", path: "/auction/toggle_hud" },
    { name: "Auction: Bid +1x", path: "/auction/bid_step" },
    { name: "Auction: Hammer SOLD", path: "/auction/sold" },
    { name: "Auction: Next Lot #", path: "/auction/next_lot" },
    { name: "Like-Climber Game", path: "/game/climber_game" },
    { name: "Share-Filler Game", path: "/game/filler_game" },
    { name: "Launch Co-Pilot Fix", path: "/copilot/launch" },
    { name: "Clip Last 30s", path: "/transport/clip30" }
  ];

  async function openHardwareDeckModal() {
    if (!deckModal) return;
    deckModal.style.display = "flex";
    try {
      const r = await fetch(`${baseHost}/api/deck/qr`);
      const d = await r.json();
      if (d && d.ok) {
        if (deckQrWrap) deckQrWrap.innerHTML = d.qrSvg || "";
        if (deckPinText) deckPinText.textContent = `PIN: ${d.pin}`;
        if (deckUrlLink) {
          deckUrlLink.textContent = d.url;
          deckUrlLink.href = d.url;
        }
        if (globalHkCheck && d.globalHotkeys) {
          globalHkCheck.checked = Boolean(d.globalHotkeys.enabled);
        }
        if (streamDeckUrlList) {
          const apiBase = d.localApiBase || `${window.location.origin}/api/deck/action`;
          streamDeckUrlList.innerHTML = STREAM_DECK_PRESET_URLS.map((item) => {
            const full = `${apiBase}${item.path}`;
            return `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:6px 8px;background:#090d16;border:1px solid rgba(255,255,255,0.1);border-radius:6px;">
                <div style="min-width:0;">
                  <div style="font-size:13px;font-weight:700;color:#f8fafc;">${item.name}</div>
                  <div style="font-size:12px;color:#cbd5e1;font-family:monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${full}</div>
                </div>
                <button type="button" class="seg-mini-btn" data-copy-sd-url="${full}" style="padding:4px 9px;min-height:28px;font-size:12px;flex-shrink:0;">Copy</button>
              </div>
            `;
          }).join("");
        }
      }
    } catch (e) {}
    syncMidiStatusUI();
  }

  function syncMidiStatusUI() {
    if (!hwDeck || !midiStatusEl) return;
    const devs = hwDeck.getConnectedMidiDevices();
    const mappings = hwDeck.getMidiMappings();
    const boundCnt = Object.keys(mappings.notes || {}).length + Object.keys(mappings.ccs || {}).length;
    const armed = hwDeck.getMidiLearnTarget();
    if (armed) {
      midiStatusEl.textContent = `Listening: Press any MIDI pad or turn a knob for "${armed.label}"...`;
      midiStatusEl.style.color = "#25f4ee";
      if (midiLearnArmBtn) midiLearnArmBtn.textContent = "Cancel Learn";
    } else {
      midiStatusEl.textContent = devs.length > 0
        ? `${devs.map((d) => d.name).join(", ")} • ${boundCnt} bound`
        : `Ready for USB/Bluetooth MIDI (${boundCnt} mappings saved)`;
      midiStatusEl.style.color = "#94a3b8";
      if (midiLearnArmBtn) midiLearnArmBtn.textContent = "MIDI Learn";
    }
  }

  if (openDeckBtn) openDeckBtn.addEventListener("click", openHardwareDeckModal);
  if (closeDeckBtn && deckModal) closeDeckBtn.addEventListener("click", () => { deckModal.style.display = "none"; });

  if (streamDeckUrlList) {
    streamDeckUrlList.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-copy-sd-url]");
      if (!btn) return;
      const u = btn.getAttribute("data-copy-sd-url");
      if (navigator.clipboard && u) navigator.clipboard.writeText(u).catch(() => {});
      btn.textContent = "Copied";
      setTimeout(() => { btn.textContent = "Copy"; }, 1400);
    });
  }

  if (globalHkCheck) {
    globalHkCheck.addEventListener("change", () => {
      fetch(`${baseHost}/api/deck/global-hotkeys`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: globalHkCheck.checked })
      }).catch(() => {});
    });
  }

  if (midiLearnArmBtn && hwDeck && midiLearnActionSel) {
    midiLearnArmBtn.addEventListener("click", async () => {
      if (midiLearnArmBtn.disabled) return;
      midiLearnArmBtn.disabled = true;
      try {
        await hwDeck.initWebMidi();
        if (hwDeck.getMidiLearnTarget()) {
          hwDeck.armMidiLearn(null);
          return;
        }
        const raw = midiLearnActionSel.value;
        const [category, target] = raw.split("::");
        const opt = midiLearnActionSel.options[midiLearnActionSel.selectedIndex];
        hwDeck.armMidiLearn({
          category,
          target,
          label: opt ? opt.textContent : raw,
          isCc: category === "fader"
        });
      } finally {
        midiLearnArmBtn.disabled = false;
      }
    });
  }
  if (midiClearBtn && hwDeck) {
    midiClearBtn.addEventListener("click", () => {
      if (!window.confirm("Clear all learned USB/Bluetooth MIDI mappings?")) return;
      hwDeck.clearMidiMappings();
    });
  }
  if (hwDeck) hwDeck.onChange(syncMidiStatusUI);
})();
