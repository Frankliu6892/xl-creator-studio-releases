// TikTok Shop US Compliant LIVE Auction Format Engine
// Supports:
// - EZ Quick-Sticker Lots (#001 -> #200) & Pro 200-Lot CSV Queue
// - Sudden-Death Anti-Snipe Timer (+10s reset when bid arrives under 10s)
// - Going Once -> Going Twice -> SOLD Hammer & Encore Pass Bin
// - Persistent Sold Lot Packing Ledger + RFC-4180 CSV Export
// - Always boots Off Air (hudVisible: false, status: 'idle')

const fs = require('fs');
const path = require('path');
const { sanitizeLiveOverlayText } = require('./live-compliance-guard');

function padLotNum(n) {
  return `#${String(Math.max(1, Math.floor(Number(n) || 1))).padStart(3, '0')}`;
}

const DEFAULT_SAMPLE_LOTS = [
  { id: 'lot_1', lotCode: '#001', title: 'Studio Sample Collector Set', condition: 'NWT • Sealed', startBid: 15, increment: 2, durationSec: 30, skuIndex: '1' },
  { id: 'lot_2', lotCode: '#002', title: 'Limited Edition Matte Slate 30oz', condition: '1-of-1 Proto', startBid: 20, increment: 5, durationSec: 30, skuIndex: '2' },
  { id: 'lot_3', lotCode: '#003', title: '2-Pack Gift Bundle + Boot Sleeve', condition: 'Mint Box', startBid: 25, increment: 5, durationSec: 30, skuIndex: '2' }
];

