// Hardware Controller Hub (Elgato Stream Deck / Companion / Loupedeck + Web MIDI + Phone/Tablet Touch Deck)
// & Isolated Host-Only Earbud TTS Audio Synthesizer
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { sanitizeLiveOverlayText } = require('./live-compliance-guard');

const DEFAULT_DECK_PADS = [
  { id: 'pad_1', category: 'scene', target: 's1', label: '1: Host Cam', sub: 'Eye-Level', color: 'cyan' },
  { id: 'pad_2', category: 'scene', target: 's2', label: '2: Macro Proof', sub: 'Close-Up', color: 'cyan' },
  { id: 'pad_3', category: 'shop', target: 'repin', label: 'Re-Pin SKU', sub: 'Refresh Card', color: 'crimson' },
  { id: 'pad_4', category: 'shop', target: 'flash_active', label: 'Flash Active', sub: '3m Price Drop', color: 'amber' },
  { id: 'pad_5', category: 'game', target: 'climber_game', label: 'Balloon / Therm', sub: 'Likes -> Flash', color: 'crimson' },
  { id: 'pad_6', category: 'game', target: 'filler_game', label: 'Cup / Basket', sub: 'Shares -> Group', color: 'cyan' },
  { id: 'pad_7', category: 'game', target: 'tug_of_war', label: 'A/B Tug-of-War', sub: 'Chat Vote', color: 'violet' },
  { id: 'pad_8', category: 'game', target: 'ice_melt', label: 'Frost Reveal', sub: 'Next Hero Drop', color: 'cyan' },
  { id: 'pad_9', category: 'game', target: 'conveyor', label: '24h Conveyor', sub: 'Orders -> Encore', color: 'emerald' },
  { id: 'pad_10', category: 'widget', target: 'cta_arrow', label: 'Point Shop Bag', sub: '5s Orange Arrow', color: 'amber' },
  { id: 'pad_11', category: 'copilot', target: 'launch', label: 'Run Co-Pilot', sub: '1-Tap Fix', color: 'emerald' },
  { id: 'pad_12', category: 'transport', target: 'clip30', label: 'Clip Last 30s', sub: 'Short Video', color: 'slate' },
  { id: 'pad_13', category: 'game', target: 'vault_dial', label: '3-Ring Vault', sub: 'Follow+Share', color: 'cyan' },
  { id: 'pad_14', category: 'game', target: 'spec_sprint', label: 'Spec Sprint', sub: 'Chat Quiz', color: 'emerald' },
  { id: 'pad_15', category: 'widget', target: 'group_deal', label: 'Group Goal', sub: 'Orders Bar', color: 'emerald' },
  { id: 'pad_16', category: 'widget', target: 'flash_timer', label: 'Flash Clock', sub: 'Countdown', color: 'crimson' },
  { id: 'pad_17', category: 'shop', target: 'pin_1', label: 'Pin SKU #01', sub: 'Hero Item', color: 'crimson' },
  { id: 'pad_18', category: 'shop', target: 'pin_2', label: 'Pin SKU #02', sub: '2-Pack Bundle', color: 'crimson' },
  { id: 'pad_19', category: 'scene', target: 's3', label: 'Split Screen', sub: 'Host + Macro', color: 'slate' },
  { id: 'pad_20', category: 'scene', target: 's4', label: 'BRB Slate', sub: 'Restock Screen', color: 'slate' }
];

const DEFAULT_DECK_FADERS = [
  { id: 'prompter_speed', label: 'Prompter Speed', value: 50, min: 0, max: 100 },
  { id: 'music_level', label: 'Music Level', value: 35, min: 0, max: 100 },
  { id: 'game_scale', label: 'Game / Widget Size', value: 100, min: 55, max: 160 }
];

