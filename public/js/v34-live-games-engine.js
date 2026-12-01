// ============================================================================
// XL CREATOR STUDIO v3.4 — HYBRID 3D + 60FPS SHADER INTERACTIVE GAMES ENGINE
// 7 TikTok-Shop-Compliant Games • 8 Visual Skins • 8-Handle Customizable Stage Perimeter
// ============================================================================
(function initXlV34LiveGamesEngine() {
  const SAFE_ZONE = { minX: 24, minY: 104, maxX: 462, maxY: 680 };
  const STAGE_W = 540;
  const STAGE_H = 960;

  // Client-side mirror of lib/live-compliance-guard.js
  const CLIENT_BANNED_PATTERNS = [
    { re: /\b(spin\s*(?:the\s*)?wheel|lucky\s*spin|lucky\s*scoop|raffle|lottery|sweepstakes?|casino|roulette|jackpot|slot\s*machine|scratch\s*card|mystery\s*(?:box|prize|grab|bag)|blind\s*grab|place\s*(?:your\s*)?bets?|wager)\b/gi, rep: "COMMUNITY DROP" },
    { re: /\b(gold\s*coins?|casino\s*coins?|send\s*(?:a\s*)?(?:gift|gifts|rose|roses|coins?|galaxy|lion)\s*(?:to|for)|gift\s*to\s*unlock|coins?\s*to\s*unlock)\b/gi, rep: "STAR TOKENS" },
    { re: /\b(spam\s*likes?|like\s*to\s*win|share\s*to\s*win|follow\s*to\s*win|comment\s*to\s*win|must\s*(?:like|share|follow)\s*(?:for|to\s*get)\s*(?:a\s*)?(?:free|giveaway|prize)|win\s*a\s*(?:free\s*)?prize)\b/gi, rep: "ROOM MOMENTUM" }
  ];

  function sanitizeGameText(raw, fallback = "LIVE SHOP EVENT") {
    let s = String(raw ?? "").trim();
    if (!s) return fallback;
    let flagged = false;
    CLIENT_BANNED_PATTERNS.forEach(({ re, rep }) => {
      re.lastIndex = 0;
      if (re.test(s)) {
        flagged = true;
        re.lastIndex = 0;
        s = s.replace(re, rep);
      }
    });
    s = s.replace(/\s{2,}/g, " ").trim();
    if (flagged && typeof window.onXlComplianceSanitized === "function") {
      window.onXlComplianceSanitized(s);
    }
    return s || fallback;
  }

  // Preload 6 Octane-rendered 3D RGBA Hero Sprites (/assets/game-skins/*.png)
  const SPRITE_FILES = {
    balloon: "/assets/game-skins/balloon_3d.png",
    tumbler: "/assets/game-skins/tumbler_3d.png",
    tug_plasma: "/assets/game-skins/tug_plasma_3d.png",
    ice_block: "/assets/game-skins/ice_block_3d.png",
    conveyor: "/assets/game-skins/conveyor_3d.png",
    vault_dial: "/assets/game-skins/vault_dial_3d.png"
  };
  const sprites = {};
  Object.keys(SPRITE_FILES).forEach((k) => {
    const img = new Image();
    img.decoding = "async";
    img.src = SPRITE_FILES[k];
    sprites[k] = img;
  });

  function isSpriteReady(k) {
    const im = sprites[k];
    return Boolean(im && im.complete && im.naturalWidth > 16);
  }

  const GAME_CATALOG = {
    climber_game: {
      id: "climber_game",
      name: "Like-Climber",
      metricLabel: "Likes",
      defaultSkin: "balloon",
      skins: [
        { id: "balloon", label: "Hot Air Balloon (3D)" },
        { id: "thermometer", label: "Deal Thermometer" },
        { id: "rocket", label: "Rocket Booster" },
        { id: "neon_bar", label: "Studio Neon Meter" }
      ],
      defaultBox: { x: 28, y: 176, w: 152, h: 356 },
      defaultParams: {
        headline: "ROOM ENERGY • FLASH DROP",
        unlockBanner: "100% REACHED • FLASH SALE LIVE",
        targetGoal: 300,
        currentVal: 0,
        gravityDrift: false,
        timerSec: 0,
        targetSkuIndex: "1",
        onCompleteAction: "flash_pinned",
        postUnlockBehavior: "claim_hide",
        sfxPreset: "summit_ignite"
      }
    },
    filler_game: {
      id: "filler_game",
      name: "Share-Filler",
      metricLabel: "Shares",
      defaultSkin: "cup_pour",
      skins: [
        { id: "cup_pour", label: "Drink Pour & Ice Cup (3D)" },
        { id: "star_basket", label: "Star-Token Basket" },
        { id: "box_pack", label: "Fulfillment Box Pack-Out" },
        { id: "power_cell", label: "Anodized Power Cell" }
      ],
      defaultBox: { x: 28, y: 214, w: 168, h: 312 },
      defaultParams: {
        headline: "MOMENTUM • GROUP DEAL",
        unlockBanner: "100% FULL • GROUP DEAL ACTIVE",
        targetGoal: 15,
        currentVal: 0,
        gravityDrift: false,
        timerSec: 0,
        targetSkuIndex: "1",
        onCompleteAction: "group_deal",
        postUnlockBehavior: "claim_hide",
        sfxPreset: "ice_fizz"
      }
    },
    tug_of_war: {
      id: "tug_of_war",
      name: "A/B Tug-of-War",
      metricLabel: "Chat A vs B",
      defaultSkin: "plasma",
      skins: [{ id: "plasma", label: "3D Plasma Conduit" }],
      defaultBox: { x: 30, y: 132, w: 416, h: 138 },
      defaultParams: {
        headline: "COMMENT A OR B • WINNER AUTO-PINS",
        unlockBanner: "WINNER LOCKED • FLASH DEAL PINNED",
        targetGoal: 12,
        currentVal: 6, // 0..targetGoal where targetGoal/2 is center 50%
        votesA: 0,
        votesB: 0,
        optionA: "A: #01 Matte Black",
        optionB: "B: #02 Desert Sage",
        skuAIndex: "1",
        skuBIndex: "2",
        timerSec: 60,
        onCompleteAction: "pin_winner_flash",
        postUnlockBehavior: "claim_hide",
        sfxPreset: "summit_ignite"
      }
    },
    ice_melt: {
      id: "ice_melt",
      name: "Frost Block Reveal",
      metricLabel: "Likes + Chat",
      defaultSkin: "crystal",
      skins: [{ id: "crystal", label: "3D Crystalline Frost Block" }],
      defaultBox: { x: 32, y: 210, w: 224, h: 228 },
      defaultParams: {
        headline: "MELT FROST • NEXT HERO DROP",
        unlockBanner: "SHATTERED • HERO DROP PINNED",
        targetGoal: 200,
        currentVal: 0,
        optionA: "HERO DROP #02",
        optionB: "2-Pack Bundle • $49.99",
        targetSkuIndex: "2",
        timerSec: 0,
        onCompleteAction: "pin_target_sku",
        postUnlockBehavior: "claim_hide",
        sfxPreset: "crystal_cascade"
      }
    },
    conveyor: {
      id: "conveyor",
      name: "24h Dispatch Conveyor",
      metricLabel: "Shop Orders",
      defaultSkin: "roller",
      skins: [{ id: "roller", label: "3D US Express Conveyor" }],
      defaultBox: { x: 30, y: 468, w: 416, h: 158 },
      defaultParams: {
        headline: "24H US DISPATCH • LIVE LOAD-OUT",
        unlockBanner: "TRUCK FULL • 3-MIN FLASH ENCORE",
        targetGoal: 9,
        currentVal: 0,
        targetSkuIndex: "1",
        timerSec: 0,
        onCompleteAction: "flash_pinned",
        postUnlockBehavior: "step_up",
        sfxPreset: "dispatch_bell"
      }
    },
    vault_dial: {
      id: "vault_dial",
      name: "3-Ring Titanium Vault",
      metricLabel: "Follows + Shares",
      defaultSkin: "titanium",
      skins: [{ id: "titanium", label: "3D Titanium Optical Dial" }],
      defaultBox: { x: 30, y: 214, w: 202, h: 244 },
      defaultParams: {
        headline: "ALIGN 3 RINGS • BUNDLE UNLOCK",
        unlockBanner: "VAULT OPEN • 2-PACK BUNDLE LIVE",
        targetGoal: 12,
        currentVal: 0,
        timerSec: 0,
        onCompleteAction: "bundle_promo",
        postUnlockBehavior: "claim_hide",
        sfxPreset: "dispatch_bell"
      }
    },
    spec_sprint: {
      id: "spec_sprint",
      name: "Spec Keyword Sprint",
      metricLabel: "Spec Answers",
      defaultSkin: "beacons",
      skins: [{ id: "beacons", label: "Studio Optical Beacons" }],
      defaultBox: { x: 32, y: 132, w: 412, h: 156 },
      defaultParams: {
        headline: "QUIZ: HOURS ICE COLD? TYPE '24'",
        unlockBanner: "VERIFIED • 24-HR GROUP DEAL LIVE",
        targetGoal: 10,
        currentVal: 0,
        specKeyword: "24",
        specDisplay: "24 HOURS",
        timerSec: 0,
        onCompleteAction: "group_deal",
        postUnlockBehavior: "claim_hide",
        sfxPreset: "warm_fanfare"
      }
    }
  };

  // Runtime state for all 7 games
  let activeGameId = ""; // "" when off-air, or one of GAME_CATALOG keys
  let stagedGameId = "climber_game";
  let perimeterClampSafeZone = true;
  let globalPerimeterStyle = {
    frameStyle: "glass", // "glass" | "glow" | "hairline" | "none"
    backdropOpacity: 78, // 0..95
    cornerRadius: 16     // 0..28
  };

  const gameStates = {};
  Object.keys(GAME_CATALOG).forEach((gid) => {
    const spec = GAME_CATALOG[gid];
    gameStates[gid] = {
      skin: spec.defaultSkin,
      box: { ...spec.defaultBox },
      params: { ...spec.defaultParams },
      displayRatio: gid === "tug_of_war" ? 0.5 : 0,
      unlockedAtMs: 0,
      roundStartedAtMs: 0,
      lastActionAtMs: 0,
      lastMilestoneIdx: 0, // 0, 1 (25%), 2 (50%), 3 (75%)
      winnerSide: ""
    };
  });

  // Celebratory confetti/sparkle particles inside active game perimeter
  let celebrationParticles = [];
  let fallingTokens = [];
  const bubbles = Array.from({ length: 16 }, (_, i) => ({
    ox: (i % 5) * 0.22 - 0.44,
    phase: i * 0.71,
    speed: 0.55 + (i % 4) * 0.18,
    r: 1.4 + (i % 3) * 0.9
  }));

  function clampBox(rawBox, enforceSafe = perimeterClampSafeZone) {
    const minW = 128;
    const minH = 112;
    const lim = enforceSafe
      ? SAFE_ZONE
      : { minX: 8, minY: 36, maxX: STAGE_W - 8, maxY: STAGE_H - 12 };
    const maxAllowedW = lim.maxX - lim.minX;
    const maxAllowedH = lim.maxY - lim.minY;
    const w = Math.round(Math.max(minW, Math.min(maxAllowedW, Number(rawBox.w) || 180)));
    const h = Math.round(Math.max(minH, Math.min(maxAllowedH, Number(rawBox.h) || 220)));
    const x = Math.round(Math.max(lim.minX, Math.min(lim.maxX - w, Number(rawBox.x) || lim.minX)));
    const y = Math.round(Math.max(lim.minY, Math.min(lim.maxY - h, Number(rawBox.y) || lim.minY)));
    return { x, y, w, h };
  }

  function spawnCelebrationBurst(box) {
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h * 0.42;
    const palette = ["#25f4ee", "#fe2c55", "#34d399", "#fde047", "#ffffff"];
    for (let i = 0; i < 34; i++) {
      const ang = (i / 34) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
      const spd = 1.6 + Math.random() * 3.8;
      celebrationParticles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.4,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.2,
        w: 4 + Math.random() * 4,
        h: 2.5 + Math.random() * 3,
        col: palette[i % palette.length],
        bornAt: performance.now()
      });
    }
  }

  function spawnDropTokens(count) {
    const st = gameStates[activeGameId];
    if (!st) return;
    const b = st.box;
    for (let i = 0; i < Math.min(6, count); i++) {
      fallingTokens.push({
        x: b.x + b.w * (0.35 + Math.random() * 0.3),
        y: b.y + 26 - i * 14,
        vy: 1.8 + Math.random() * 1.4,
        rot: Math.random() * Math.PI * 2
      });
    }
  }

  function computeGameRatio(gid, st) {
    const p = st.params;
    const goal = Math.max(1, Number(p.targetGoal) || 10);
    if (gid === "tug_of_war") {
      // Margin-to-win tug-of-war: center = 0.5, B wins at 1.0 (+goal lead), A wins at 0.0 (-goal lead)
      const diff = (Number(p.votesB) || 0) - (Number(p.votesA) || 0);
      return Math.max(0, Math.min(1, 0.5 + (diff / (goal * 2))));
    }
    return Math.max(0, Math.min(1, (Number(p.currentVal) || 0) / goal));
  }

  function executeDeterministicUnlockAction(gid, st) {
    const act = st.params.onCompleteAction || "auto_default";
    const v3 = window.xlStudioV3;
    const v2 = window.xlStudioV2;

    // 1. Play Studio-Mastered Celebratory Positive-Reinforcement Sound Effect!
    if (window.xlCelebrationSfx && typeof window.xlCelebrationSfx.playFinale === "function") {
      window.xlCelebrationSfx.playFinale(st.params.sfxPreset || "warm_fanfare");
    }

    // 2. Show Host Confidence Cue Banner
    const cueEl = document.getElementById("hostUnlockCueBanner");
    const bannerTxt = sanitizeGameText(st.params.unlockBanner, "100% UNLOCKED — CALL OUT THE DEAL NOW");
    if (cueEl) {
      cueEl.textContent = bannerTxt;
      cueEl.style.display = "block";
      setTimeout(() => { cueEl.style.display = "none"; }, 8500);
    }

    // 3. Execute Authentic Seller Center / Stream Widget Action
    if (act === "flash_pinned" || (act === "auto_default" && (gid === "climber_game" || gid === "conveyor"))) {
      const idx = String(st.params.targetSkuIndex || "1");
      if (v3 && typeof v3.triggerShopBagAction === "function") {
        v3.triggerShopBagAction("flash", idx, "", "", false);
      } else if (v2 && typeof v2.setWidgetActive === "function") {
        v2.setWidgetActive("flash_timer", true);
      }
    } else if (act === "group_deal" || (act === "auto_default" && (gid === "filler_game" || gid === "spec_sprint"))) {
      if (v2 && typeof v2.setWidgetActive === "function") {
        v2.setWidgetActive("group_deal", true);
      }
    } else if (act === "bundle_promo" || (act === "auto_default" && gid === "vault_dial")) {
      if (v2 && typeof v2.setWidgetActive === "function") {
        v2.setWidgetActive("bundle_math", true);
      }
    } else if (act === "pin_target_sku" || (act === "auto_default" && gid === "ice_melt")) {
      const idx = String(st.params.targetSkuIndex || "2");
      if (v3 && typeof v3.triggerShopBagAction === "function") {
        v3.triggerShopBagAction("pin", idx, st.params.optionB || "", "", false);
      }
    } else if (act === "pin_winner_flash" || (act === "auto_default" && gid === "tug_of_war")) {
      const winIdx = st.winnerSide === "A" ? String(st.params.skuAIndex || "1") : String(st.params.skuBIndex || "2");
      const winTitle = st.winnerSide === "A" ? st.params.optionA : st.params.optionB;
      if (v3 && typeof v3.triggerShopBagAction === "function") {
        v3.triggerShopBagAction("pin", winIdx, winTitle, "", false);
        setTimeout(() => v3.triggerShopBagAction("flash", winIdx, winTitle, "", false), 420);
      }
    }

    syncGameTallyToServer();
    notifyGameUiListeners();
  }

  function checkCompletionOrMilestones(gid, st) {
    if (st.unlockedAtMs > 0) return;
    const ratio = computeGameRatio(gid, st);

    if (gid === "tug_of_war") {
      if (ratio <= 0.01 || ratio >= 0.99) {
        st.winnerSide = ratio <= 0.01 ? "A" : "B";
        st.unlockedAtMs = performance.now();
        spawnCelebrationBurst(st.box);
        executeDeterministicUnlockAction(gid, st);
      }
      return;
    }

    // Check 25%, 50%, 75% positive-reinforcement ascending milestone ticks
    const mIdx = ratio >= 0.75 ? 3 : ratio >= 0.5 ? 2 : ratio >= 0.25 ? 1 : 0;
    if (mIdx > st.lastMilestoneIdx && ratio < 0.999) {
      st.lastMilestoneIdx = mIdx;
      if (window.xlCelebrationSfx && typeof window.xlCelebrationSfx.playMilestoneTick === "function") {
        window.xlCelebrationSfx.playMilestoneTick(mIdx);
      }
    }

    if (ratio >= 0.999) {
      st.unlockedAtMs = performance.now();
      spawnCelebrationBurst(st.box);
      executeDeterministicUnlockAction(gid, st);
    }
  }

  function applyTelemetryDelta(delta = {}) {
    if (!activeGameId) return;
    const gid = activeGameId;
    const st = gameStates[gid];
    if (!st || st.unlockedAtMs > 0) return;
    const now = performance.now();

    if (gid === "climber_game" && Number(delta.likesDelta) > 0) {
      st.params.currentVal = Math.min(st.params.targetGoal, (Number(st.params.currentVal) || 0) + Number(delta.likesDelta));
      st.lastActionAtMs = now;
      checkCompletionOrMilestones(gid, st);
    } else if (gid === "filler_game" && Number(delta.sharesDelta) > 0) {
      st.params.currentVal = Math.min(st.params.targetGoal, (Number(st.params.currentVal) || 0) + Number(delta.sharesDelta));
      st.lastActionAtMs = now;
      spawnDropTokens(Number(delta.sharesDelta));
      checkCompletionOrMilestones(gid, st);
    } else if (gid === "conveyor" && Number(delta.ordersDelta) > 0) {
      st.params.currentVal = Math.min(st.params.targetGoal, (Number(st.params.currentVal) || 0) + Number(delta.ordersDelta));
      st.lastActionAtMs = now;
      checkCompletionOrMilestones(gid, st);
    } else if (gid === "vault_dial" && (Number(delta.followsDelta) > 0 || Number(delta.sharesDelta) > 0)) {
      const inc = (Number(delta.followsDelta) || 0) + (Number(delta.sharesDelta) || 0);
      st.params.currentVal = Math.min(st.params.targetGoal, (Number(st.params.currentVal) || 0) + inc);
      st.lastActionAtMs = now;
      checkCompletionOrMilestones(gid, st);
    } else if (gid === "ice_melt") {
      const inc = (Number(delta.likesDelta) || 0) + (delta.comment ? 8 : 0);
      if (inc > 0) {
        st.params.currentVal = Math.min(st.params.targetGoal, (Number(st.params.currentVal) || 0) + inc);
        st.lastActionAtMs = now;
        checkCompletionOrMilestones(gid, st);
      }
    } else if (gid === "tug_of_war" && delta.comment) {
      const c = String(delta.comment).trim();
      if (/^(a|1|#?0?1)\b/i.test(c)) {
        st.params.votesA = (Number(st.params.votesA) || 0) + 1;
        st.lastActionAtMs = now;
        checkCompletionOrMilestones(gid, st);
      } else if (/^(b|2|#?0?2)\b/i.test(c)) {
        st.params.votesB = (Number(st.params.votesB) || 0) + 1;
        st.lastActionAtMs = now;
        checkCompletionOrMilestones(gid, st);
      }
    } else if (gid === "spec_sprint" && delta.comment) {
      const kw = String(st.params.specKeyword || "24").trim().toLowerCase();
      if (kw && String(delta.comment).toLowerCase().includes(kw)) {
        st.params.currentVal = Math.min(st.params.targetGoal, (Number(st.params.currentVal) || 0) + 1);
        st.lastActionAtMs = now;
        checkCompletionOrMilestones(gid, st);
      }
    }
    notifyGameUiListeners();
  }

  function triggerManualBurst(pctStep = 0.25) {
    const gid = activeGameId || stagedGameId;
    const st = gameStates[gid];
    if (!st) return;
    if (!activeGameId) setActiveGame(gid, true);
    if (st.unlockedAtMs > 0) resetGameProgress(gid);

    const goal = Math.max(1, Number(st.params.targetGoal) || 10);
    if (gid === "tug_of_war") {
      st.params.votesB = (Number(st.params.votesB) || 0) + Math.max(1, Math.ceil(goal * pctStep));
    } else {
      st.params.currentVal = Math.min(goal, (Number(st.params.currentVal) || 0) + Math.max(1, Math.ceil(goal * pctStep)));
      if (gid === "filler_game") spawnDropTokens(3);
    }
    st.lastActionAtMs = performance.now();
    checkCompletionOrMilestones(gid, st);
    syncGameTallyToServer();
    notifyGameUiListeners();
  }

  function resetGameProgress(gid = activeGameId || stagedGameId) {
    const st = gameStates[gid];
    if (!st) return;
    st.params.currentVal = 0;
    st.params.votesA = 0;
    st.params.votesB = 0;
    st.unlockedAtMs = 0;
    st.lastMilestoneIdx = 0;
    st.winnerSide = "";
    st.roundStartedAtMs = performance.now();
    st.displayRatio = gid === "tug_of_war" ? 0.5 : 0;
    celebrationParticles = [];
    fallingTokens = [];
    syncGameTallyToServer();
    notifyGameUiListeners();
  }

  function setActiveGame(gid, onAir = true) {
    if (!onAir || !gid || !GAME_CATALOG[gid]) {
      activeGameId = "";
      syncGameTallyToServer();
      notifyGameUiListeners();
      syncPerimeterOverlayDom();
      return;
    }
    stagedGameId = gid;
    activeGameId = gid;
    const st = gameStates[gid];
    st.box = clampBox(st.box, perimeterClampSafeZone);
    if (st.unlockedAtMs > 0) resetGameProgress(gid);
    st.roundStartedAtMs = performance.now();
    syncGameTallyToServer();
    notifyGameUiListeners();
    syncPerimeterOverlayDom();
  }

  function syncGameTallyToServer() {
    const st = activeGameId ? gameStates[activeGameId] : null;
    const pct = st ? Math.round(computeGameRatio(activeGameId, st) * 100) : 0;
    fetch("/api/deck/tally", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activeGame: activeGameId, gameProgressPct: pct })
    }).catch(() => {});
  }

  const uiListeners = new Set();
  function notifyGameUiListeners() {
    uiListeners.forEach((fn) => {
      try { fn(); } catch (e) {}
    });
  }

  // Helper drawing primitives scaled cleanly from 540x960 logical stage -> 1080x1920 broadcast canvas
  function drawFacetedStar(ctx, cx, cy, r, rot, s) {
    ctx.save();
    ctx.translate(cx * s, cy * s);
    ctx.rotate(rot);
    const rs = r * s;
    for (let i = 0; i < 5; i++) {
      const aO = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const aL = aO - Math.PI / 5;
      const aR = aO + Math.PI / 5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(aL) * (rs * 0.45), Math.sin(aL) * (rs * 0.45));
      ctx.lineTo(Math.cos(aO) * rs, Math.sin(aO) * rs);
      ctx.closePath();
      ctx.fillStyle = "#67e8f9";
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(aO) * rs, Math.sin(aO) * rs);
      ctx.lineTo(Math.cos(aR) * (rs * 0.45), Math.sin(aR) * (rs * 0.45));
      ctx.closePath();
      ctx.fillStyle = "#0891b2";
      ctx.fill();
    }
    ctx.restore();
  }

  function drawActiveGameOnBroadcastCanvas(tCtx) {
    if (!activeGameId || !gameStates[activeGameId]) return;
    const gid = activeGameId;
    const st = gameStates[gid];
    const now = performance.now();
    const W = tCtx.canvas.width;
    const s = W / STAGE_W;

    // Gentle optional gravity drift on Like-Climber if enabled and idle > 3.5s
    if (gid === "climber_game" && st.params.gravityDrift && st.unlockedAtMs === 0 && st.params.currentVal > 0) {
      if (now - (st.lastActionAtMs || 0) > 3500) {
        st.params.currentVal = Math.max(0, st.params.currentVal - st.params.targetGoal * 0.0009);
      }
    }

    // Round countdown timer check (e.g. 60s Tug-of-War)
    let remTimerSec = null;
    if (Number(st.params.timerSec) > 0 && st.roundStartedAtMs > 0 && st.unlockedAtMs === 0) {
      const elapsed = (now - st.roundStartedAtMs) / 1000;
      remTimerSec = Math.max(0, Math.ceil(Number(st.params.timerSec) - elapsed));
      if (remTimerSec === 0 && gid === "tug_of_war") {
        st.winnerSide = (Number(st.params.votesA) || 0) > (Number(st.params.votesB) || 0) ? "A" : "B";
        st.unlockedAtMs = now;
        spawnCelebrationBurst(st.box);
        executeDeterministicUnlockAction(gid, st);
      }
    }

    // Post-unlock auto-hide / step-up handling
    if (st.unlockedAtMs > 0) {
      const sinceUnlockSec = (now - st.unlockedAtMs) / 1000;
      const mode = st.params.postUnlockBehavior || "claim_hide";
      if (mode === "claim_hide" && sinceUnlockSec >= 9) {
        setActiveGame("", false);
        return;
      } else if (mode === "step_up" && sinceUnlockSec >= 6) {
        st.params.targetGoal = Math.round((Number(st.params.targetGoal) || 10) * 1.5);
        resetGameProgress(gid);
      }
    }

    const targetR = computeGameRatio(gid, st);
    st.displayRatio += (targetR - st.displayRatio) * 0.14;
    if (Math.abs(targetR - st.displayRatio) < 0.002) st.displayRatio = targetR;
    const ratio = Math.max(0, Math.min(1, st.displayRatio));
    const pct = Math.round(ratio * 100);
    const isDone = st.unlockedAtMs > 0;
    const isBoosting = now - (st.lastActionAtMs || 0) < 900;

    const b = st.box;
    const bx = b.x * s;
    const by = b.y * s;
    const bw = b.w * s;
    const bh = b.h * s;
    const rad = (Number(globalPerimeterStyle.cornerRadius) || 16) * s;
    const op = Math.max(0, Math.min(0.95, (Number(globalPerimeterStyle.backdropOpacity) ?? 78) / 100));

    tCtx.save();

    // 1. Perimeter Backdrop & Frame Style
    if (globalPerimeterStyle.frameStyle !== "none" || op > 0.02) {
      tCtx.save();
      if (op > 0.02) {
        const bgGrad = tCtx.createLinearGradient(bx, by, bx, by + bh);
        bgGrad.addColorStop(0, `rgba(22, 26, 38, ${op})`);
        bgGrad.addColorStop(1, `rgba(10, 12, 19, ${Math.min(0.96, op + 0.08)})`);
        tCtx.shadowColor = "rgba(0,0,0,0.48)";
        tCtx.shadowBlur = 14 * s;
        tCtx.shadowOffsetY = 4 * s;
        tCtx.fillStyle = bgGrad;
        tCtx.beginPath();
        tCtx.roundRect(bx, by, bw, bh, rad);
        tCtx.fill();
      }
      tCtx.shadowBlur = 0;
      tCtx.shadowOffsetY = 0;
      if (globalPerimeterStyle.frameStyle === "glow") {
        tCtx.shadowColor = isDone ? "rgba(52,211,153,0.7)" : "rgba(37,244,238,0.55)";
        tCtx.shadowBlur = 14 * s;
        tCtx.strokeStyle = isDone ? "#34d399" : "#25f4ee";
        tCtx.lineWidth = 1.8 * s;
        tCtx.beginPath();
        tCtx.roundRect(bx, by, bw, bh, rad);
        tCtx.stroke();
      } else if (globalPerimeterStyle.frameStyle === "glass" || globalPerimeterStyle.frameStyle === "hairline") {
        tCtx.strokeStyle = isDone ? "rgba(52,211,153,0.85)" : "rgba(255,255,255,0.18)";
        tCtx.lineWidth = 1.2 * s;
        tCtx.beginPath();
        tCtx.roundRect(bx, by, bw, bh, rad);
        tCtx.stroke();
      }
      tCtx.restore();
    }

    // Clip interior content to Perimeter Box
    tCtx.beginPath();
    tCtx.roundRect(bx, by, bw, bh, Math.max(4 * s, rad));
    tCtx.clip();

    // 2. Top Frosted Header Pill inside Perimeter
    const headTxt = sanitizeGameText(
      isDone
        ? st.params.unlockBanner
        : remTimerSec !== null
        ? `${st.params.headline} • ${remTimerSec}s`
        : st.params.headline
    );
    const headerH = 24 * s;
    tCtx.fillStyle = isDone ? "rgba(6, 78, 59, 0.92)" : "rgba(15, 19, 29, 0.88)";
    tCtx.beginPath();
    tCtx.roundRect(bx + 6 * s, by + 6 * s, bw - 12 * s, headerH, 12 * s);
    tCtx.fill();
    tCtx.fillStyle = isDone ? "#6ee7b7" : "#f8fafc";
    tCtx.font = `800 ${Math.max(8.5, Math.min(11, b.w * 0.055)) * s}px system-ui, sans-serif`;
    tCtx.textAlign = "center";
    tCtx.textBaseline = "middle";
    tCtx.fillText(headTxt, bx + bw / 2, by + 6 * s + headerH / 2, bw - 22 * s);

    const innerTop = b.y + 36;
    const innerBot = b.y + b.h - 24;
    const innerH = Math.max(60, innerBot - innerTop);
    const cx = b.x + b.w / 2;

    // 3. Render Specific Hybrid 3D / Shader Game Engine
    if (gid === "climber_game") {
      const skin = st.skin || "balloon";
      const railX = b.x + 22;

      // Altitude rail
      tCtx.fillStyle = "rgba(255,255,255,0.1)";
      tCtx.beginPath();
      tCtx.roundRect((railX - 2) * s, innerTop * s, 4 * s, innerH * s, 2 * s);
      tCtx.fill();

      const fillSpan = Math.max(4, ratio * innerH);
      const rg = tCtx.createLinearGradient(0, innerBot * s, 0, innerTop * s);
      rg.addColorStop(0, "#fe2c55");
      rg.addColorStop(1, isDone ? "#34d399" : "#25f4ee");
      tCtx.fillStyle = rg;
      tCtx.beginPath();
      tCtx.roundRect((railX - 2) * s, (innerBot - fillSpan) * s, 4 * s, fillSpan * s, 2 * s);
      tCtx.fill();

      const propX = cx + 8;
      if (skin === "balloon") {
        const hover = Math.sin(now / 320) * 2.2;
        const propH = Math.min(104, innerH * 0.44);
        const propW = propH * 1.18;
        const curY = innerBot - propH * 0.52 - ratio * (innerH - propH * 0.92) + hover;

        if (isSpriteReady("balloon")) {
          // Warm burner glow boost behind 3D balloon
          if (isBoosting || isDone) {
            const glow = tCtx.createRadialGradient(propX * s, (curY + propH * 0.2) * s, 2 * s, propX * s, curY * s, propH * 0.6 * s);
            glow.addColorStop(0, isDone ? "rgba(52,211,153,0.48)" : "rgba(251,146,60,0.48)");
            glow.addColorStop(1, "rgba(251,146,60,0)");
            tCtx.fillStyle = glow;
            tCtx.beginPath();
            tCtx.arc(propX * s, curY * s, propH * 0.6 * s, 0, Math.PI * 2);
            tCtx.fill();
          }
          tCtx.drawImage(
            sprites.balloon,
            (propX - propW / 2) * s,
            (curY - propH / 2) * s,
            propW * s,
            propH * s
          );
        } else {
          tCtx.fillStyle = "#fe2c55";
          tCtx.beginPath();
          tCtx.arc(propX * s, curY * s, 24 * s, 0, Math.PI * 2);
          tCtx.fill();
        }
      } else if (skin === "thermometer") {
        const bulbY = innerBot - 16;
        const tubeTop = innerTop + 6;
        const tubeH = Math.max(40, bulbY - tubeTop - 8);
        tCtx.fillStyle = "#334155";
        tCtx.beginPath();
        tCtx.roundRect((propX - 15) * s, (tubeTop - 4) * s, 30 * s, (tubeH + 14) * s, 15 * s);
        tCtx.arc(propX * s, bulbY * s, 21 * s, 0, Math.PI * 2);
        tCtx.fill();

        tCtx.fillStyle = "#090d16";
        tCtx.beginPath();
        tCtx.roundRect((propX - 10) * s, tubeTop * s, 20 * s, (tubeH + 8) * s, 10 * s);
        tCtx.arc(propX * s, bulbY * s, 16 * s, 0, Math.PI * 2);
        tCtx.fill();

        const fh = Math.max(6, ratio * (tubeH - 4));
        const lg = tCtx.createLinearGradient(0, bulbY * s, 0, tubeTop * s);
        lg.addColorStop(0, "#fe2c55");
        lg.addColorStop(1, isDone ? "#34d399" : "#25f4ee");
        tCtx.fillStyle = lg;
        tCtx.beginPath();
        tCtx.roundRect((propX - 6.5) * s, (bulbY - 8 - fh) * s, 13 * s, (fh + 14) * s, 6.5 * s);
        tCtx.arc(propX * s, bulbY * s, 13 * s, 0, Math.PI * 2);
        tCtx.fill();

        tCtx.fillStyle = "rgba(255,255,255,0.42)";
        tCtx.fillRect((propX - 7) * s, (tubeTop + 4) * s, 3 * s, tubeH * s);
      } else if (skin === "rocket") {
        const ry = innerBot - 28 - ratio * (innerH - 52);
        // Plume
        const pl = (18 + Math.sin(now / 45) * 4) * (isBoosting ? 1.4 : 1);
        const pg = tCtx.createLinearGradient(0, (ry + 16) * s, 0, (ry + 16 + pl) * s);
        pg.addColorStop(0, "#ffffff");
        pg.addColorStop(0.4, "#25f4ee");
        pg.addColorStop(1, "rgba(254,44,85,0)");
        tCtx.fillStyle = pg;
        tCtx.beginPath();
        tCtx.moveTo((propX - 6) * s, (ry + 16) * s);
        tCtx.lineTo(propX * s, (ry + 16 + pl) * s);
        tCtx.lineTo((propX + 6) * s, (ry + 16) * s);
        tCtx.fill();

        // Fins & cylindrical fuselage
        tCtx.fillStyle = "#e11d48";
        tCtx.beginPath();
        tCtx.moveTo((propX - 8) * s, (ry + 4) * s); tCtx.lineTo((propX - 18) * s, (ry + 18) * s); tCtx.lineTo((propX - 8) * s, (ry + 16) * s);
        tCtx.moveTo((propX + 8) * s, (ry + 4) * s); tCtx.lineTo((propX + 18) * s, (ry + 18) * s); tCtx.lineTo((propX + 8) * s, (ry + 16) * s);
        tCtx.fill();

        const fg = tCtx.createLinearGradient((propX - 10) * s, 0, (propX + 10) * s, 0);
        fg.addColorStop(0, "#e2e8f0");
        fg.addColorStop(0.35, "#ffffff");
        fg.addColorStop(1, "#64748b");
        tCtx.fillStyle = fg;
        tCtx.beginPath();
        tCtx.moveTo(propX * s, (ry - 24) * s);
        tCtx.bezierCurveTo((propX + 12) * s, (ry - 10) * s, (propX + 11) * s, (ry + 6) * s, (propX + 8) * s, (ry + 16) * s);
        tCtx.lineTo((propX - 8) * s, (ry + 16) * s);
        tCtx.bezierCurveTo((propX - 11) * s, (ry + 6) * s, (propX - 12) * s, (ry - 10) * s, propX * s, (ry - 24) * s);
        tCtx.fill();
      } else {
        // Studio Neon Meter
        const mw = Math.min(42, b.w * 0.34);
        const mx = propX - mw / 2;
        tCtx.fillStyle = "rgba(9,13,22,0.9)";
        tCtx.strokeStyle = "rgba(255,255,255,0.22)";
        tCtx.lineWidth = 1.4 * s;
        tCtx.beginPath();
        tCtx.roundRect(mx * s, innerTop * s, mw * s, innerH * s, 12 * s);
        tCtx.fill();
        tCtx.stroke();

        const fh = Math.max(6, ratio * (innerH - 8));
        const ng = tCtx.createLinearGradient(0, innerBot * s, 0, innerTop * s);
        ng.addColorStop(0, "#fe2c55");
        ng.addColorStop(1, "#25f4ee");
        tCtx.fillStyle = ng;
        tCtx.beginPath();
        tCtx.roundRect((mx + 4) * s, (innerBot - 4 - fh) * s, (mw - 8) * s, fh * s, 9 * s);
        tCtx.fill();
      }

      // Bottom numerical readout
      tCtx.fillStyle = "#e2e8f0";
      tCtx.font = `700 ${10 * s}px ui-monospace, monospace`;
      tCtx.textAlign = "center";
      tCtx.fillText(`${Math.round(st.params.currentVal)} / ${st.params.targetGoal} (${pct}%)`, bx + bw / 2, (b.y + b.h - 10) * s);
    } else if (gid === "filler_game") {
      const skin = st.skin || "cup_pour";
      fallingTokens = fallingTokens.filter((p) => {
        p.y += p.vy;
        p.vy += 0.14;
        p.rot += 0.06;
        return p.y < innerBot - 22;
      });

      if (skin === "cup_pour") {
        const propH = Math.min(innerH * 0.94, b.w * 1.15);
        const propW = propH * 1.18;
        const py = innerTop + (innerH - propH) / 2;
        if (isSpriteReady("tumbler")) {
          tCtx.drawImage(sprites.tumbler, (cx - propW / 2) * s, py * s, propW * s, propH * s);
        }
        // Dynamic glowing liquid level gauge overlay on the tumbler front
        const gTop = py + propH * 0.36;
        const gBot = py + propH * 0.9;
        const gH = gBot - gTop;
        const fillH = ratio * gH;
        const lg = tCtx.createLinearGradient(0, gBot * s, 0, gTop * s);
        lg.addColorStop(0, "rgba(2, 132, 199, 0.72)");
        lg.addColorStop(1, isDone ? "rgba(52, 211, 153, 0.88)" : "rgba(37, 244, 238, 0.85)");
        tCtx.fillStyle = lg;
        tCtx.beginPath();
        tCtx.roundRect((cx - 18) * s, (gBot - fillH) * s, 36 * s, Math.max(4, fillH) * s, 8 * s);
        tCtx.fill();

        bubbles.slice(0, 8).forEach((bb) => {
          const tr = (now * 0.03 * bb.speed + bb.phase * 20) % Math.max(8, fillH);
          const byB = gBot - tr;
          if (byB > gBot - fillH + 3) {
            tCtx.fillStyle = "rgba(255,255,255,0.65)";
            tCtx.beginPath();
            tCtx.arc((cx + bb.ox * 24) * s, byB * s, bb.r * s, 0, Math.PI * 2);
            tCtx.fill();
          }
        });
      } else if (skin === "star_basket") {
        const bTop = innerTop + innerH * 0.32;
        const bBot = innerBot - 6;
        const topW = Math.min(116, b.w * 0.74);
        const botW = topW * 0.72;

        // Back cavity
        tCtx.fillStyle = "#0b1120";
        tCtx.beginPath();
        tCtx.moveTo((cx - topW / 2) * s, bTop * s);
        tCtx.lineTo((cx + topW / 2) * s, bTop * s);
        tCtx.lineTo((cx + botW / 2) * s, bBot * s);
        tCtx.lineTo((cx - botW / 2) * s, bBot * s);
        tCtx.closePath();
        tCtx.fill();

        fallingTokens.forEach((p) => drawFacetedStar(tCtx, p.x, p.y, 8.5, p.rot, s));
        const stars = Math.round(ratio * 16);
        for (let i = 0; i < stars; i++) {
          const row = Math.floor(i / 4);
          const col = i % 4;
          const sx = cx - botW * 0.34 + col * (botW * 0.23);
          const sy = bBot - 12 - row * 15;
          drawFacetedStar(tCtx, sx, sy, 8.5, i * 0.4, s);
        }

        // Front wire-mesh occlusion
        tCtx.strokeStyle = isDone ? "#34d399" : "#38bdf8";
        tCtx.lineWidth = 2.2 * s;
        tCtx.beginPath();
        tCtx.moveTo((cx - topW / 2) * s, bTop * s);
        tCtx.lineTo((cx - botW / 2) * s, bBot * s);
        tCtx.lineTo((cx + botW / 2) * s, bBot * s);
        tCtx.lineTo((cx + topW / 2) * s, bTop * s);
        tCtx.stroke();
      } else if (skin === "box_pack") {
        const cw = Math.min(108, b.w * 0.7);
        const ch = Math.min(82, innerH * 0.58);
        const cyBox = innerBot - ch - 6;
        tCtx.fillStyle = "#45270d";
        tCtx.fillRect((cx - cw / 2) * s, cyBox * s, cw * s, ch * s);
        const items = Math.round(ratio * 9);
        for (let k = 0; k < items; k++) {
          const rIdx = Math.floor(k / 3);
          const cIdx = k % 3;
          tCtx.fillStyle = k % 2 === 0 ? "#fe2c55" : "#25f4ee";
          tCtx.beginPath();
          tCtx.roundRect((cx - cw / 2 + 8 + cIdx * ((cw - 16) / 3)) * s, (cyBox + ch - 22 - rIdx * 20) * s, ((cw - 24) / 3) * s, 17 * s, 3 * s);
          tCtx.fill();
        }
        tCtx.fillStyle = "#b87a35";
        tCtx.beginPath();
        tCtx.roundRect((cx - cw / 2) * s, (cyBox + ch * 0.38) * s, cw * s, (ch * 0.62) * s, 4 * s);
        tCtx.fill();
      } else {
        // Power Cell
        const pw = Math.min(68, b.w * 0.5);
        const ph = innerH - 12;
        const py = innerTop + 6;
        tCtx.strokeStyle = isDone ? "#34d399" : "rgba(255,255,255,0.4)";
        tCtx.lineWidth = 2 * s;
        tCtx.beginPath();
        tCtx.roundRect((cx - pw / 2) * s, py * s, pw * s, ph * s, 9 * s);
        tCtx.stroke();
        const lit = Math.round(ratio * 8);
        const chSlot = (ph - 14) / 8;
        for (let c = 0; c < 8; c++) {
          const sy = py + ph - 7 - (c + 1) * chSlot;
          tCtx.fillStyle = c < lit ? (c >= 6 ? "#34d399" : c >= 3 ? "#25f4ee" : "#fe2c55") : "rgba(255,255,255,0.08)";
          tCtx.beginPath();
          tCtx.roundRect((cx - pw / 2 + 6) * s, (sy + 1.5) * s, (pw - 12) * s, (chSlot - 3) * s, 3 * s);
          tCtx.fill();
        }
      }
      tCtx.fillStyle = "#e2e8f0";
      tCtx.font = `700 ${10 * s}px ui-monospace, monospace`;
      tCtx.textAlign = "center";
      tCtx.fillText(`${Math.round(st.params.currentVal)} / ${st.params.targetGoal} Shares (${pct}%)`, bx + bw / 2, (b.y + b.h - 10) * s);
    } else if (gid === "tug_of_war") {
      const padX = 16;
      const tx = b.x + padX;
      const tw = Math.max(80, b.w - padX * 2);
      const ty = b.y + b.h * 0.58;

      tCtx.font = `800 ${9.8 * s}px system-ui, sans-serif`;
      tCtx.fillStyle = "#67e8f9";
      tCtx.textAlign = "left";
      tCtx.fillText(sanitizeGameText(st.params.optionA, "A: #01"), tx * s, (ty - 22) * s, (tw * 0.46) * s);
      tCtx.fillStyle = "#fda4af";
      tCtx.textAlign = "right";
      tCtx.fillText(sanitizeGameText(st.params.optionB, "B: #02"), (tx + tw) * s, (ty - 22) * s, (tw * 0.46) * s);

      tCtx.fillStyle = "#060911";
      tCtx.strokeStyle = "rgba(255,255,255,0.22)";
      tCtx.lineWidth = 1.6 * s;
      tCtx.beginPath();
      tCtx.roundRect(tx * s, (ty - 10) * s, tw * s, 20 * s, 10 * s);
      tCtx.fill();
      tCtx.stroke();

      const orbX = tx + 14 + ratio * (tw - 28);
      tCtx.fillStyle = "#25f4ee";
      tCtx.beginPath();
      tCtx.roundRect((tx + 2) * s, (ty - 7) * s, Math.max(6, orbX - tx - 2) * s, 14 * s, 7 * s);
      tCtx.fill();

      tCtx.fillStyle = "#fe2c55";
      tCtx.beginPath();
      tCtx.roundRect(orbX * s, (ty - 7) * s, Math.max(6, tx + tw - orbX - 2) * s, 14 * s, 7 * s);
      tCtx.fill();

      const og = tCtx.createRadialGradient((orbX - 4) * s, (ty - 4) * s, 1 * s, orbX * s, ty * s, 14 * s);
      og.addColorStop(0, "#ffffff");
      og.addColorStop(0.5, isDone ? "#34d399" : "#cbd5e1");
      og.addColorStop(1, "#0f172a");
      tCtx.fillStyle = og;
      tCtx.beginPath();
      tCtx.arc(orbX * s, ty * s, 14 * s, 0, Math.PI * 2);
      tCtx.fill();

      tCtx.fillStyle = "#cbd5e1";
      tCtx.font = `700 ${9.5 * s}px ui-monospace, monospace`;
      tCtx.textAlign = "center";
      tCtx.fillText(`A: ${st.params.votesA || 0}  |  B: ${st.params.votesB || 0}`, bx + bw / 2, (b.y + b.h - 10) * s);
    } else if (gid === "ice_melt") {
      const cy = innerTop + innerH / 2;
      const cw = Math.min(b.w - 24, 184);
      const ch = Math.min(innerH - 12, 106);

      tCtx.fillStyle = "#0f172a";
      tCtx.strokeStyle = isDone ? "#34d399" : "#fe2c55";
      tCtx.lineWidth = 1.6 * s;
      tCtx.beginPath();
      tCtx.roundRect((cx - cw / 2) * s, (cy - ch / 2) * s, cw * s, ch * s, 10 * s);
      tCtx.fill();
      tCtx.stroke();

      tCtx.fillStyle = "#fda4af";
      tCtx.font = `800 ${9.5 * s}px system-ui, sans-serif`;
      tCtx.textAlign = "center";
      tCtx.fillText(sanitizeGameText(st.params.optionA, "NEXT HERO DROP"), cx * s, (cy - ch * 0.2) * s, (cw - 12) * s);
      tCtx.fillStyle = "#ffffff";
      tCtx.font = `800 ${12 * s}px system-ui, sans-serif`;
      tCtx.fillText(sanitizeGameText(st.params.optionB, "Flash Bundle"), cx * s, (cy + ch * 0.14) * s, (cw - 12) * s);

      if (!isDone) {
        const shrink = 1 - ratio * 0.22;
        const iw = (cw + 22) * shrink;
        const ih = (ch + 22) * shrink;
        tCtx.save();
        tCtx.globalAlpha = Math.max(0.18, 0.92 - ratio * 0.68);
        if (isSpriteReady("ice_block")) {
          tCtx.drawImage(sprites.ice_block, (cx - iw / 2) * s, (cy - ih / 2) * s, iw * s, ih * s);
        } else {
          tCtx.fillStyle = "rgba(125,211,252,0.72)";
          tCtx.beginPath();
          tCtx.roundRect((cx - iw / 2) * s, (cy - ih / 2) * s, iw * s, ih * s, 12 * s);
          tCtx.fill();
        }
        tCtx.restore();
      }
      tCtx.fillStyle = "#e2e8f0";
      tCtx.font = `700 ${9.5 * s}px ui-monospace, monospace`;
      tCtx.textAlign = "center";
      tCtx.fillText(`Frost Melted: ${pct}%`, bx + bw / 2, (b.y + b.h - 10) * s);
    } else if (gid === "conveyor") {
      const cy = innerTop + innerH / 2;
      if (isSpriteReady("conveyor")) {
        const iw = Math.min(b.w * 0.62, innerH * 1.45);
        const ih = iw * 0.82;
        tCtx.drawImage(sprites.conveyor, (b.x + 12) * s, (cy - ih / 2) * s, iw * s, ih * s);
      }
      const bayW = Math.min(136, b.w * 0.36);
      const bayX = b.x + b.w - bayW - 12;
      const bayH = Math.min(92, innerH - 8);
      const bayY = cy - bayH / 2;

      tCtx.fillStyle = "rgba(9,13,22,0.9)";
      tCtx.strokeStyle = isDone ? "#34d399" : "#38bdf8";
      tCtx.lineWidth = 1.6 * s;
      tCtx.beginPath();
      tCtx.roundRect(bayX * s, bayY * s, bayW * s, bayH * s, 8 * s);
      tCtx.fill();
      tCtx.stroke();

      const boxes = Math.round(ratio * 9);
      const cellW = (bayW - 18) / 3;
      const cellH = (bayH - 22) / 3;
      for (let k = 0; k < boxes; k++) {
        const col = k % 3;
        const row = Math.floor(k / 3);
        tCtx.fillStyle = k % 2 === 0 ? "#fe2c55" : "#25f4ee";
        tCtx.beginPath();
        tCtx.roundRect((bayX + 7 + col * (cellW + 2)) * s, (bayY + bayH - 8 - (row + 1) * cellH) * s, (cellW - 2) * s, (cellH - 3) * s, 2.5 * s);
        tCtx.fill();
      }
      tCtx.fillStyle = "#e2e8f0";
      tCtx.font = `700 ${9.5 * s}px ui-monospace, monospace`;
      tCtx.textAlign = "center";
      tCtx.fillText(`${Math.round(st.params.currentVal)} / ${st.params.targetGoal} Orders Dispatched`, bx + bw / 2, (b.y + b.h - 10) * s);
    } else if (gid === "vault_dial") {
      const cy = innerTop + innerH / 2 - 2;
      const maxR = Math.min(b.w, innerH) * 0.42;
      if (isSpriteReady("vault_dial")) {
        tCtx.save();
        tCtx.translate(cx * s, cy * s);
        tCtx.rotate(isDone ? 0 : (1 - ratio) * 0.9);
        tCtx.drawImage(sprites.vault_dial, -maxR * 1.15 * s, -maxR * 1.15 * s, maxR * 2.3 * s, maxR * 2.3 * s);
        tCtx.restore();
      }
      // Concentric optical progress arc overlay
      tCtx.strokeStyle = isDone ? "#34d399" : "#25f4ee";
      tCtx.lineWidth = 3.2 * s;
      tCtx.beginPath();
      tCtx.arc(cx * s, cy * s, maxR * 0.92 * s, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2);
      tCtx.stroke();

      tCtx.fillStyle = "#e2e8f0";
      tCtx.font = `700 ${9.5 * s}px ui-monospace, monospace`;
      tCtx.textAlign = "center";
      tCtx.fillText(`${Math.round(st.params.currentVal)} / ${st.params.targetGoal} Locked (${pct}%)`, bx + bw / 2, (b.y + b.h - 10) * s);
    } else if (gid === "spec_sprint") {
      const nodes = Math.max(4, Math.min(16, Number(st.params.targetGoal) || 10));
      const lit = Math.round(ratio * nodes);
      const rx = Math.min(156, b.w * 0.4);
      const ry = Math.min(64, innerH * 0.56);
      const arcCy = innerBot - 8;

      for (let i = 0; i < nodes; i++) {
        const a = Math.PI + (i / (nodes - 1)) * Math.PI;
        const nx = cx + Math.cos(a) * rx;
        const ny = arcCy + Math.sin(a) * ry;
        const on = i < lit;
        tCtx.fillStyle = on ? (isDone ? "#34d399" : "#25f4ee") : "rgba(255,255,255,0.14)";
        tCtx.beginPath();
        tCtx.arc(nx * s, ny * s, 7.5 * s, 0, Math.PI * 2);
        tCtx.fill();
      }
      tCtx.fillStyle = "#ffffff";
      tCtx.font = `800 ${18 * s}px system-ui, sans-serif`;
      tCtx.textAlign = "center";
      tCtx.fillText(sanitizeGameText(st.params.specDisplay || st.params.specKeyword, "24 HRS"), cx * s, (arcCy - 18) * s, (b.w - 24) * s);
      tCtx.fillStyle = "#cbd5e1";
      tCtx.font = `700 ${9.5 * s}px ui-monospace, monospace`;
      tCtx.fillText(`${lit} / ${nodes} Verified Chat Answers`, bx + bw / 2, (b.y + b.h - 10) * s);
    }

    // 4. Celebratory Confetti/Sparkles Physics Overlay inside Perimeter
    celebrationParticles = celebrationParticles.filter((p) => {
      const age = now - p.bornAt;
      if (age > 2600) return false;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.09;
      p.rot += p.vr;
      tCtx.save();
      tCtx.globalAlpha = Math.max(0, 1 - age / 2600);
      tCtx.translate(p.x * s, p.y * s);
      tCtx.rotate(p.rot);
      tCtx.fillStyle = p.col;
      tCtx.fillRect((-p.w / 2) * s, (-p.h / 2) * s, p.w * s, p.h * s);
      tCtx.restore();
      return true;
    });

    tCtx.restore();
  }

  // Chain cleanly onto drawV2BroadcastLayersAndWidgets so games render onto camCanvas, RTMPS, Clips & Virtual Cam!
  const prevDraw = window.drawV2BroadcastLayersAndWidgets;
  window.drawV2BroadcastLayersAndWidgets = function (tCtx) {
    if (typeof prevDraw === "function") prevDraw(tCtx);
    drawActiveGameOnBroadcastCanvas(tCtx);
  };

  // ============================================================================
  // INTERACTIVE 8-HANDLE STAGE PERIMETER MANIPULATOR OVER #previewFrame
  // ============================================================================
  let perimOverlayEl = null;
  let perimDimBadgeEl = null;
  let stageHovered = false;
  let perimDrag = null;

  function ensurePerimeterOverlayDom() {
    const previewFrame = document.getElementById("previewFrame");
    if (!previewFrame || perimOverlayEl) return;

    const box = document.createElement("div");
    box.id = "gamePerimeterBox";
    box.style.cssText =
      "display:none;position:absolute;z-index:25;border:1.5px dashed #25f4ee;box-shadow:0 0 0 1px rgba(0,0,0,0.55);cursor:move;user-select:none;";

    const handles = [
      { id: "nw", css: "left:-5px;top:-5px;cursor:nwse-resize;" },
      { id: "n", css: "left:calc(50% - 5px);top:-5px;cursor:ns-resize;" },
      { id: "ne", css: "right:-5px;top:-5px;cursor:nesw-resize;" },
      { id: "e", css: "right:-5px;top:calc(50% - 5px);cursor:ew-resize;" },
      { id: "se", css: "right:-5px;bottom:-5px;cursor:nwse-resize;" },
      { id: "s", css: "left:calc(50% - 5px);bottom:-5px;cursor:ns-resize;" },
      { id: "sw", css: "left:-5px;bottom:-5px;cursor:nesw-resize;" },
      { id: "w", css: "left:-5px;top:calc(50% - 5px);cursor:ew-resize;" }
    ];
    handles.forEach((h) => {
      const hd = document.createElement("div");
      hd.setAttribute("data-perim-handle", h.id);
      hd.style.cssText = `position:absolute;width:9px;height:9px;background:#0f172a;border:1.8px solid #25f4ee;border-radius:2px;${h.css}`;
      box.appendChild(hd);
    });

    const badge = document.createElement("div");
    badge.style.cssText =
      "position:absolute;right:0;bottom:-20px;background:rgba(15,23,42,0.92);border:1px solid rgba(37,244,238,0.5);color:#25f4ee;font-family:monospace;font-size:9.5px;font-weight:700;padding:1px 6px;border-radius:4px;pointer-events:none;white-space:nowrap;";
    box.appendChild(badge);

    previewFrame.appendChild(box);
    perimOverlayEl = box;
    perimDimBadgeEl = badge;

    previewFrame.addEventListener("mouseenter", () => { stageHovered = true; syncPerimeterOverlayDom(); });
    previewFrame.addEventListener("mouseleave", () => { if (!perimDrag) { stageHovered = false; syncPerimeterOverlayDom(); } });

    box.addEventListener("mousedown", (e) => {
      if (!activeGameId || !gameStates[activeGameId]) return;
      const rect = previewFrame.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const hEl = e.target.closest("[data-perim-handle]");
      const mode = hEl ? hEl.getAttribute("data-perim-handle") : "move";
      perimDrag = {
        gid: activeGameId,
        mode,
        startX: e.clientX,
        startY: e.clientY,
        frameW: rect.width,
        frameH: rect.height,
        orig: { ...gameStates[activeGameId].box }
      };
      e.preventDefault();
      e.stopPropagation();
    });

    box.addEventListener("dblclick", (e) => {
      if (activeGameId && GAME_CATALOG[activeGameId]) {
        gameStates[activeGameId].box = { ...GAME_CATALOG[activeGameId].defaultBox };
        syncPerimeterOverlayDom();
        notifyGameUiListeners();
      }
      e.preventDefault();
      e.stopPropagation();
    });

    window.addEventListener("mousemove", (e) => {
      if (!perimDrag) return;
      const st = gameStates[perimDrag.gid];
      if (!st) return;
      const dx = ((e.clientX - perimDrag.startX) / perimDrag.frameW) * STAGE_W;
      const dy = ((e.clientY - perimDrag.startY) / perimDrag.frameH) * STAGE_H;
      const o = perimDrag.orig;
      const next = { ...o };

      if (perimDrag.mode === "move") {
        next.x = o.x + dx;
        next.y = o.y + dy;
      } else {
        if (perimDrag.mode.includes("e")) next.w = o.w + dx;
        if (perimDrag.mode.includes("s")) next.h = o.h + dy;
        if (perimDrag.mode.includes("w")) {
          const nw = Math.max(128, o.w - dx);
          next.x = o.x + (o.w - nw);
          next.w = nw;
        }
        if (perimDrag.mode.includes("n")) {
          const nh = Math.max(112, o.h - dy);
          next.y = o.y + (o.h - nh);
          next.h = nh;
        }
      }
      st.box = clampBox(next, perimeterClampSafeZone);
      syncPerimeterOverlayDom();
      notifyGameUiListeners();
    });

    window.addEventListener("mouseup", () => {
      if (perimDrag) {
        perimDrag = null;
        syncPerimeterOverlayDom();
        if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
      }
    });
  }

  function syncPerimeterOverlayDom() {
    ensurePerimeterOverlayDom();
    if (!perimOverlayEl) return;
    if (!activeGameId || !gameStates[activeGameId] || (!stageHovered && !perimDrag)) {
      perimOverlayEl.style.display = "none";
      return;
    }
    const b = gameStates[activeGameId].box;
    perimOverlayEl.style.display = "block";
    perimOverlayEl.style.left = `${(b.x / STAGE_W) * 100}%`;
    perimOverlayEl.style.top = `${(b.y / STAGE_H) * 100}%`;
    perimOverlayEl.style.width = `${(b.w / STAGE_W) * 100}%`;
    perimOverlayEl.style.height = `${(b.h / STAGE_H) * 100}%`;
    if (perimDimBadgeEl) {
      perimDimBadgeEl.textContent = `${Math.round(b.w)}×${Math.round(b.h)}`;
    }
  }

  setTimeout(ensurePerimeterOverlayDom, 400);

  // Public API for Studio UI, Profile Persistence, Stream Deck & Growth Co-Pilot
  window.xlLiveGames = {
    catalog: GAME_CATALOG,
    sanitizeText: sanitizeGameText,
    getActiveGameId: () => activeGameId,
    getStagedGameId: () => stagedGameId,
    setStagedGameId: (gid) => {
      if (GAME_CATALOG[gid]) {
        stagedGameId = gid;
        notifyGameUiListeners();
      }
    },
    setActiveGame,
    toggleGame: (gid) => {
      const want = gid || stagedGameId;
      setActiveGame(want, activeGameId !== want);
    },
    getGameState: (gid) => {
      const s = gameStates[gid || stagedGameId];
      return s ? JSON.parse(JSON.stringify(s)) : null;
    },
    setGameSkin: (gid, skinId) => {
      const st = gameStates[gid || stagedGameId];
      if (!st) return;
      st.skin = String(skinId);
      notifyGameUiListeners();
    },
    updateGameParams: (gid, patch = {}) => {
      const st = gameStates[gid || stagedGameId];
      if (!st) return;
      const next = { ...st.params, ...patch };
      if (patch.headline !== undefined) next.headline = sanitizeGameText(patch.headline, st.params.headline);
      if (patch.unlockBanner !== undefined) next.unlockBanner = sanitizeGameText(patch.unlockBanner, st.params.unlockBanner);
      if (patch.optionA !== undefined) next.optionA = sanitizeGameText(patch.optionA, "Option A");
      if (patch.optionB !== undefined) next.optionB = sanitizeGameText(patch.optionB, "Option B");
      st.params = next;
      notifyGameUiListeners();
    },
    setGamePerimeterBox: (gid, boxPatch = {}) => {
      const st = gameStates[gid || stagedGameId];
      if (!st) return;
      st.box = clampBox({ ...st.box, ...boxPatch }, perimeterClampSafeZone);
      syncPerimeterOverlayDom();
      notifyGameUiListeners();
    },
    resetGamePerimeterBox: (gid) => {
      const id = gid || stagedGameId;
      if (GAME_CATALOG[id] && gameStates[id]) {
        gameStates[id].box = clampBox({ ...GAME_CATALOG[id].defaultBox }, perimeterClampSafeZone);
        syncPerimeterOverlayDom();
        notifyGameUiListeners();
      }
    },
    setSafeZoneClamp: (enabled) => {
      perimeterClampSafeZone = Boolean(enabled);
      Object.keys(gameStates).forEach((k) => {
        gameStates[k].box = clampBox(gameStates[k].box, perimeterClampSafeZone);
      });
      syncPerimeterOverlayDom();
      notifyGameUiListeners();
    },
    getSafeZoneClamp: () => perimeterClampSafeZone,
    setPerimeterStyle: (patch = {}) => {
      Object.assign(globalPerimeterStyle, patch);
      notifyGameUiListeners();
    },
    getPerimeterStyle: () => ({ ...globalPerimeterStyle }),
    applyTelemetryDelta,
    triggerManualBurst,
    resetGameProgress,
    exportSnapshot: () => ({
      activeGameId,
      stagedGameId,
      perimeterClampSafeZone,
      globalPerimeterStyle: { ...globalPerimeterStyle },
      games: Object.fromEntries(
        Object.entries(gameStates).map(([k, v]) => [
          k,
          { skin: v.skin, box: { ...v.box }, params: { ...v.params } }
        ])
      )
    }),
    importSnapshot: (snap, opts = {}) => {
      if (!snap || typeof snap !== "object") return;
      if (typeof snap.perimeterClampSafeZone === "boolean") perimeterClampSafeZone = snap.perimeterClampSafeZone;
      if (snap.globalPerimeterStyle) Object.assign(globalPerimeterStyle, snap.globalPerimeterStyle);
      if (snap.games && typeof snap.games === "object") {
        Object.keys(snap.games).forEach((k) => {
          if (gameStates[k] && snap.games[k]) {
            if (snap.games[k].skin) gameStates[k].skin = snap.games[k].skin;
            if (snap.games[k].box) gameStates[k].box = clampBox(snap.games[k].box, perimeterClampSafeZone);
            if (snap.games[k].params) Object.assign(gameStates[k].params, snap.games[k].params);
          }
        });
      }
      if (snap.stagedGameId && GAME_CATALOG[snap.stagedGameId]) stagedGameId = snap.stagedGameId;
      const bootOffAir = Boolean(opts && opts.isBootHydration);
      const nextActive = bootOffAir ? "" : (snap.activeGameId || "");
      setActiveGame(nextActive, Boolean(nextActive));
    },
    onChange: (fn) => {
      uiListeners.add(fn);
      return () => uiListeners.delete(fn);
    }
  };
})();
