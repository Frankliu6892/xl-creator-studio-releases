// ============================================================================
// XL CREATOR STUDIO v3.4 — HARDWARE CONTROLLER & TOUCH DECK BRIDGE
// Elgato Stream Deck / Companion Webhooks • Web MIDI ("MIDI Learn") • Phone/Tablet Deck
// ============================================================================
(function initXlV34HardwareAndMidiDeck() {
  const baseHost = window.location.origin;

  let midiAccess = null;
  let connectedMidiInputs = [];
  let midiLearnTarget = null; // { category, target, label, isCc }
  let midiMappings = {
    notes: {}, // e.g. "144:36": { category: "scene", target: "s1", label: "1: Host Cam" }
    ccs: {}    // e.g. "176:1":  { category: "fader", target: "game_scale", label: "Game Size" }
  };
  const deckListeners = new Set();

  function notifyDeckListeners() {
    deckListeners.forEach((fn) => {
      try { fn(); } catch (e) {}
    });
  }

  // Execute unified Studio action from Stream Deck HTTP API, Global Hotkeys, Hardware MIDI, or Phone/Tablet Touch Deck
  function executeIncomingDeckCommand(cmd = {}) {
    const cat = String(cmd.category || "").toLowerCase();
    const tgt = String(cmd.target || "").trim();
    const val = cmd.value !== undefined ? Number(cmd.value) : undefined;
    const v2 = window.xlStudioV2;
    const v3 = window.xlStudioV3;
    const games = window.xlLiveGames;
    const copilot = window.xlGrowthCopilot;

    if (cat === "scene") {
      if (v3 && typeof v3.activateSceneSlot === "function") {
        v3.activateSceneSlot(tgt);
      }
    } else if (cat === "widget") {
      const wId = tgt.replace(/^toggle[_:/]?/i, "");
      if (v2 && typeof v2.setWidgetActive === "function") {
        const cur = typeof v2.getActiveWidgets === "function" ? v2.getActiveWidgets() : [];
        v2.setWidgetActive(wId, !cur.includes(wId));
      }
    } else if (cat === "game") {
      if (!games) return;
      if (tgt === "burst") {
        games.triggerManualBurst(0.25);
      } else if (tgt === "reset") {
        games.resetGameProgress();
      } else if (tgt === "stop" || tgt === "off") {
        games.setActiveGame("", false);
      } else {
        const cleanGid = tgt.replace(/^toggle[_:/]?/i, "");
        games.toggleGame(cleanGid);
      }
    } else if (cat === "shop") {
      // Server already relays LIVE Manager DOM action; sync local Studio highlight/timer widgets too
      if (tgt === "flash_active" || tgt.startsWith("flash")) {
        if (v2 && typeof v2.setWidgetActive === "function") v2.setWidgetActive("flash_timer", true);
      } else if (tgt === "repin" || tgt.startsWith("pin")) {
        if (v2 && typeof v2.setWidgetActive === "function") v2.setWidgetActive("spotlight", true);
      }
    } else if (cat === "copilot") {
      if (!copilot) return;
      if (tgt === "dismiss") copilot.dismissActive();
      else copilot.launchActive();
    } else if (cat === "auction") {
      if (cmd.source === "midi" && window.xlAuctionSuite && typeof window.xlAuctionSuite.triggerDeckPad === "function") {
        window.xlAuctionSuite.triggerDeckPad(tgt);
      }
    } else if (cat === "transport") {
      if (tgt === "clip30") {
        const clipBtn = document.getElementById("clipLast30Btn");
        if (clipBtn && !clipBtn.disabled) clipBtn.click();
      } else if (tgt === "loop" || tgt === "loop_toggle") {
        const loopBtn = document.getElementById("rightLoopToggleBtn") || document.getElementById("bottomLoopToggleBtn");
        if (loopBtn) loopBtn.click();
      }
    } else if (cat === "fader" && Number.isFinite(val)) {
      if (tgt === "game_scale") {
        const pct = Math.max(55, Math.min(160, Math.round(val)));
        const advS = document.getElementById("advWidgetScaleRange");
        if (advS) {
          advS.value = String(pct);
          advS.dispatchEvent(new Event("input", { bubbles: true }));
        }
        if (games && games.getActiveGameId()) {
          const gid = games.getActiveGameId();
          const def = games.catalog[gid]?.defaultBox || { w: 180, h: 240 };
          const factor = pct / 100;
          games.setGamePerimeterBox(gid, {
            w: Math.round(def.w * factor),
            h: Math.round(def.h * factor)
          });
        }
      } else if (tgt === "prompter_speed") {
        const clampedVal = Math.max(0, Math.min(100, Math.round(val)));
        const spEl = document.getElementById("scrollSpeedRange");
        if (spEl) {
          spEl.value = String(clampedVal);
          spEl.dispatchEvent(new Event("input", { bubbles: true }));
        }
        const wpmSel = document.getElementById("wpmSelect");
        if (wpmSel) {
          wpmSel.value = clampedVal < 34 ? "1.15" : clampedVal > 67 ? "0.85" : "1.0";
          wpmSel.dispatchEvent(new Event("change", { bubbles: true }));
        }
      } else if (tgt === "music_level") {
        const normVol = Math.max(0, Math.min(1, val / 100));
        window.xlMusicVolumeScale = normVol;
        if (window.xlMusicLocalMonitorGain) {
          const mSel = document.getElementById("liveMusicSourceSelect");
          window.xlMusicLocalMonitorGain.gain.value =
            mSel && mSel.value === "pc_loopback" ? 0.0 : Number((normVol * 0.95).toFixed(3));
        }
        const mSel = document.getElementById("liveMusicSourceSelect");
        if (mSel && mSel.value === "spotify_native") {
          fetch(`${baseHost}/api/music/prefs`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ baseVolume: normVol })
          }).catch(() => {});
        } else if (mSel && val <= 2 && mSel.value !== "off") {
          mSel.value = "off";
          mSel.dispatchEvent(new Event("change", { bubbles: true }));
        } else if (mSel && val > 5 && mSel.value === "off") {
          mSel.value = "lofi_warm";
          mSel.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }
    }

    setTimeout(pushStudioTallySnapshot, 40);
  }

  // Periodic & Event-Driven Tally Sync -> Server -> Phone/Tablet Touch Deck
  let lastTallySig = "";
  function pushStudioTallySnapshot() {
    try {
      const actSceneEl = document.querySelector("[data-scene-slot].active");
      const activeScene = (actSceneEl && actSceneEl.getAttribute("data-scene-slot")) || "s1";
      const activeWidgets =
        window.xlStudioV2 && typeof window.xlStudioV2.getActiveWidgets === "function"
          ? window.xlStudioV2.getActiveWidgets()
          : [];
      const activeGame =
        window.xlLiveGames && typeof window.xlLiveGames.getActiveGameId === "function"
          ? window.xlLiveGames.getActiveGameId()
          : "";
      const copilotSuggestion =
        window.xlGrowthCopilot && typeof window.xlGrowthCopilot.getActiveSuggestion === "function"
          ? window.xlGrowthCopilot.getActiveSuggestion()
          : null;

      const payload = { activeScene, activeWidgets, activeGame, copilotSuggestion };
      const sig = JSON.stringify(payload);
      if (sig === lastTallySig) return;
      lastTallySig = sig;

      fetch(`${baseHost}/api/deck/tally`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: sig
      }).catch(() => {});
    } catch (e) {}
  }

  setInterval(pushStudioTallySnapshot, 900);

  // Web MIDI API Hardware Discovery & "MIDI Learn" Handler
  function handleRawMidiBytes(data) {
    if (!data || data.length < 2) return false;
    const status = data[0];
    const cmdNibble = status & 0xf0;
    const channel = status & 0x0f;
    const d1 = data[1];
    const d2 = data.length > 2 ? data[2] : 0;

    // Note On (0x90 with velocity > 0)
    if (cmdNibble === 0x90 && d2 > 0) {
      const noteKey = `${channel}:${d1}`;
      if (midiLearnTarget && !midiLearnTarget.isCc) {
        midiMappings.notes[noteKey] = {
          category: midiLearnTarget.category,
          target: midiLearnTarget.target,
          label: midiLearnTarget.label || `${midiLearnTarget.category}:${midiLearnTarget.target}`
        };
        midiLearnTarget = null;
        persistMidiMappings();
        notifyDeckListeners();
        return true;
      }
      const bound = midiMappings.notes[noteKey];
      if (bound) {
        fetch(`${baseHost}/api/deck/trigger`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ category: bound.category, target: bound.target, source: "web_midi" })
        }).catch(() => executeIncomingDeckCommand(bound));
        return true;
      }
    }

    // Continuous Controller Knob / Fader (0xB0)
    if (cmdNibble === 0xb0) {
      const ccKey = `${channel}:${d1}`;
      if (midiLearnTarget && midiLearnTarget.isCc) {
        midiMappings.ccs[ccKey] = {
          category: "fader",
          target: midiLearnTarget.target,
          label: midiLearnTarget.label || midiLearnTarget.target
        };
        midiLearnTarget = null;
        persistMidiMappings();
        notifyDeckListeners();
        return true;
      }
      const boundCc = midiMappings.ccs[ccKey];
      if (boundCc) {
        const scaledPct = boundCc.target === "game_scale"
          ? Math.round(55 + (d2 / 127) * 105)
          : Math.round((d2 / 127) * 100);
        executeIncomingDeckCommand({ category: "fader", target: boundCc.target, value: scaledPct, source: "web_midi_cc" });
        return true;
      }
    }
    return false;
  }

  function bindMidiInputs() {
    if (!midiAccess) return;
    connectedMidiInputs = [];
    midiAccess.inputs.forEach((input) => {
      connectedMidiInputs.push({ id: input.id, name: input.name || "USB MIDI Controller" });
      input.onmidimessage = (ev) => handleRawMidiBytes(ev.data);
    });
    notifyDeckListeners();
  }

  async function initWebMidi() {
    if (!navigator.requestMIDIAccess) return [];
    try {
      midiAccess = await navigator.requestMIDIAccess({ sysex: false });
      midiAccess.onstatechange = bindMidiInputs;
      bindMidiInputs();
      return connectedMidiInputs;
    } catch (e) {
      return [];
    }
  }

  function persistMidiMappings() {
    fetch(`${baseHost}/api/deck/layout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ midiMappings })
    }).catch(() => {});
  }

  // Hydrate saved MIDI mappings + subscribe to SSE deck_command stream
  fetch(`${baseHost}/api/deck/state`)
    .then((r) => r.json())
    .then((d) => {
      if (d && d.deck && d.deck.midiMappings) {
        midiMappings = {
          notes: d.deck.midiMappings.notes || {},
          ccs: d.deck.midiMappings.ccs || {}
        };
        notifyDeckListeners();
      }
    })
    .catch(() => {});

  try {
    const es = typeof window.xlGetStudioEventSource === "function"
      ? window.xlGetStudioEventSource()
      : new EventSource(`${baseHost}/events/stream`);
    if (es) {
      es.addEventListener("deck_command", (ev) => {
        try {
          const cmd = JSON.parse(ev.data || "{}");
          executeIncomingDeckCommand(cmd);
        } catch (e) {}
      });
    }
  } catch (e) {}

  initWebMidi();

  window.xlHardwareDeck = {
    initWebMidi,
    getConnectedMidiDevices: () => [...connectedMidiInputs],
    getMidiMappings: () => JSON.parse(JSON.stringify(midiMappings)),
    clearMidiMappings: () => {
      midiMappings = { notes: {}, ccs: {} };
      midiLearnTarget = null;
      persistMidiMappings();
      notifyDeckListeners();
    },
    armMidiLearn: (spec) => {
      midiLearnTarget = spec ? { ...spec } : null;
      notifyDeckListeners();
    },
    getMidiLearnTarget: () => (midiLearnTarget ? { ...midiLearnTarget } : null),
    simulateMidiMessage: (bytes) => handleRawMidiBytes(bytes),
    executeCommand: executeIncomingDeckCommand,
    onChange: (fn) => {
      deckListeners.add(fn);
      return () => deckListeners.delete(fn);
    }
  };
})();