function createAuctionEngine(workspaceDir, onUpdate = null) {
  const storePath = path.join(workspaceDir, 'auction_session_store.json');

  let state = {
    hudVisible: false, // ALWAYS boots Off Air so stage is clean at startup
    theme: 'obsidian', // 'obsidian' | 'luxury_gold' | 'high_contrast'
    box: { x: 46, y: 164, w: 388, h: 166 }, // 540x960 logical stage coordinates inside CLEAR DEMO ZONE
    suddenDeathEnabled: true,
    suddenDeathWindowSec: 10,
    gavelSoundEnabled: true,
    quickStartBid: 10,
    quickIncrement: 2,
    quickDurationSec: 30,
    nextLotCounter: 4,

    // Active Lot Runtime
    status: 'idle', // 'idle' | 'running' | 'paused' | 'going_once' | 'going_twice' | 'sold' | 'passed'
    activeLotIndex: 0,
    currentLot: { ...DEFAULT_SAMPLE_LOTS[0] },
    currentBid: 15,
    bidCount: 0,
    leadingBidder: '',
    bidHistory: [], // [{ bid, bidder, prevBid, prevBidder, prevCount, ts }]
    endsAtMs: 0,
    pausedRemainingMs: 30000,
    suddenDeathTriggered: false,

    // Queue & Fulfillment Ledger
    lots: DEFAULT_SAMPLE_LOTS.map((l) => ({ ...l })),
    encoreLots: [],
    soldLedger: [] // [{ lotCode, title, condition, finalPrice, winner, bidCount, soldAtIso }]
  };

  try {
    if (fs.existsSync(storePath)) {
      const saved = JSON.parse(fs.readFileSync(storePath, 'utf8'));
      if (saved && typeof saved === 'object') {
        if (['obsidian', 'luxury_gold', 'high_contrast'].includes(saved.theme)) state.theme = saved.theme;
        if (saved.box && typeof saved.box === 'object') state.box = Object.assign({}, state.box, saved.box);
        if (typeof saved.suddenDeathEnabled === 'boolean') state.suddenDeathEnabled = saved.suddenDeathEnabled;
        if (typeof saved.gavelSoundEnabled === 'boolean') state.gavelSoundEnabled = saved.gavelSoundEnabled;
        if (Number(saved.quickStartBid) > 0) state.quickStartBid = Number(saved.quickStartBid);
        if (Number(saved.quickIncrement) > 0) state.quickIncrement = Number(saved.quickIncrement);
        if (Number(saved.quickDurationSec) >= 10) state.quickDurationSec = Number(saved.quickDurationSec);
        if (Number(saved.nextLotCounter) >= 1) state.nextLotCounter = Number(saved.nextLotCounter);
        if (Array.isArray(saved.lots) && saved.lots.length > 0) state.lots = saved.lots.slice(0, 200);
        if (Array.isArray(saved.soldLedger)) state.soldLedger = saved.soldLedger.slice(0, 500);
        state.activeLotIndex = Math.min(Math.max(0, Number(saved.activeLotIndex) || 0), state.lots.length - 1);
        state.currentLot = { ...state.lots[state.activeLotIndex] };
        state.currentBid = state.currentLot.startBid;
        state.pausedRemainingMs = (state.currentLot.durationSec || 30) * 1000;
      }
    }
  } catch (e) {}

  // Guarantee clean Off-Air boot
  state.hudVisible = false;
  state.status = 'idle';
  state.endsAtMs = 0;

  function persist() {
    try {
      fs.mkdirSync(workspaceDir, { recursive: true });
      const snap = {
        theme: state.theme,
        box: state.box,
        suddenDeathEnabled: state.suddenDeathEnabled,
        gavelSoundEnabled: state.gavelSoundEnabled,
        quickStartBid: state.quickStartBid,
        quickIncrement: state.quickIncrement,
        quickDurationSec: state.quickDurationSec,
        nextLotCounter: state.nextLotCounter,
        activeLotIndex: state.activeLotIndex,
        lots: state.lots,
        soldLedger: state.soldLedger
      };
      fs.writeFileSync(storePath, JSON.stringify(snap, null, 2), 'utf8');
    } catch (e) {}
  }

  function emitChange(extraEvent = null) {
    if (onUpdate) onUpdate(getPublicState(), extraEvent);
  }

  function sanitizeLot(raw, fallbackIdx = 1) {
    const startBid = Math.max(1, Math.min(99999, Math.round(Number(raw.startBid) || state.quickStartBid || 10)));
    const increment = Math.max(1, Math.min(5000, Math.round(Number(raw.increment) || state.quickIncrement || 2)));
    const durationSec = Math.max(10, Math.min(300, Math.round(Number(raw.durationSec) || state.quickDurationSec || 30)));
    const rawCode = String(raw.lotCode || '').trim();
    const lotCode = rawCode ? (rawCode.startsWith('#') ? rawCode.slice(0, 8) : `#${rawCode.slice(0, 7)}`) : padLotNum(fallbackIdx);
    return {
      id: String(raw.id || `lot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
      lotCode,
      title: sanitizeLiveOverlayText(String(raw.title || `Auction Lot ${lotCode}`).slice(0, 64), `Auction Lot ${lotCode}`),
      condition: sanitizeLiveOverlayText(String(raw.condition || 'Verified Authentic').slice(0, 28), 'Verified'),
      startBid,
      increment,
      durationSec,
      skuIndex: String(raw.skuIndex || '1').replace(/[^0-9]/g, '') || '1'
    };
  }

  function getRemainingMs() {
    if (state.status === 'running' || state.status === 'going_once' || state.status === 'going_twice') {
      return Math.max(0, state.endsAtMs - Date.now());
    }
    if (state.status === 'sold' || state.status === 'passed') return 0;
    return Math.max(0, state.pausedRemainingMs || (state.currentLot.durationSec || 30) * 1000);
  }

  function stageLotByIndex(idx, autoShowHud = false) {
    if (!state.lots.length) {
      const q = sanitizeLot({ lotCode: padLotNum(state.nextLotCounter++), title: 'Featured Live Lot' });
      state.lots.push(q);
    }
    const cleanIdx = Math.max(0, Math.min(state.lots.length - 1, Number(idx) || 0));
    state.activeLotIndex = cleanIdx;
    state.currentLot = { ...state.lots[cleanIdx] };
    state.status = 'idle';
    state.currentBid = state.currentLot.startBid;
    state.bidCount = 0;
    state.leadingBidder = '';
    state.bidHistory = [];
    state.endsAtMs = 0;
    state.pausedRemainingMs = (state.currentLot.durationSec || 30) * 1000;
    state.suddenDeathTriggered = false;
    if (autoShowHud) state.hudVisible = true;
    persist();
    emitChange({ type: 'lot_staged', lot: state.currentLot });
    return getPublicState();
  }

  function startOrToggleClock(forceStart = null) {
    const isRunning = state.status === 'running' || state.status === 'going_once' || state.status === 'going_twice';
    const wantRun = typeof forceStart === 'boolean' ? forceStart : !isRunning;

    if (!wantRun) {
      state.pausedRemainingMs = getRemainingMs();
      state.endsAtMs = 0;
      state.status = 'paused';
      emitChange({ type: 'paused' });
      return getPublicState();
    }

    if (state.status === 'sold' || state.status === 'passed') {
      // Reset current lot if restarting after sold/passed
      stageLotByIndex(state.activeLotIndex, true);
    }
    const durMs = state.pausedRemainingMs > 1000 ? state.pausedRemainingMs : (state.currentLot.durationSec || 30) * 1000;
    state.hudVisible = true;
    state.status = 'running';
    state.endsAtMs = Date.now() + durMs;
    emitChange({ type: 'started', lot: state.currentLot });
    return getPublicState();
  }

  function placeBid({ amount = null, customAmount = null, delta = null, incrementMultiplier = 1, bidder = '' } = {}) {
    if (state.status === 'sold' || state.status === 'passed') return getPublicState();
    const baseInc = state.currentLot.increment || 2;
    const mult = Math.max(1, Math.round(Number(incrementMultiplier) || 1));
    const inc = Number(delta) > 0 ? Number(delta) : baseInc * mult;
    const explicitAmt = Number(amount) || Number(customAmount) || 0;
    const nextBid = explicitAmt > state.currentBid
      ? Math.min(999999, Math.round(explicitAmt))
      : state.bidCount === 0 && mult === 1 && !Number(delta)
      ? state.currentBid
      : Math.min(999999, state.currentBid + inc);

    const cleanBidder = sanitizeLiveOverlayText(String(bidder || '').replace(/^@+/, '').slice(0, 24), '');
    state.bidHistory.push({
      prevBid: state.currentBid,
      prevBidder: state.leadingBidder,
      prevCount: state.bidCount,
      ts: Date.now()
    });
    if (state.bidHistory.length > 30) state.bidHistory.shift();

    state.currentBid = nextBid;
    state.bidCount += 1;
    if (cleanBidder) state.leadingBidder = `@${cleanBidder}`;
    else if (!state.leadingBidder) state.leadingBidder = `Bidder #${state.bidCount}`;

    // Sudden-Death Anti-Snipe: if < 10s left while running, reset clock to 10s!
    const remMs = getRemainingMs();
    const sdWindowMs = (state.suddenDeathWindowSec || 10) * 1000;
    if (
      state.suddenDeathEnabled &&
      (state.status === 'running' || state.status === 'going_once' || state.status === 'going_twice') &&
      remMs < sdWindowMs
    ) {
      state.endsAtMs = Date.now() + sdWindowMs;
      state.status = 'running';
      state.suddenDeathTriggered = true;
    } else if (state.status === 'going_once' || state.status === 'going_twice') {
      state.status = 'running';
    }

    state.hudVisible = true;
    emitChange({ type: 'bid', currentBid: state.currentBid, leadingBidder: state.leadingBidder, suddenDeath: state.suddenDeathTriggered });
    return getPublicState();
  }

  function undoLastBid() {
    const last = state.bidHistory.pop();
    if (!last) return getPublicState();
    state.currentBid = last.prevBid;
    state.leadingBidder = last.prevBidder;
    state.bidCount = last.prevCount;
    emitChange({ type: 'undo_bid' });
    return getPublicState();
  }

  function advanceCallWarning() {
    if (state.status === 'sold' || state.status === 'passed') return getPublicState();
    state.hudVisible = true;
    if (state.status !== 'going_once') {
      state.status = 'going_once';
      if (!state.endsAtMs || getRemainingMs() > 6000) state.endsAtMs = Date.now() + 6000;
    } else {
      state.status = 'going_twice';
      state.endsAtMs = Date.now() + 3500;
    }
    emitChange({ type: state.status });
    return getPublicState();
  }

  function hammerSold({ winner = '' } = {}) {
    if (state.status === 'sold') return getPublicState();
    const cleanWin = sanitizeLiveOverlayText(String(winner || '').replace(/^@+/, '').slice(0, 26), '');
    if (cleanWin) state.leadingBidder = `@${cleanWin}`;
    if (!state.leadingBidder) state.leadingBidder = 'TikTok Buyer';

    state.status = 'sold';
    state.endsAtMs = 0;
    state.pausedRemainingMs = 0;
    state.hudVisible = true;

    const entry = {
      lotCode: state.currentLot.lotCode,
      title: state.currentLot.title,
      condition: state.currentLot.condition,
      finalPrice: state.currentBid,
      winner: state.leadingBidder,
      bidCount: Math.max(1, state.bidCount),
      soldAtIso: new Date().toISOString()
    };
    state.soldLedger.unshift(entry);
    if (state.soldLedger.length > 500) state.soldLedger.pop();
    persist();
    emitChange({ type: 'sold', soldEntry: entry, playGavel: Boolean(state.gavelSoundEnabled) });
    return getPublicState();
  }

  function passLotToEncore() {
    state.status = 'passed';
    state.endsAtMs = 0;
    state.pausedRemainingMs = 0;
    if (!state.encoreLots.some((l) => l.id === state.currentLot.id)) {
      state.encoreLots.push({ ...state.currentLot });
    }
    persist();
    emitChange({ type: 'passed', lot: state.currentLot });
    return getPublicState();
  }

  function stageNextLot(autoStart = false) {
    if (state.activeLotIndex + 1 < state.lots.length) {
      stageLotByIndex(state.activeLotIndex + 1, state.hudVisible || autoStart);
    } else {
      // EZ Quick-Sticker Auto-Generator when reaching end of pre-staged queue!
      const code = padLotNum(state.nextLotCounter++);
      const quickLot = sanitizeLot({
        lotCode: code,
        title: `Live Auction Lot ${code}`,
        condition: 'Verified Authentic',
        startBid: state.quickStartBid,
        increment: state.quickIncrement,
        durationSec: state.quickDurationSec
      });
      state.lots.push(quickLot);
      stageLotByIndex(state.lots.length - 1, state.hudVisible || autoStart);
    }
    if (autoStart) {
      startOrToggleClock(true);
    }
    return getPublicState();
  }

  function addCustomLot(rawLot, stageImmediately = true) {
    const clean = sanitizeLot(rawLot, state.nextLotCounter++);
    state.lots.push(clean);
    if (stageImmediately) {
      return stageLotByIndex(state.lots.length - 1, false);
    }
    persist();
    emitChange({ type: 'queue_updated' });
    return getPublicState();
  }

  function parseCsvRow(line) {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"') {
          if (line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          cur += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  }

  function importLotsFromCsv(csvText) {
    const lines = String(csvText || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return { ok: false, error: 'CSV is empty' };
    const imported = [];
    lines.forEach((line, idx) => {
      if (idx === 0 && /^lot[_\s#]*,|\bstart[_\s]*bid\b/i.test(line)) return; // skip header
      const cols = parseCsvRow(line);
      if (!cols[0] && !cols[1]) return;
      imported.push(
        sanitizeLot(
          {
            lotCode: cols[0] || padLotNum(idx + 1),
            title: cols[1] || cols[0],
            condition: cols[2] || 'Verified',
            startBid: Number(String(cols[3] || '').replace(/[^0-9.]/g, '')) || state.quickStartBid,
            increment: Number(String(cols[4] || '').replace(/[^0-9.]/g, '')) || state.quickIncrement,
            durationSec: Number(String(cols[5] || '').replace(/[^0-9]/g, '')) || state.quickDurationSec,
            skuIndex: cols[6] || '1'
          },
          idx + 1
        )
      );
    });
    if (!imported.length) return { ok: false, error: 'No valid auction lots found in CSV' };
    state.lots = imported.slice(0, 200);
    state.nextLotCounter = state.lots.length + 1;
    stageLotByIndex(0, false);
    return { ok: true, count: state.lots.length, state: getPublicState() };
  }

  function syncFromNativeSellerConsole(nativePatch) {
    if (!nativePatch || !nativePatch.active) return;
    let changed = false;
    if (Number(nativePatch.currentBid) > state.currentBid) {
      state.currentBid = Math.round(Number(nativePatch.currentBid));
      changed = true;
    }
    if (Number(nativePatch.bidderCount) > state.bidCount) {
      state.bidCount = Math.round(Number(nativePatch.bidderCount));
      changed = true;
    }
    if (nativePatch.leadingBidder && nativePatch.leadingBidder !== state.leadingBidder) {
      state.leadingBidder = `@${String(nativePatch.leadingBidder).replace(/^@+/, '').slice(0, 24)}`;
      changed = true;
    }
    if (changed) emitChange({ type: 'native_sync' });
  }

  function updateSettings(patch = {}) {
    if (typeof patch.hudVisible === 'boolean') state.hudVisible = patch.hudVisible;
    if (['obsidian', 'luxury_gold', 'high_contrast'].includes(patch.theme)) state.theme = patch.theme;
    if (patch.box && typeof patch.box === 'object') {
      state.box = {
        x: Math.max(34, Math.min(410, Math.round(Number(patch.box.x ?? state.box.x)))),
        y: Math.max(158, Math.min(620, Math.round(Number(patch.box.y ?? state.box.y)))),
        w: Math.max(220, Math.min(402, Math.round(Number(patch.box.w ?? state.box.w)))),
        h: Math.max(126, Math.min(260, Math.round(Number(patch.box.h ?? state.box.h))))
      };
    }
    if (typeof patch.suddenDeathEnabled === 'boolean') state.suddenDeathEnabled = patch.suddenDeathEnabled;
    if (typeof patch.gavelSoundEnabled === 'boolean') state.gavelSoundEnabled = patch.gavelSoundEnabled;
    if (Number(patch.quickStartBid) > 0) state.quickStartBid = Math.round(Number(patch.quickStartBid));
    if (Number(patch.quickIncrement) > 0) state.quickIncrement = Math.round(Number(patch.quickIncrement));
    if (Number(patch.quickDurationSec) >= 10) state.quickDurationSec = Math.round(Number(patch.quickDurationSec));
    persist();
    emitChange({ type: 'settings' });
    return getPublicState();
  }

  function exportSoldLedgerCsv() {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['Lot Code', 'Item Title', 'Condition / Spec', 'Final Hammer Price ($)', 'Winner Handle', 'Bid Count', 'Timestamp (ISO)'].join(',');
    const rows = state.soldLedger.map((r) =>
      [esc(r.lotCode), esc(r.title), esc(r.condition), r.finalPrice, esc(r.winner), r.bidCount, esc(r.soldAtIso)].join(',')
    );
    return [header, ...rows].join('\r\n');
  }

  function clearSoldLedger() {
    state.soldLedger = [];
    persist();
    emitChange({ type: 'ledger_cleared' });
    return getPublicState();
  }

  // Server-side 500ms countdown watcher so Going Once / Going Twice / Clock Expiry stay synced across Main Studio + /deck
  const tickTimer = setInterval(() => {
    if (state.status !== 'running' && state.status !== 'going_once' && state.status !== 'going_twice') return;
    const remMs = getRemainingMs();
    if (remMs <= 0) {
      // Pause at 00:00 awaiting host's final Going Twice / SOLD hammer (prevents accidental premature hammer on network lag!)
      state.status = 'going_twice';
      state.endsAtMs = 0;
      state.pausedRemainingMs = 0;
      emitChange({ type: 'clock_zero' });
    } else if (state.status === 'running' && remMs <= 5000 && remMs > 2500) {
      state.status = 'going_once';
      emitChange({ type: 'going_once' });
    } else if ((state.status === 'running' || state.status === 'going_once') && remMs <= 2500) {
      state.status = 'going_twice';
      emitChange({ type: 'going_twice' });
    }
  }, 500);

  function shutdown() {
    clearInterval(tickTimer);
  }

  function getPublicState() {
    const totalHammerGmv = state.soldLedger.reduce((acc, r) => acc + (Number(r.finalPrice) || 0), 0);
    return {
      hudVisible: state.hudVisible,
      theme: state.theme,
      box: state.box,
      suddenDeathEnabled: state.suddenDeathEnabled,
      gavelSoundEnabled: state.gavelSoundEnabled,
      quickStartBid: state.quickStartBid,
      quickIncrement: state.quickIncrement,
      quickDurationSec: state.quickDurationSec,
      status: state.status,
      activeLotIndex: state.activeLotIndex,
      totalLots: state.lots.length,
      currentLot: state.currentLot,
      currentBid: state.currentBid,
      bidCount: state.bidCount,
      leadingBidder: state.leadingBidder,
      remainingSec: Math.ceil(getRemainingMs() / 1000),
      endsAtMs: state.endsAtMs,
      suddenDeathTriggered: state.suddenDeathTriggered,
      lots: state.lots,
      encoreCount: state.encoreLots.length,
      soldLedger: state.soldLedger.slice(0, 50),
      soldCount: state.soldLedger.length,
      totalHammerGmv
    };
  }

  return {
    getPublicState,
    stageLotByIndex,
    startOrToggleClock,
    placeBid,
    undoLastBid,
    advanceCallWarning,
    hammerSold,
    passLotToEncore,
    stageNextLot,
    addCustomLot,
    importLotsFromCsv,
    syncFromNativeSellerConsole,
    updateSettings,
    exportSoldLedgerCsv,
    clearSoldLedger,
    shutdown
  };
}

module.exports = { createAuctionEngine };
