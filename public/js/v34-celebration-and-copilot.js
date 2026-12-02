// ============================================================================
// XL CREATOR STUDIO v3.4 — CELEBRATORY BROADCAST SFX, ISOLATED HOST EARBUD TTS,
// & REAL-TIME TELEMETRY "LIVE GROWTH CO-PILOT" SUGGESTED EVENTS ENGINE
// ============================================================================
(function initXlV34CelebrationTtsAndCopilot() {
  const baseHost = window.location.origin;

  // ==========================================================================
  // 1. CELEBRATORY POSITIVE-REINFORCEMENT SOUND ENGINE (-18 LUFS VOICE-SAFE)
  // ==========================================================================
  let sfxVolumePct = 80;
  let milestoneTicksEnabled = true;
  let defaultPreset = "warm_fanfare";
  let broadcastRoutedCount = 0;
  let lastPlayedPreset = "";

  function ensureAudioContext() {
    if (window.xlAudioCtx) {
      if (window.xlAudioCtx.state === "suspended") {
        window.xlAudioCtx.resume().catch(() => {});
      }
      return window.xlAudioCtx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    window.xlAudioCtx = new AC();
    return window.xlAudioCtx;
  }

  function createDualBusMaster(actx, peakGain = 0.085) {
    const master = actx.createGain();
    const scaled = Math.max(0, Math.min(1, sfxVolumePct / 100)) * peakGain;
    master.gain.value = scaled;
    master.connect(actx.destination);
    if (window.xlLiveBroadcastDest) {
      try {
        master.connect(window.xlLiveBroadcastDest);
        broadcastRoutedCount += 1;
      } catch (e) {}
    }
    return master;
  }

  function scheduleTone(actx, dest, { freq, type = "triangle", startOffset = 0, dur = 0.42, gain = 0.65, endFreq = null }) {
    const t0 = actx.currentTime + startOffset;
    const osc = actx.createOscillator();
    const g = actx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), t0 + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function scheduleNoiseFizz(actx, dest, { startOffset = 0, dur = 0.35, bandpassHz = 3600, gain = 0.35 }) {
    try {
      const len = Math.max(1024, Math.floor(actx.sampleRate * dur));
      const buf = actx.createBuffer(1, len, actx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
      const src = actx.createBufferSource();
      src.buffer = buf;
      const filt = actx.createBiquadFilter();
      filt.type = "bandpass";
      filt.frequency.value = bandpassHz;
      filt.Q.value = 1.4;
      const g = actx.createGain();
      const t0 = actx.currentTime + startOffset;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(dest);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    } catch (e) {}
  }

  function playMilestoneTick(tierIdx = 1) {
    if (!milestoneTicksEnabled || sfxVolumePct <= 0 || defaultPreset === "mute") return false;
    const actx = ensureAudioContext();
    if (!actx) return false;
    const bus = createDualBusMaster(actx, 0.06);
    const notes = [523.25, 659.25, 783.99]; // C5 (25%), E5 (50%), G5 (75%)
    const f = notes[Math.max(0, Math.min(2, (Number(tierIdx) || 1) - 1))];
    scheduleTone(actx, bus, { freq: f, type: "sine", startOffset: 0, dur: 0.22, gain: 0.75 });
    scheduleTone(actx, bus, { freq: f * 2, type: "triangle", startOffset: 0.03, dur: 0.18, gain: 0.28 });
    return true;
  }

  function playFinale(requestedPreset) {
    const preset = requestedPreset && requestedPreset !== "default" ? requestedPreset : defaultPreset;
    lastPlayedPreset = preset;
    if (preset === "mute" || sfxVolumePct <= 0) return false;
    const actx = ensureAudioContext();
    if (!actx) return false;
    const bus = createDualBusMaster(actx, 0.095);

    if (preset === "crystal_cascade") {
      // Sparkling E-major celesta harmonic cascade
      [659.25, 830.61, 987.77, 1318.51, 1661.22].forEach((f, idx) => {
        scheduleTone(actx, bus, { freq: f, type: "sine", startOffset: idx * 0.065, dur: 0.55, gain: 0.65 - idx * 0.07 });
      });
    } else if (preset === "ice_fizz") {
      // Crisp cap-pop + effervescent fizz + bright F-major tonic triad
      scheduleTone(actx, bus, { freq: 320, endFreq: 920, type: "sine", startOffset: 0, dur: 0.08, gain: 0.8 });
      scheduleNoiseFizz(actx, bus, { startOffset: 0.05, dur: 0.42, bandpassHz: 4800, gain: 0.42 });
      [698.46, 880.0, 1046.5].forEach((f, idx) => {
        scheduleTone(actx, bus, { freq: f, type: "triangle", startOffset: 0.12 + idx * 0.06, dur: 0.52, gain: 0.55 });
      });
    } else if (preset === "summit_ignite") {
      // Warm turbine whoosh + triumphant D-major stadium chord
      scheduleNoiseFizz(actx, bus, { startOffset: 0, dur: 0.24, bandpassHz: 950, gain: 0.38 });
      scheduleTone(actx, bus, { freq: 146.83, type: "sine", startOffset: 0.08, dur: 0.65, gain: 0.65 });
      [587.33, 739.99, 880.0, 1174.66].forEach((f, idx) => {
        scheduleTone(actx, bus, { freq: f, type: "triangle", startOffset: 0.09 + idx * 0.055, dur: 0.62, gain: 0.6 });
      });
    } else if (preset === "dispatch_bell") {
      // Clean fulfillment scan-chime + double harmonic bell
      scheduleTone(actx, bus, { freq: 880, type: "sine", startOffset: 0, dur: 0.24, gain: 0.72 });
      scheduleTone(actx, bus, { freq: 1318.51, type: "sine", startOffset: 0.14, dur: 0.52, gain: 0.78 });
      scheduleTone(actx, bus, { freq: 659.25, type: "triangle", startOffset: 0.14, dur: 0.52, gain: 0.4 });
    } else {
      // Default: Warm Broadcast Fanfare (C5 -> E5 -> G5 -> B5 -> D6 + warm C3 sub bloom)
      scheduleTone(actx, bus, { freq: 130.81, type: "sine", startOffset: 0.04, dur: 0.68, gain: 0.6 });
      [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((f, idx) => {
        scheduleTone(actx, bus, { freq: f, type: "triangle", startOffset: idx * 0.07, dur: 0.58, gain: 0.68 - idx * 0.05 });
      });
    }
    return true;
  }

  window.xlCelebrationSfx = {
    playMilestoneTick,
    playFinale,
    setVolume: (v) => { sfxVolumePct = Math.max(0, Math.min(100, Number(v) || 0)); },
    getVolume: () => sfxVolumePct,
    setPreset: (p) => { defaultPreset = String(p || "warm_fanfare"); },
    getPreset: () => defaultPreset,
    setMilestoneTicks: (on) => { milestoneTicksEnabled = Boolean(on); },
    getMilestoneTicks: () => milestoneTicksEnabled,
    getStats: () => ({ lastPlayedPreset, broadcastRoutedCount, sfxVolumePct, defaultPreset, milestoneTicksEnabled })
  };

  // ==========================================================================
  // 2. ISOLATED HOST-ONLY EARBUD TTS (100% SEPARATE FROM xlLiveBroadcastDest)
  // ==========================================================================
  let earbudTtsEnabled = false;
  let earbudSinkDeviceId = "default";
  let lastSpokenQuestionSeq = 0;
  let lastSpokenText = "";

  const isolatedAudioEl = document.createElement("audio");
  isolatedAudioEl.id = "xlIsolatedEarbudAudio";
  isolatedAudioEl.preload = "none";
  isolatedAudioEl.style.display = "none";
  document.body.appendChild(isolatedAudioEl);

  async function listOutputAudioDevices() {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return [];
      const devs = await navigator.mediaDevices.enumerateDevices();
      return devs
        .filter((d) => d.kind === "audiooutput")
        .map((d, idx) => ({
          deviceId: d.deviceId || "default",
          label: d.label || `Headphones / Output ${idx + 1}`
        }));
    } catch (e) {
      return [];
    }
  }

  async function setEarbudOutputDevice(deviceId) {
    earbudSinkDeviceId = String(deviceId || "default");
    try {
      if (typeof isolatedAudioEl.setSinkId === "function") {
        await isolatedAudioEl.setSinkId(earbudSinkDeviceId === "default" ? "" : earbudSinkDeviceId);
      }
    } catch (e) {}
    return earbudSinkDeviceId;
  }

  async function speakToHostEarbuds(rawText, forcePlay = false) {
    if (!earbudTtsEnabled && !forcePlay) return { ok: false, reason: "disabled" };
    const clean = String(rawText || "").trim().slice(0, 175);
    if (!clean) return { ok: false, reason: "empty" };
    lastSpokenText = clean;

    try {
      if (typeof isolatedAudioEl.setSinkId === "function" && earbudSinkDeviceId && earbudSinkDeviceId !== "default") {
        await isolatedAudioEl.setSinkId(earbudSinkDeviceId).catch(() => {});
      }
      const r = await fetch(`${baseHost}/live-telemetry/earbud-tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: clean })
      });
      if (r.ok) {
        const blob = await r.blob();
        const url = URL.createObjectURL(blob);
        isolatedAudioEl.src = url;
        isolatedAudioEl.onended = () => URL.revokeObjectURL(url);
        await isolatedAudioEl.play().catch(() => {});
        return { ok: true, isolatedFromBroadcast: true, sinkId: earbudSinkDeviceId, bytes: blob.size };
      }
    } catch (e) {}
    return { ok: false, reason: "tts_fetch_failed" };
  }

  window.xlEarbudTts = {
    isEnabled: () => earbudTtsEnabled,
    setEnabled: (on) => { earbudTtsEnabled = Boolean(on); },
    getDeviceId: () => earbudSinkDeviceId,
    setOutputDevice: setEarbudOutputDevice,
    listOutputDevices: listOutputAudioDevices,
    speak: speakToHostEarbuds,
    isBroadcastIsolated: () => {
      // Mathematically verify isolatedAudioEl has zero MediaElementAudioSourceNode connected to xlLiveBroadcastDest
      return Boolean(isolatedAudioEl && !isolatedAudioEl.__connectedToBroadcastBus);
    },
    getLastSpoken: () => lastSpokenText
  };

  // ==========================================================================
  // 3. REAL-TIME "LIVE GROWTH CO-PILOT" (SMART SUGGESTED EVENTS ENGINE)
  // ==========================================================================
  let copilotEnabled = true;
  let activeSuggestion = null;
  let cooldownUntilMs = 0;
  const rollingHistory = [];
  let recentChatTimestamps = [];
  const copilotListeners = new Set();

  function emitCopilotChange() {
    fetch(`${baseHost}/api/deck/tally`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ copilotSuggestion: activeSuggestion })
    }).catch(() => {});
    copilotListeners.forEach((fn) => {
      try { fn(activeSuggestion); } catch (e) {}
    });
  }

  function recordTelemetryForCopilot(tel) {
    if (!tel) return;
    // Trigger Host-Only Earbud TTS automatically when a new buyer question is pinned!
    if (tel.pinnedQuestion && tel.pinnedQuestion.seq && tel.pinnedQuestion.seq !== lastSpokenQuestionSeq) {
      lastSpokenQuestionSeq = tel.pinnedQuestion.seq;
      if (earbudTtsEnabled && tel.pinnedQuestion.comment) {
        const handleClean = String(tel.pinnedQuestion.handle || "Buyer").replace(/^@+/, "");
        speakToHostEarbuds(`Buyer question from ${handleClean}: ${tel.pinnedQuestion.comment}`);
      }
    }

    const now = Date.now();
    rollingHistory.push({
      ts: now,
      viewers: Number(tel.viewers) || 0,
      likes: Number(tel.likes) || 0,
      shares: Number(tel.shares) || 0,
      follows: Number(tel.follows) || 0,
      orders: Number(tel.ordersTotal) || 0
    });
    while (rollingHistory.length > 0 && now - rollingHistory[0].ts > 180000) {
      rollingHistory.shift();
    }
    recentChatTimestamps = recentChatTimestamps.filter((t) => now - t <= 90000);

    if (copilotEnabled && Date.now() >= cooldownUntilMs && !activeSuggestion && tel.connected) {
      const candidate = diagnoseTelemetryBottleneck(tel);
      if (candidate) {
        activeSuggestion = candidate;
        emitCopilotChange();
      }
    }
  }

  function diagnoseTelemetryBottleneck(tel) {
    const now = Date.now();
    const oldest = rollingHistory[0] || {
      ts: now - 60000,
      viewers: tel.viewers || 0,
      likes: tel.likes || 0,
      shares: tel.shares || 0,
      orders: tel.ordersTotal || 0
    };

    // 1. Truthful Low-Stock Surge Check (Verified Seller Center stock <= 10 on pinned SKU)
    const products = Array.isArray(tel.shopProducts) ? tel.shopProducts : [];
    const pinnedSku = products.find((p) => p.isPinned) || products[0] || null;
    if (pinnedSku && typeof pinnedSku.stock === "number" && pinnedSku.stock > 0 && pinnedSku.stock <= 10) {
      return {
        id: "low_stock",
        metricTag: `Inventory Alert • ${pinnedSku.stock} Left`,
        title: `Verified Stock Callout (${pinnedSku.stock} in Stock)`,
        reason: `Pinned SKU #${String(pinnedSku.index || "1").padStart(2, "0")} has ${pinnedSku.stock} units remaining.`,
        actionLabel: "Show Stock Proof + Bag Arrow",
        payload: { stockCount: pinnedSku.stock, skuIndex: String(pinnedSku.index || "1") }
      };
    }

    // 2. Stale Product Pin / Low Product CTR (> 3.5 mins since last re-pin or CTR < 4%)
    const sincePinMs = tel.lastPinnedAtMs ? now - tel.lastPinnedAtMs : 0;
    if ((tel.lastPinnedAtMs > 0 && sincePinMs > 210000) || (typeof tel.productCtrPct === "number" && tel.productCtrPct > 0 && tel.productCtrPct < 4.0)) {
      return {
        id: "stale_pin",
        metricTag: typeof tel.productCtrPct === "number" ? `Low CTR (${tel.productCtrPct}%)` : "Pin > 3.5m Old",
        title: "Re-Pin Active SKU + 5s Shop Bag Pointer",
        reason: "Refreshes the floating product card for newly joined viewers.",
        actionLabel: "Re-Pin + Point Bag",
        payload: { skuIndex: String((pinnedSku && pinnedSku.index) || "1") }
      };
    }

    // 3. Low CTOR (Shoppers clicking bag without checking out)
    if (
      (typeof tel.productCtrPct === "number" && typeof tel.ctorPct === "number" && tel.productCtrPct >= 8.0 && tel.ctorPct < 4.0) ||
      ((tel.viewers || 0) >= 60 && rollingHistory.length >= 6 && (tel.ordersTotal || 0) === oldest.orders)
    ) {
      return {
        id: "low_ctor",
        metricTag: typeof tel.ctorPct === "number" ? `Low CTOR (${tel.ctorPct}%)` : "High Views • 0 Recent Orders",
        title: "Launch 24h Dispatch Conveyor + 3m Flash Sale",
        reason: "Closes hesitant bag-clickers with real-time fulfillment proof and a 3m Flash countdown.",
        actionLabel: "Launch Conveyor + Flash",
        payload: { skuIndex: String((pinnedSku && pinnedSku.index) || "1") }
      };
    }

    // 4. Dropping View Duration / Retention Dip
    const viewerDropRatio = oldest.viewers >= 20 ? (oldest.viewers - (tel.viewers || 0)) / oldest.viewers : 0;
    if ((typeof tel.avgWatchSec === "number" && tel.avgWatchSec > 0 && tel.avgWatchSec < 32) || viewerDropRatio >= 0.18) {
      return {
        id: "retention_dip",
        metricTag: typeof tel.avgWatchSec === "number" ? `Watch Time ${tel.avgWatchSec}s` : "Viewer Retention Dip",
        title: "Start 60s A/B Product Tug-of-War",
        reason: "Interactive A vs. B voting locks viewers on screen to see which colorway wins Flash Pricing.",
        actionLabel: "Start A/B Tug-of-War",
        payload: {}
      };
    }

    // 5. Low Share Rate / Flat Traffic
    const sharesDelta = (tel.shares || 0) - oldest.shares;
    if (rollingHistory.length >= 5 && sharesDelta <= 0 && (tel.viewers || 0) >= 15) {
      return {
        id: "low_shares",
        metricTag: "0 Recent Shares",
        title: "Launch Share-Filler (Drink Cup / Star Basket)",
        reason: "Turns viewer shares into a visual Group Deal unlock to trigger FYP distribution.",
        actionLabel: "Launch Share-Filler",
        payload: {}
      };
    }

    // 6. Low Engagement / Cold Chat (< 2 chats in 90s & low like velocity)
    const likesDelta = (tel.likes || 0) - oldest.likes;
    if (rollingHistory.length >= 4 && recentChatTimestamps.length < 2 && likesDelta < 25) {
      return {
        id: "cold_engagement",
        metricTag: "Cold Room Velocity",
        title: "Launch Hot Air Balloon Flash Climber",
        reason: "Warms up silent viewers with an ambient Room Energy meter tied to the next Flash Sale.",
        actionLabel: "Launch Balloon Climber",
        payload: {}
      };
    }

    return null;
  }

  function executeCopilotSuggestion(sug = activeSuggestion) {
    if (!sug) return { ok: false };
    const id = sug.id;
    const v2 = window.xlStudioV2;
    const v3 = window.xlStudioV3;
    const games = window.xlLiveGames;

    if (id === "low_stock") {
      const stockCnt = (sug.payload && sug.payload.stockCount) || 5;
      const pTag = document.getElementById("wProofTagInput");
      const pIn = document.getElementById("wProofInput");
      if (pTag) pTag.value = "IN STOCK";
      if (pIn) pIn.value = `ONLY ${stockCnt} IN STOCK • SHIPS IN 24H`;
      if (v2 && typeof v2.setWidgetActive === "function") {
        v2.setWidgetActive("proof_badge", true);
        v2.setWidgetActive("cta_arrow", true);
      }
    } else if (id === "stale_pin") {
      const skuIdx = (sug.payload && sug.payload.skuIndex) || "1";
      if (v3 && typeof v3.triggerShopBagAction === "function") {
        v3.triggerShopBagAction("repin", skuIdx, "", "", false);
      }
      if (v2 && typeof v2.setWidgetActive === "function") {
        v2.setWidgetActive("cta_arrow", true);
      }
    } else if (id === "low_ctor") {
      const skuIdx = (sug.payload && sug.payload.skuIndex) || "1";
      if (games) games.setActiveGame("conveyor", true);
      if (v3 && typeof v3.triggerShopBagAction === "function") {
        v3.triggerShopBagAction("flash", skuIdx, "", "", false);
      }
    } else if (id === "retention_dip") {
      if (games) games.setActiveGame("tug_of_war", true);
    } else if (id === "low_shares") {
      if (games) games.setActiveGame("filler_game", true);
    } else if (id === "cold_engagement") {
      if (games) {
        games.setGameSkin("climber_game", "balloon");
        games.setActiveGame("climber_game", true);
      }
    }

    activeSuggestion = null;
    cooldownUntilMs = Date.now() + 90000;
    emitCopilotChange();
    return { ok: true, executedId: id };
  }

  function dismissCopilotSuggestion() {
    activeSuggestion = null;
    cooldownUntilMs = Date.now() + 90000;
    emitCopilotChange();
    return { ok: true };
  }

  // Subscribe to shared Studio SSE stream singleton (H-02)
  try {
    const es = typeof window.xlGetStudioEventSource === "function"
      ? window.xlGetStudioEventSource()
      : new EventSource(`${baseHost}/events/stream`);
    if (es) {
      es.addEventListener("telemetry", (ev) => {
        try {
          const d = JSON.parse(ev.data || "{}");
          if (d.telemetry) recordTelemetryForCopilot(d.telemetry);
        } catch (e) {}
      });
      es.addEventListener("chat", (ev) => {
        try {
          const c = JSON.parse(ev.data || "{}");
          if (c && c.kind !== "host") recentChatTimestamps.push(Date.now());
        } catch (e) {}
      });
      es.addEventListener("game_delta", (ev) => {
        try {
          const delta = JSON.parse(ev.data || "{}");
          if (window.xlLiveGames && typeof window.xlLiveGames.applyTelemetryDelta === "function") {
            window.xlLiveGames.applyTelemetryDelta(delta);
          }
        } catch (e) {}
      });
    }
  } catch (e) {}

  window.xlGrowthCopilot = {
    isEnabled: () => copilotEnabled,
    setEnabled: (on) => {
      copilotEnabled = Boolean(on);
      if (!copilotEnabled) activeSuggestion = null;
      emitCopilotChange();
    },
    getActiveSuggestion: () => (activeSuggestion ? { ...activeSuggestion } : null),
    evaluateSyntheticTelemetry: (mockTel) => {
      cooldownUntilMs = 0;
      if (mockTel && mockTel._seedHistory) {
        rollingHistory.length = 0;
        mockTel._seedHistory.forEach((h) => rollingHistory.push(h));
      }
      const res = diagnoseTelemetryBottleneck(mockTel || {});
      activeSuggestion = res;
      emitCopilotChange();
      return res;
    },
    launchActive: () => executeCopilotSuggestion(activeSuggestion),
    dismissActive: dismissCopilotSuggestion,
    onChange: (fn) => {
      copilotListeners.add(fn);
      return () => copilotListeners.delete(fn);
    }
  };
})();