function createDeckHub(scratchDir) {
  const cfgPath = path.join(scratchDir, 'deck_controller_config.json');
  let state = {
    pin: String(crypto.randomInt(1000, 9999)),
    gridPreset: '3x4',
    pads: DEFAULT_DECK_PADS.map((p) => ({ ...p })),
    faders: DEFAULT_DECK_FADERS.map((f) => ({ ...f })),
    midiMappings: { notes: {}, ccs: {} },
    liveTally: {
      activeScene: 's1',
      activeWidgets: [],
      activeGame: '',
      gameProgressPct: 0,
      pinnedSkuIndex: '1',
      copilotSuggestion: null
    },
    updatedAt: Date.now()
  };

  try {
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        if (/^\d{4,6}$/.test(String(parsed.pin || ''))) state.pin = String(parsed.pin);
        if (['2x3', '3x4', '4x5'].includes(parsed.gridPreset)) state.gridPreset = parsed.gridPreset;
        if (Array.isArray(parsed.pads) && parsed.pads.length >= 6) state.pads = parsed.pads.slice(0, 24);
        if (Array.isArray(parsed.faders) && parsed.faders.length > 0) state.faders = parsed.faders.slice(0, 6);
        if (parsed.midiMappings && typeof parsed.midiMappings === 'object') {
          state.midiMappings = {
            notes: parsed.midiMappings.notes || {},
            ccs: parsed.midiMappings.ccs || {}
          };
        }
      }
    } else {
      fs.writeFileSync(cfgPath, JSON.stringify(state, null, 2), 'utf8');
    }
  } catch (e) {}

  function saveConfig() {
    state.updatedAt = Date.now();
    try {
      fs.writeFileSync(cfgPath, JSON.stringify(state, null, 2), 'utf8');
    } catch (e) {}
  }

  function isLoopbackRequest(req) {
    const addr = String((req && req.socket && req.socket.remoteAddress) || '');
    return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
  }

  function isAuthorized(req, urlObj) {
    if (isLoopbackRequest(req)) return true;
    const qPin = urlObj ? String(urlObj.searchParams.get('pin') || '').trim() : '';
    const hPin = String((req && req.headers && req.headers['x-deck-pin']) || '').trim();
    return qPin === state.pin || hPin === state.pin;
  }

  function updateConfigPatch(patch = {}) {
    if (['2x3', '3x4', '4x5'].includes(patch.gridPreset)) {
      state.gridPreset = patch.gridPreset;
    }
    if (Array.isArray(patch.pads) && patch.pads.length >= 6) {
      state.pads = patch.pads.slice(0, 24).map((p, idx) => ({
        id: String(p.id || `pad_${idx + 1}`),
        category: String(p.category || 'widget'),
        target: String(p.target || 'spotlight'),
        label: sanitizeLiveOverlayText(String(p.label || 'Pad').slice(0, 24), 'Pad'),
        sub: sanitizeLiveOverlayText(String(p.sub || '').slice(0, 28), ''),
        color: ['crimson', 'cyan', 'emerald', 'amber', 'violet', 'slate'].includes(p.color) ? p.color : 'slate'
      }));
    }
    if (Array.isArray(patch.faders)) {
      state.faders = patch.faders.slice(0, 6).map((f) => ({
        id: String(f.id || 'prompter_speed'),
        label: String(f.label || 'Fader').slice(0, 24),
        value: Math.max(0, Math.min(200, Number(f.value) || 0)),
        min: Number.isFinite(Number(f.min)) ? Number(f.min) : 0,
        max: Number.isFinite(Number(f.max)) ? Number(f.max) : 100
      }));
    }
    if (patch.midiMappings && typeof patch.midiMappings === 'object') {
      state.midiMappings = {
        notes: patch.midiMappings.notes || state.midiMappings.notes || {},
        ccs: patch.midiMappings.ccs || state.midiMappings.ccs || {}
      };
    }
    if (patch.resetDefault === true) {
      state.gridPreset = '3x4';
      state.pads = DEFAULT_DECK_PADS.map((p) => ({ ...p }));
      state.faders = DEFAULT_DECK_FADERS.map((f) => ({ ...f }));
    }
    saveConfig();
    return getPublicState();
  }

  function updateTally(tallyPatch = {}) {
    Object.assign(state.liveTally, tallyPatch);
    return state.liveTally;
  }

  function getPublicState() {
    return {
      gridPreset: state.gridPreset,
      pads: state.pads,
      faders: state.faders,
      midiMappings: state.midiMappings,
      liveTally: state.liveTally,
      updatedAt: state.updatedAt
    };
  }

  return {
    getPin: () => state.pin,
    isAuthorized,
    isLoopbackRequest,
    updateConfigPatch,
    updateTally,
    getPublicState
  };
}

function synthesizeEarbudSpeechWav(rawText, scratchDir, ffmpegBin, cb) {
  const clean = String(rawText || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\x20-\x7E]/g, '')
    .trim()
    .slice(0, 180);

  if (!clean) {
    return cb(new Error('Empty TTS text'));
  }

  const outWav = path.join(scratchDir, `earbud_tts_${Date.now()}_${Math.floor(Math.random() * 9999)}.wav`);
  const psText = clean.replace(/'/g, "''");
  const psOut = outWav.replace(/'/g, "''");
  const psCmd = [
    'Add-Type -AssemblyName System.Speech;',
    '$s = New-Object System.Speech.Synthesis.SpeechSynthesizer;',
    '$s.Rate = 1;',
    '$s.Volume = 95;',
    `$s.SetOutputToWaveFile('${psOut}');`,
    `$s.Speak('${psText}');`,
    '$s.Dispose();'
  ].join(' ');

  execFile(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', psCmd],
    { windowsHide: true, timeout: 6500 },
    (err) => {
      if (!err && fs.existsSync(outWav) && fs.statSync(outWav).size > 256) {
        try {
          const buf = fs.readFileSync(outWav);
          try { fs.unlinkSync(outWav); } catch (e) {}
          return cb(null, buf);
        } catch (readErr) {}
      }
      // Fallback subtle whisper tone if SAPI voice unavailable
      execFile(
        ffmpegBin,
        [
          '-y',
          '-f', 'lavfi',
          '-i', "aevalsrc='0.18*exp(-9*t)*(sin(2*PI*523.25*t)+0.6*sin(2*PI*659.25*t))':s=24000:d=0.45",
          '-ar', '24000',
          '-ac', '1',
          '-c:a', 'pcm_s16le',
          outWav
        ],
        { windowsHide: true, timeout: 4000 },
        (ffErr) => {
          if (!ffErr && fs.existsSync(outWav)) {
            const buf = fs.readFileSync(outWav);
            try { fs.unlinkSync(outWav); } catch (e) {}
            return cb(null, buf);
          }
          return cb(new Error('Failed to synthesize earbud cue'));
        }
      );
    }
  );
}

module.exports = {
  DEFAULT_DECK_PADS,
  DEFAULT_DECK_FADERS,
  createDeckHub,
  synthesizeEarbudSpeechWav
};
