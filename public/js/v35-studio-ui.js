/* ============================================================================
 * XL Creator Studio v3.5.0 — EZ Mode vs. Pro Mode UI Controller
 * 4K Camera Resolution, 18% Grey Card Calibrator, TTLS Image/UVC Enhancers,
 * Modular Audio NR/AEC/Gate Controls, Boot Auto-Tuner & TikTok Security HUD
 * ============================================================================ */
(function () {
  "use strict";

  function injectStyles() {
    if (document.getElementById("xl-v35-styles")) return;
    const st = document.createElement("style");
    st.id = "xl-v35-styles";
    st.textContent = `
      .v35-subcard {
        background: rgba(15, 20, 30, 0.72);
        border: 1px solid rgba(148, 163, 184, 0.16);
        border-radius: 8px;
        padding: 7px 8px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .v35-tab-strip {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 4px;
        background: #090d16;
        padding: 3px;
        border-radius: 6px;
        border: 1px solid rgba(148, 163, 184, 0.18);
      }
      .v35-tab-btn {
        background: transparent;
        border: none;
        color: #cbd5e1;
        font-size: 13px;
        font-weight: 700;
        min-height: 30px;
        padding: 5px 8px;
        border-radius: 4px;
        cursor: pointer;
      }
      .v35-tab-btn.active {
        background: rgba(37, 244, 238, 0.16);
        color: #25f4ee;
      }
      .v35-slider-row {
        display: grid;
        grid-template-columns: 88px 1fr 44px;
        align-items: center;
        gap: 6px;
        font-size: 13px;
        color: #e2e8f0;
      }
      .v35-slider-row input[type="range"] {
        width: 100%;
        padding: 0;
        margin: 0;
        height: 18px;
      }
      .v35-slider-val {
        font-family: 'JetBrains Mono', monospace;
        font-size: 12px;
        color: #93c5fd;
        text-align: right;
      }
      .v35-pill-btn {
        background: #141b29;
        border: 1px solid rgba(148, 163, 184, 0.28);
        color: #f1f5f9;
        border-radius: 6px;
        font-size: 13px;
        font-weight: 700;
        padding: 5px 9px;
        cursor: pointer;
        white-space: nowrap;
        min-height: 30px;
      }
      .v35-pill-btn:hover {
        border-color: rgba(37, 244, 238, 0.55);
        color: #ffffff;
      }
      .v35-pill-btn.active-lock {
        background: rgba(16, 185, 129, 0.2);
        border-color: rgba(16, 185, 129, 0.65);
        color: #6ee7b7;
      }
      .v35-pill-btn.active-armed {
        background: rgba(250, 204, 21, 0.2);
        border-color: rgba(250, 204, 21, 0.7);
        color: #fde047;
      }
      .v35-grey-reticle {
        position: absolute;
        inset: 0;
        pointer-events: none;
        z-index: 46;
        display: none;
        align-items: center;
        justify-content: center;
      }
      .v35-grey-reticle.eyedropper-mode {
        pointer-events: auto;
        cursor: crosshair;
      }
      .v35-grey-target-box {
        width: 24%;
        aspect-ratio: 1 / 1;
        border: 2px dashed #25f4ee;
        border-radius: 8px;
        background: rgba(10, 15, 26, 0.32);
        box-shadow: 0 0 0 9999px rgba(4, 8, 16, 0.26);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 6px;
        color: #f8fafc;
        font-size: 12.5px;
        font-weight: 700;
      }
      #tiktokSecShieldPill {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        min-height: 28px;
        min-width: 164px;
        padding: 4px 10px;
        border-radius: 6px;
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(16, 185, 129, 0.42);
        color: #6ee7b7;
        font-size: 12px;
        font-weight: 700;
        white-space: nowrap;
        cursor: pointer;
      }
      #tiktokSecShieldPill:disabled {
        opacity: 0.7;
        cursor: wait;
      }
      #tiktokSecShieldPill.warn {
        background: rgba(245, 158, 11, 0.15);
        border-color: rgba(245, 158, 11, 0.5);
        color: #fcd34d;
      }
    `;
    document.head.appendChild(st);
  }

  function mountHeaderSecurityPill() {
    if (document.getElementById("tiktokSecShieldPill")) return;
    const deckBtn =
      document.getElementById("openDeckControllerModalBtn") ||
      document.querySelector("[id*='PinPrompter'], #pinPrompterBtn");
    const pill = document.createElement("button");
    pill.type = "button";
    pill.id = "tiktokSecShieldPill";
    pill.title = "TikTok Server TLS Encryption, DPAPI Key Vault & Boot Hardware/Network Auto-Tuner (Click to Re-Scan)";
    pill.textContent = "TLS Ready • Auto-Tuning";
    if (deckBtn && deckBtn.parentElement) {
      deckBtn.parentElement.insertBefore(pill, deckBtn);
    }
    pill.addEventListener("click", async () => {
      if (!window.xlCamAudioPro || pill.disabled) return;
      pill.disabled = true;
      pill.textContent = "Scanning HW & Wi-Fi...";
      try {
        const rep = await window.xlCamAudioPro.runBootAutoTuneSync("", true);
        if (rep && rep.recommended) {
          updateBootAndSecurityUI(rep);
          if (typeof window.connectCameraAndMic === "function") {
            const camEl = document.getElementById("camSelect");
            const micEl = document.getElementById("micSelect");
            window.connectCameraAndMic(
              micEl && micEl.value ? micEl.value : undefined,
              camEl && camEl.value ? camEl.value : undefined,
              false
            ).catch(() => {});
          }
        }
      } finally {
        pill.disabled = false;
      }
    });
  }

  function mountGreyCardReticleOverlay() {
    const frame = document.querySelector(".preview-frame");
    if (!frame || document.getElementById("v35GreyCardOverlay")) return;
    const ov = document.createElement("div");
    ov.id = "v35GreyCardOverlay";
    ov.className = "v35-grey-reticle";
    ov.innerHTML = `
      <div class="v35-grey-target-box" id="v35GreyTargetBox">
        <span id="v35GreyReticleLabel">Hold 18% Grey Card Here</span>
        <span id="v35GreyReticleSub" style="font-size:12px;color:#25f4ee;margin-top:2px;">Sampling...</span>
      </div>
    `;
    frame.appendChild(ov);

    ov.addEventListener("click", (e) => {
      if (!window.xlCamAudioPro || !window.xlCamAudioPro.isEyedropperArmed()) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = frame.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const normX = Math.max(0.05, Math.min(0.95, (e.clientX - rect.left) / rect.width));
      const normY = Math.max(0.05, Math.min(0.95, (e.clientY - rect.top) / rect.height));
      const rawVid = document.getElementById("rawVideo");
      const res = window.xlCamAudioPro.calibrateGreyCardFromSource(rawVid, normX, normY);
      const stPrompt = document.getElementById("statusPrompt");
      if (stPrompt) stPrompt.textContent = res.ok ? res.summary : res.error;
      syncAllV35Controls();
      if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
    });
  }

  async function runCenterGreyCardCountdown(refMode) {
    if (!window.xlCamAudioPro) return;
    const rawVid = document.getElementById("rawVideo");
    const ov = document.getElementById("v35GreyCardOverlay");
    const lbl = document.getElementById("v35GreyReticleLabel");
    const sub = document.getElementById("v35GreyReticleSub");
    if (ov) {
      ov.style.display = "flex";
      ov.classList.remove("eyedropper-mode");
    }
    for (let c = 2; c >= 1; c--) {
      if (lbl) lbl.textContent = refMode === "white90" ? "Hold White Card in Box" : "Hold 18% Grey Card in Box";
      if (sub) sub.textContent = `Sampling in ${c}s...`;
      await new Promise((r) => setTimeout(r, 650));
    }
    const res = window.xlCamAudioPro.calibrateGreyCardFromSource(rawVid, 0.5, 0.45, refMode);
    if (ov) ov.style.display = "none";
    const stPrompt = document.getElementById("statusPrompt");
    if (stPrompt) stPrompt.textContent = res.ok ? res.summary : res.error;
    syncAllV35Controls();
    if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
  }

  function mountEzModeControls() {
    const ezCard = document.getElementById("module-ez-setup");
    if (!ezCard || document.getElementById("v35EzEnhancerWrap")) return;

    const wrap = document.createElement("div");
    wrap.id = "v35EzEnhancerWrap";
    wrap.style.cssText = "display:flex;flex-direction:column;gap:7px;margin-top:4px;border-top:1px solid rgba(148,163,184,0.14);padding-top:7px;";
    wrap.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;background:#090e18;border:1px solid rgba(37,244,238,0.22);border-radius:6px;padding:6px 8px;">
        <span id="v35EzBootStatusText" style="font-size:12px;font-weight:700;color:#6ee7b7;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Auto-Tuning System &amp; Wi-Fi...</span>
        <button type="button" id="v35EzRetestBtn" class="seg-mini-btn" style="padding:4px 9px;min-height:28px;font-size:12px;flex-shrink:0;">Re-Tune</button>
      </div>

      <div class="grid-2" style="gap:6px;">
        <div class="control-group">
          <label class="control-label" for="v35EzScenePreset">Camera Look</label>
          <select id="v35EzScenePreset">
            <option value="auto_smart">Auto Smart Crisp</option>
            <option value="true_color">True Product Color</option>
            <option value="crisp_macro">Crisp Label Detail</option>
            <option value="bright_rescue">Low-Light Rescue</option>
          </select>
        </div>
        <div class="control-group">
          <label class="control-label" for="v35EzNrSelect">Noise Reduction</label>
          <select id="v35EzNrSelect">
            <option value="clean">Clean Voice</option>
            <option value="strong">Strong Filter</option>
            <option value="off">Off</option>
          </select>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;">
        <button type="button" id="v35EzMacro2xBtn" class="v35-pill-btn" title="Lossless 2x close-up crop from 4K camera sensor">2x Close-Up</button>
        <button type="button" id="v35EzGreyCardBtn" class="v35-pill-btn" title="Hold an 18% grey card in center of frame to lock true product color & exposure">Grey Card</button>
        <button type="button" id="v35EzFocusLockBtn" class="v35-pill-btn" title="Lock camera autofocus so close-up products stay sharp">Lock Focus</button>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:5px;align-items:center;">
        <label class="studio-switch-row" style="padding:4px 8px;background:#090d16;border:1px solid rgba(148,163,184,0.18);border-radius:6px;min-height:30px;">
          <span style="font-size:12.5px;">Portrait Polish</span>
          <input type="checkbox" id="v35EzSkinCheck" />
          <span class="switch-pill"></span>
        </label>
        <select id="v35EzAecSelect" title="Echo Cancellation (Auto turns off on headphones for richer voice)" style="font-size:13px;padding:4px 7px;min-height:30px;">
          <option value="auto">Echo: Auto</option>
          <option value="on">Echo: On</option>
          <option value="off">Echo: Off</option>
        </select>
        <button type="button" id="v35EzMicTestBtn" class="v35-pill-btn" style="padding:4px 9px;" title="Record 3 seconds and hear your mastered voice">Mic Check</button>
      </div>
    `;
    ezCard.appendChild(wrap);
  }

  function mountProCameraControls() {
    const camCard = document.getElementById("webcamSettingsCard");
    if (!camCard || document.getElementById("v35ProCamWrap")) return;

    const anchor = camCard.querySelector("details.adv-drawer") || camCard.lastElementChild;
    const wrap = document.createElement("div");
    wrap.id = "v35ProCamWrap";
    wrap.style.cssText = "display:flex;flex-direction:column;gap:8px;border-top:1px solid rgba(148,163,184,0.14);padding-top:8px;";
    wrap.innerHTML = `
      <div class="v35-subcard">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span style="font-size:13px;font-weight:700;color:#f1f5f9;">4K Resolution &amp; Output</span>
          <span id="v35ActiveSensorBadge" class="mono-readout" style="font-size:12px;color:#25f4ee;">1080×1920 Ready</span>
        </div>
        <div style="display:grid;grid-template-columns:1fr 94px;gap:6px;">
          <select id="v35InputResSelect" title="Camera Sensor Capture Resolution" style="font-size:13px;padding:5px 8px;min-height:32px;">
            <option value="auto">Cam: Auto Best</option>
            <option value="4k">Cam: 4K (2160p)</option>
            <option value="2k">Cam: 2K (1440p)</option>
            <option value="1080p">Cam: 1080p FHD</option>
            <option value="720p">Cam: 720p HD</option>
          </select>
          <select id="v35FpsSelect" title="Target Camera & Stream Frame Rate" style="font-size:13px;padding:5px 8px;min-height:32px;">
            <option value="30">30 FPS</option>
            <option value="60">60 FPS</option>
            <option value="24">24 FPS</option>
          </select>
        </div>
        <select id="v35OutputResSelect" title="Stage Canvas & Recording Output Resolution (4K->1080p Supersampled recommended for LIVE)" style="font-size:13px;padding:5px 8px;min-height:32px;width:100%;">
          <option value="1080p">Out: 1080p (Supersampled)</option>
          <option value="2k">Out: 2K (1440×2560)</option>
          <option value="4k">Out: True 4K (2160×3840)</option>
          <option value="720p">Out: 720p Shield</option>
        </select>
      </div>

      <!-- 18% Neutral Grey Card Calibration Strip -->
      <div class="v35-subcard">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span style="font-size:13px;font-weight:700;color:#f1f5f9;">Grey Card Color &amp; Exposure</span>
          <span id="v35GreyCardStatus" class="mono-readout" style="font-size:12px;color:#cbd5e1;">Uncalibrated</span>
        </div>
        <select id="v35GreyModeSelect" style="font-size:13px;padding:5px 8px;min-height:32px;width:100%;" title="Reference Target Type">
          <option value="grey18">18% Grey Card (WB + Exposure)</option>
          <option value="white90">90% White Card</option>
          <option value="wb_only">WB Neutral Only</option>
        </select>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;">
          <button type="button" id="v35GreySampleCenterBtn" class="v35-pill-btn" title="2s countdown sampling center box">Center</button>
          <button type="button" id="v35GreyPickStageBtn" class="v35-pill-btn" title="Click anywhere on the 9:16 preview where your grey card is held">Pick</button>
          <button type="button" id="v35GreyResetBtn" class="v35-pill-btn" title="Reset grey card calibration">Reset</button>
        </div>
      </div>

      <!-- TTLS-Style 2-Tab Image Enhance & UVC Hardware Drawer -->
      <details class="adv-drawer" id="v35CamEnhanceDrawer" open>
        <summary>Image Enhance &amp; UVC Lens</summary>
        <div class="adv-drawer-body" style="gap:7px;">
          <div class="v35-tab-strip">
            <button type="button" class="v35-tab-btn active" data-v35-camtab="enhance">Image Enhance</button>
            <button type="button" class="v35-tab-btn" data-v35-camtab="uvc">UVC Lens &amp; Driver</button>
          </div>

          <div id="v35TabEnhancePane" style="display:flex;flex-direction:column;gap:6px;">
            <div style="display:grid;grid-template-columns:1fr auto;gap:6px;">
              <select id="v35ProScenePreset" style="font-size:13px;padding:5px 8px;min-height:32px;">
                <option value="auto_smart">Preset: Auto Smart Crisp</option>
                <option value="true_color">Preset: True Product Color</option>
                <option value="crisp_macro">Preset: Crisp Label Macro</option>
                <option value="bright_rescue">Preset: Bright Low-Light</option>
              </select>
              <button type="button" id="v35ResetSlidersBtn" class="seg-mini-btn" style="padding:4px 10px;min-height:32px;font-size:13px;">Reset</button>
            </div>
            <div class="v35-slider-row"><span>Sharpness</span><input id="v35SlSharp" type="range" min="0" max="100" step="1" value="22" /><span id="v35ValSharp" class="v35-slider-val">22</span></div>
            <div class="v35-slider-row"><span>Brightness</span><input id="v35SlBright" type="range" min="-50" max="50" step="1" value="4" /><span id="v35ValBright" class="v35-slider-val">+4</span></div>
            <div class="v35-slider-row"><span>Contrast</span><input id="v35SlContrast" type="range" min="-50" max="50" step="1" value="6" /><span id="v35ValContrast" class="v35-slider-val">+6</span></div>
            <div class="v35-slider-row"><span>Saturation</span><input id="v35SlSat" type="range" min="-50" max="50" step="1" value="5" /><span id="v35ValSat" class="v35-slider-val">+5</span></div>
            <div class="v35-slider-row"><span>Warmth</span><input id="v35SlWarmth" type="range" min="-50" max="50" step="1" value="0" /><span id="v35ValWarmth" class="v35-slider-val">0</span></div>
            <div class="v35-slider-row"><span>Denoise</span><input id="v35SlDenoise" type="range" min="0" max="100" step="1" value="12" /><span id="v35ValDenoise" class="v35-slider-val">12</span></div>
            <div class="v35-slider-row"><span>Skin Polish</span><input id="v35SlSkin" type="range" min="0" max="100" step="1" value="0" /><span id="v35ValSkin" class="v35-slider-val">0</span></div>
          </div>

          <div id="v35TabUvcPane" style="display:none;flex-direction:column;gap:6px;">
            <div class="v35-slider-row">
              <span>4K Crop</span>
              <input id="v35SlSensorZoom" type="range" min="100" max="250" step="5" value="100" />
              <span id="v35ValSensorZoom" class="v35-slider-val">1.0x</span>
            </div>
            <div style="display:grid;grid-template-columns:88px 1fr 44px;align-items:center;gap:6px;">
              <button type="button" id="v35UvcFocusBtn" class="v35-pill-btn" style="padding:4px 7px;font-size:12px;">AF Auto</button>
              <input id="v35SlUvcFocus" type="range" min="0" max="1000" step="5" value="250" />
              <span id="v35ValUvcFocus" class="v35-slider-val">Auto</span>
            </div>
            <div style="display:grid;grid-template-columns:88px 1fr 44px;align-items:center;gap:6px;">
              <button type="button" id="v35UvcWbBtn" class="v35-pill-btn" style="padding:4px 7px;font-size:12px;">WB Auto</button>
              <input id="v35SlUvcKelvin" type="range" min="2800" max="7500" step="50" value="5200" />
              <span id="v35ValUvcKelvin" class="v35-slider-val">Auto</span>
            </div>
            <div style="display:grid;grid-template-columns:88px 1fr 44px;align-items:center;gap:6px;">
              <button type="button" id="v35UvcExpBtn" class="v35-pill-btn" style="padding:4px 7px;font-size:12px;">Exp Auto</button>
              <input id="v35SlUvcExp" type="range" min="-20" max="20" step="1" value="0" />
              <span id="v35ValUvcExp" class="v35-slider-val">Auto</span>
            </div>
            <button type="button" id="v35OpenDriverDialogBtn" class="btn-secondary" style="min-height:32px;font-size:13px;border-color:rgba(56,189,248,0.45);color:#bae6fd;" title="Open native Windows DirectShow camera driver properties window">
              Driver Settings (Windows Camera Dialog)
            </button>
          </div>
        </div>
      </details>
    `;
    if (anchor) {
      camCard.insertBefore(wrap, anchor);
    } else {
      camCard.appendChild(wrap);
    }
  }

  function mountProAudioControls() {
    const audCard = document.getElementById("module-audio");
    if (!audCard || document.getElementById("v35ProAudioWrap")) return;

    const micGroup = document.getElementById("micSelect") ? document.getElementById("micSelect").closest(".control-group") : null;
    const wrap = document.createElement("div");
    wrap.id = "v35ProAudioWrap";
    wrap.className = "v35-subcard";
    wrap.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
        <span style="font-size:13px;font-weight:700;color:#f1f5f9;">Noise Reduction &amp; Echo Control</span>
        <div style="display:inline-flex;gap:5px;">
          <button type="button" id="v35ProMonitorToggleBtn" class="v35-pill-btn" style="padding:4px 9px;font-size:12px;min-width:96px;" title="Toggle live microphone monitoring in your headphones">Monitor: OFF</button>
          <button type="button" id="v35ProMicTestBtn" class="v35-pill-btn" style="padding:4px 9px;font-size:12px;">Test Mic (3s)</button>
        </div>
      </div>
      <div class="grid-2" style="gap:6px;">
        <div class="control-group">
          <label class="control-label" for="v35ProNrSelect" style="font-size:13px;">Noise Reduction</label>
          <select id="v35ProNrSelect" style="font-size:13px;padding:5px 6px;min-height:32px;">
            <option value="off">Off (Raw)</option>
            <option value="clean">Clean (-12dB)</option>
            <option value="strong">Strong (-18dB)</option>
            <option value="max_ai">Max AI-Clean</option>
          </select>
        </div>
        <div class="control-group">
          <label class="control-label" for="v35ProAecSelect" style="font-size:13px;">Echo Cancellation</label>
          <select id="v35ProAecSelect" style="font-size:13px;padding:5px 6px;min-height:32px;">
            <option value="auto">Auto Smart</option>
            <option value="on">On (Speakers)</option>
            <option value="off">Off (Headset)</option>
          </select>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:88px 1fr 44px;align-items:center;gap:6px;">
        <label style="display:inline-flex;align-items:center;gap:5px;font-size:13px;color:#e2e8f0;cursor:pointer;">
          <input type="checkbox" id="v35NoiseGateCheck" checked style="margin:0;accent-color:#25f4ee;" />
          <span>Gate</span>
        </label>
        <input id="v35SlNoiseGate" type="range" min="-60" max="-25" step="1" value="-48" />
        <span id="v35ValNoiseGate" class="v35-slider-val">-48dB</span>
      </div>
      <div class="v35-slider-row"><span>Clarity</span><input id="v35SlClarity" type="range" min="0" max="100" step="1" value="55" /><span id="v35ValClarity" class="v35-slider-val">55%</span></div>
      <div class="v35-slider-row"><span>Warmth</span><input id="v35SlAudioWarm" type="range" min="0" max="100" step="1" value="50" /><span id="v35ValAudioWarm" class="v35-slider-val">50%</span></div>
      <div class="v35-slider-row"><span>De-Esser</span><input id="v35SlDeEss" type="range" min="0" max="100" step="1" value="52" /><span id="v35ValDeEss" class="v35-slider-val">52%</span></div>
    `;
    if (micGroup && micGroup.nextSibling) {
      audCard.insertBefore(wrap, micGroup.nextSibling);
    } else {
      audCard.appendChild(wrap);
    }
  }

  function updateBootAndSecurityUI(report) {
    if (!report || !report.recommended) return;
    const rec = report.recommended;
    const ezTxt = document.getElementById("v35EzBootStatusText");
    if (ezTxt) ezTxt.textContent = rec.ezSummary || "System & Wi-Fi Ready";

    const pill = document.getElementById("tiktokSecShieldPill");
    if (pill) {
      const tlsOk = !report.network || report.network.tiktokReachable !== false;
      pill.classList.toggle("warn", rec.tier === "C");
      pill.textContent = `${tlsOk ? "TLS Verified" : "TLS Ready"} • Tier ${rec.tier} (${rec.inputRes === "4k" ? "4K->1080p" : rec.liveOutputRes.toUpperCase()})`;
      pill.title = rec.proSummary || "";
    }

    const netSum = document.getElementById("netProbeSummaryText");
    const netDet = document.getElementById("netProbeDetailText");
    if (netSum) netSum.textContent = rec.ezSummary;
    if (netDet) netDet.textContent = rec.proSummary;

    const brSel = document.getElementById("streamBitrateSelect");
    if (brSel && rec.bitrateKbps && !window.xlCamAudioPro.getState().manualResOverride) {
      const opts = Array.from(brSel.options).map((o) => Number(o.value));
      let closest = opts[0];
      opts.forEach((v) => {
        if (Math.abs(v - rec.bitrateKbps) < Math.abs(closest - rec.bitrateKbps)) closest = v;
      });
      if (closest) brSel.value = String(closest);
    }
  }

  function syncAllV35Controls() {
    if (!window.xlCamAudioPro) return;
    const st = window.xlCamAudioPro.getState();
    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el && document.activeElement !== el) el.value = String(v);
    };
    const setTxt = (id, t) => {
      const el = document.getElementById(id);
      if (el) el.textContent = t;
    };

    // Camera Resolution & Output
    setVal("v35InputResSelect", st.inputRes || "auto");
    setVal("v35FpsSelect", st.fps || 30);
    setVal("v35OutputResSelect", st.outputRes || "1080p");
    if (window.__xlStageCanvases) {
      const c = window.__xlStageCanvases;
      window.xlCamAudioPro.applyCanvasOutputDimensions(c.camCanvas, c.cropCanvas, c.maskCanvas, st.outputRes);
    }

    // Scene & Sliders
    setVal("v35EzScenePreset", st.scenePreset || "auto_smart");
    setVal("v35ProScenePreset", st.scenePreset || "auto_smart");
    setVal("v35SlSharp", st.sharpness);
    setTxt("v35ValSharp", String(st.sharpness));
    setVal("v35SlBright", st.brightness);
    setTxt("v35ValBright", (st.brightness > 0 ? "+" : "") + st.brightness);
    setVal("v35SlContrast", st.contrast);
    setTxt("v35ValContrast", (st.contrast > 0 ? "+" : "") + st.contrast);
    setVal("v35SlSat", st.saturation);
    setTxt("v35ValSat", (st.saturation > 0 ? "+" : "") + st.saturation);
    setVal("v35SlWarmth", st.warmth);
    setTxt("v35ValWarmth", (st.warmth > 0 ? "+" : "") + st.warmth);
    setVal("v35SlDenoise", st.denoise);
    setTxt("v35ValDenoise", String(st.denoise));
    setVal("v35SlSkin", st.skinSmooth);
    setTxt("v35ValSkin", String(st.skinSmooth));

    const ezSkin = document.getElementById("v35EzSkinCheck");
    if (ezSkin) ezSkin.checked = Number(st.skinSmooth) >= 20;

    // 4K Sensor Crop
    const zoomPct = Math.round((Number(st.sensorZoom) || 1.0) * 100);
    setVal("v35SlSensorZoom", zoomPct);
    setTxt("v35ValSensorZoom", `${(zoomPct / 100).toFixed(1)}x`);
    const ezMacro = document.getElementById("v35EzMacro2xBtn");
    if (ezMacro) ezMacro.classList.toggle("active-lock", (Number(st.sensorZoom) || 1.0) >= 1.9);

    // Grey Card Status
    const gc = st.greyCard || {};
    setVal("v35GreyModeSelect", gc.mode || "grey18");
    const ezGcBtn = document.getElementById("v35EzGreyCardBtn");
    const pickBtn = document.getElementById("v35GreyPickStageBtn");
    const armed = window.xlCamAudioPro.isEyedropperArmed();
    if (ezGcBtn) ezGcBtn.classList.toggle("active-lock", Boolean(gc.calibrated));
    if (pickBtn) pickBtn.classList.toggle("active-armed", armed);
    setTxt(
      "v35GreyCardStatus",
      gc.calibrated
        ? `Locked ~${gc.measuredKelvin}K (R×${Number(gc.gainR).toFixed(2)} B×${Number(gc.gainB).toFixed(2)})`
        : armed
        ? "Click Grey Card on Stage..."
        : "Uncalibrated"
    );

    const reticleOv = document.getElementById("v35GreyCardOverlay");
    if (reticleOv && !window.xlCamAudioPro.getReticleState().active) {
      reticleOv.style.display = armed ? "flex" : "none";
      reticleOv.classList.toggle("eyedropper-mode", armed);
      const rLbl = document.getElementById("v35GreyReticleLabel");
      const rSub = document.getElementById("v35GreyReticleSub");
      if (armed && rLbl && rSub) {
        rLbl.textContent = "Click Your Grey Card on Video";
        rSub.textContent = "Samples 24×24px patch";
      }
    }

    // UVC Locks
    const uvc = st.uvc || {};
    const ezFoc = document.getElementById("v35EzFocusLockBtn");
    const proFoc = document.getElementById("v35UvcFocusBtn");
    if (ezFoc) ezFoc.classList.toggle("active-lock", Boolean(uvc.focusLocked));
    if (proFoc) {
      proFoc.classList.toggle("active-lock", Boolean(uvc.focusLocked));
      proFoc.textContent = uvc.focusLocked ? "AF Locked" : "AF Auto";
    }
    setTxt("v35ValUvcFocus", uvc.focusLocked ? String(uvc.focusDistance) : "Auto");

    const proWb = document.getElementById("v35UvcWbBtn");
    if (proWb) {
      proWb.classList.toggle("active-lock", Boolean(uvc.wbLocked));
      proWb.textContent = uvc.wbLocked ? "WB Locked" : "WB Auto";
    }
    setTxt("v35ValUvcKelvin", uvc.wbLocked ? `${uvc.kelvin}K` : "Auto");

    const proExp = document.getElementById("v35UvcExpBtn");
    if (proExp) {
      proExp.classList.toggle("active-lock", Boolean(uvc.exposureLocked));
      proExp.textContent = uvc.exposureLocked ? "Exp Locked" : "Exp Auto";
    }
    setTxt("v35ValUvcExp", uvc.exposureLocked ? String(uvc.exposureValue) : "Auto");

    // Audio Controls
    const aud = st.audio || {};
    setVal("v35EzNrSelect", aud.noiseReduction === "max_ai" ? "strong" : aud.noiseReduction || "clean");
    setVal("v35ProNrSelect", aud.noiseReduction || "clean");
    setVal("v35EzAecSelect", aud.echoCancellation || "auto");
    setVal("v35ProAecSelect", aud.echoCancellation || "auto");
    const gateChk = document.getElementById("v35NoiseGateCheck");
    if (gateChk) gateChk.checked = Boolean(aud.noiseGateEnabled);
    setVal("v35SlNoiseGate", aud.noiseGateDb ?? -48);
    setTxt("v35ValNoiseGate", `${aud.noiseGateDb ?? -48}dB`);
    setVal("v35SlClarity", aud.clarity ?? 55);
    setTxt("v35ValClarity", `${aud.clarity ?? 55}%`);
    setVal("v35SlAudioWarm", aud.warmth ?? 50);
    setTxt("v35ValAudioWarm", `${aud.warmth ?? 50}%`);
    setVal("v35SlDeEss", aud.deEsser ?? 52);
    setTxt("v35ValDeEss", `${aud.deEsser ?? 52}%`);

    if (window.__xlStudioAudioNodes) {
      window.xlCamAudioPro.applyToneSlidersToStudioChain(window.__xlStudioAudioNodes);
    }
  }

  function bindAllEvents() {
    const api = window.xlCamAudioPro;
    if (!api) return;

    const saveProf = () => {
      if (typeof window.xlPersistGamesToProfile === "function") window.xlPersistGamesToProfile();
    };
    const reconnectCam = () => {
      if (typeof window.connectCameraAndMic === "function") {
        const camEl = document.getElementById("camSelect");
        const micEl = document.getElementById("micSelect");
        window.connectCameraAndMic(
          micEl && micEl.value ? micEl.value : undefined,
          camEl && camEl.value ? camEl.value : undefined,
          false
        ).catch(() => {});
      }
    };

    // Tab switcher inside Enhance & UVC Drawer
    document.querySelectorAll("[data-v35-camtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-v35-camtab");
        document.querySelectorAll("[data-v35-camtab]").forEach((b) => b.classList.toggle("active", b === btn));
        const p1 = document.getElementById("v35TabEnhancePane");
        const p2 = document.getElementById("v35TabUvcPane");
        if (p1) p1.style.display = target === "enhance" ? "flex" : "none";
        if (p2) p2.style.display = target === "uvc" ? "flex" : "none";
      });
    });

    // Resolution, FPS & Output Canvas
    const inRes = document.getElementById("v35InputResSelect");
    if (inRes) {
      inRes.addEventListener("change", () => {
        api.updateState({ inputRes: inRes.value, manualResOverride: inRes.value !== "auto" });
        reconnectCam();
        saveProf();
      });
    }
    const fpsSel = document.getElementById("v35FpsSelect");
    if (fpsSel) {
      fpsSel.addEventListener("change", () => {
        api.updateState({ fps: Number(fpsSel.value) || 30, manualResOverride: true });
        reconnectCam();
        saveProf();
      });
    }
    const outSel = document.getElementById("v35OutputResSelect");
    if (outSel) {
      outSel.addEventListener("change", () => {
        api.updateState({ outputRes: outSel.value, manualResOverride: true });
        syncAllV35Controls();
        saveProf();
      });
    }

    // EZ Re-Tune
    const ezRetest = document.getElementById("v35EzRetestBtn");
    if (ezRetest) {
      ezRetest.addEventListener("click", async () => {
        if (ezRetest.disabled) return;
        ezRetest.disabled = true;
        ezRetest.textContent = "...";
        try {
          const rep = await api.runBootAutoTuneSync("", true);
          if (rep) updateBootAndSecurityUI(rep);
          syncAllV35Controls();
          reconnectCam();
        } finally {
          ezRetest.textContent = "Re-Tune";
          ezRetest.disabled = false;
        }
      });
    }

    // Scene Presets & Sliders
    ["v35EzScenePreset", "v35ProScenePreset"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("change", () => {
          api.applyScenePreset(el.value);
          syncAllV35Controls();
          saveProf();
        });
      }
    });

    const resetSl = document.getElementById("v35ResetSlidersBtn");
    if (resetSl) {
      resetSl.addEventListener("click", () => {
        api.applyScenePreset("true_color");
        syncAllV35Controls();
        saveProf();
      });
    }

    const bindSlider = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", () => {
        api.updateState({ [key]: Number(el.value) });
        syncAllV35Controls();
        saveProf();
      });
      el.addEventListener("dblclick", () => {
        const def = api.SCENE_PRESETS.true_color[key] ?? 0;
        api.updateState({ [key]: def });
        syncAllV35Controls();
        saveProf();
      });
    };
    bindSlider("v35SlSharp", "sharpness");
    bindSlider("v35SlBright", "brightness");
    bindSlider("v35SlContrast", "contrast");
    bindSlider("v35SlSat", "saturation");
    bindSlider("v35SlWarmth", "warmth");
    bindSlider("v35SlDenoise", "denoise");
    bindSlider("v35SlSkin", "skinSmooth");

    const ezSkin = document.getElementById("v35EzSkinCheck");
    if (ezSkin) {
      ezSkin.addEventListener("change", () => {
        api.updateState({ skinSmooth: ezSkin.checked ? 34 : 0 });
        syncAllV35Controls();
        saveProf();
      });
    }

    // 4K Sensor Crop & EZ 2x Macro Button
    const slZoom = document.getElementById("v35SlSensorZoom");
    if (slZoom) {
      slZoom.addEventListener("input", () => {
        api.updateState({ sensorZoom: Number(slZoom.value) / 100 });
        syncAllV35Controls();
        saveProf();
      });
    }
    const ezMacro = document.getElementById("v35EzMacro2xBtn");
    if (ezMacro) {
      ezMacro.addEventListener("click", () => {
        const cur = Number(api.getState().sensorZoom) || 1.0;
        api.updateState({ sensorZoom: cur >= 1.9 ? 1.0 : 2.0 });
        syncAllV35Controls();
        saveProf();
      });
    }

    // 18% Neutral Grey Card Controls
    const gcMode = document.getElementById("v35GreyModeSelect");
    if (gcMode) {
      gcMode.addEventListener("change", () => {
        api.updateState({ greyCard: { mode: gcMode.value } });
        saveProf();
      });
    }
    const ezGc = document.getElementById("v35EzGreyCardBtn");
    if (ezGc) {
      ezGc.addEventListener("click", () => {
        if (api.getState().greyCard && api.getState().greyCard.calibrated) {
          api.resetGreyCard();
          syncAllV35Controls();
          saveProf();
        } else {
          runCenterGreyCardCountdown("grey18");
        }
      });
    }
    const proGcCenter = document.getElementById("v35GreySampleCenterBtn");
    if (proGcCenter) {
      proGcCenter.addEventListener("click", () => {
        const m = (document.getElementById("v35GreyModeSelect") || {}).value || "grey18";
        runCenterGreyCardCountdown(m);
      });
    }
    const proGcPick = document.getElementById("v35GreyPickStageBtn");
    if (proGcPick) {
      proGcPick.addEventListener("click", () => {
        api.setEyedropperArmed(!api.isEyedropperArmed());
        syncAllV35Controls();
      });
    }
    const proGcReset = document.getElementById("v35GreyResetBtn");
    if (proGcReset) {
      proGcReset.addEventListener("click", () => {
        api.resetGreyCard();
        syncAllV35Controls();
        saveProf();
      });
    }

    // UVC Hardware Controls & Windows Driver Dialog
    const toggleFocusLock = () => {
      const uvc = api.getState().uvc || {};
      api.updateState({ uvc: { focusLocked: !uvc.focusLocked } });
      api.applyUvcHardwareConstraints();
      syncAllV35Controls();
      saveProf();
    };
    const ezFoc = document.getElementById("v35EzFocusLockBtn");
    if (ezFoc) ezFoc.addEventListener("click", toggleFocusLock);
    const proFoc = document.getElementById("v35UvcFocusBtn");
    if (proFoc) proFoc.addEventListener("click", toggleFocusLock);

    const slFoc = document.getElementById("v35SlUvcFocus");
    if (slFoc) {
      slFoc.addEventListener("input", () => {
        api.updateState({ uvc: { focusLocked: true, focusDistance: Number(slFoc.value) } });
        api.applyUvcHardwareConstraints();
        syncAllV35Controls();
      });
    }
    const proWb = document.getElementById("v35UvcWbBtn");
    if (proWb) {
      proWb.addEventListener("click", () => {
        const uvc = api.getState().uvc || {};
        api.updateState({ uvc: { wbLocked: !uvc.wbLocked } });
        api.applyUvcHardwareConstraints();
        syncAllV35Controls();
      });
    }
    const slKelv = document.getElementById("v35SlUvcKelvin");
    if (slKelv) {
      slKelv.addEventListener("input", () => {
        api.updateState({ uvc: { wbLocked: true, kelvin: Number(slKelv.value) } });
        api.applyUvcHardwareConstraints();
        syncAllV35Controls();
      });
    }
    const proExp = document.getElementById("v35UvcExpBtn");
    if (proExp) {
      proExp.addEventListener("click", () => {
        const uvc = api.getState().uvc || {};
        api.updateState({ uvc: { exposureLocked: !uvc.exposureLocked } });
        api.applyUvcHardwareConstraints();
        syncAllV35Controls();
      });
    }
    const slExp = document.getElementById("v35SlUvcExp");
    if (slExp) {
      slExp.addEventListener("input", () => {
        api.updateState({ uvc: { exposureLocked: true, exposureValue: Number(slExp.value) / 10 } });
        api.applyUvcHardwareConstraints();
        syncAllV35Controls();
      });
    }
    const drvBtn = document.getElementById("v35OpenDriverDialogBtn");
    if (drvBtn) {
      drvBtn.addEventListener("click", async () => {
        const orig = drvBtn.textContent;
        drvBtn.textContent = "Opening Windows Camera Dialog...";
        try {
          const r = await api.openWindowsCameraDriverDialog("");
          const stPrompt = document.getElementById("statusPrompt");
          if (stPrompt) {
            stPrompt.textContent = r && r.ok
              ? `Opened Windows Camera Properties (${r.deviceName})`
              : (r && r.error) || "Camera driver dialog unavailable";
          }
        } catch (e) {}
        setTimeout(() => {
          drvBtn.textContent = orig;
        }, 1200);
      });
    }

    // Audio Controls (EZ + Pro Sync)
    ["v35EzNrSelect", "v35ProNrSelect"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("change", () => {
          api.updateState({ audio: { noiseReduction: el.value } });
          api.hotApplyAudioTrackConstraints();
          syncAllV35Controls();
          saveProf();
        });
      }
    });
    ["v35EzAecSelect", "v35ProAecSelect"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("change", () => {
          api.updateState({ audio: { echoCancellation: el.value } });
          api.hotApplyAudioTrackConstraints();
          syncAllV35Controls();
          saveProf();
        });
      }
    });

    const gateChk = document.getElementById("v35NoiseGateCheck");
    if (gateChk) {
      gateChk.addEventListener("change", () => {
        api.updateState({ audio: { noiseGateEnabled: gateChk.checked } });
        syncAllV35Controls();
        saveProf();
      });
    }
    const slGate = document.getElementById("v35SlNoiseGate");
    if (slGate) {
      slGate.addEventListener("input", () => {
        api.updateState({ audio: { noiseGateDb: Number(slGate.value) } });
        syncAllV35Controls();
        saveProf();
      });
    }
    ["Clarity", "AudioWarm", "DeEss"].forEach((suffix) => {
      const el = document.getElementById("v35Sl" + suffix);
      if (!el) return;
      const key = suffix === "Clarity" ? "clarity" : suffix === "AudioWarm" ? "warmth" : "deEsser";
      el.addEventListener("input", () => {
        api.updateState({ audio: { [key]: Number(el.value) } });
        syncAllV35Controls();
        saveProf();
      });
    });

    const proMonBtn = document.getElementById("v35ProMonitorToggleBtn");
    const syncMonBtn = () => {
      const on = typeof window.getStudioHeadphoneMonitor === "function" && window.getStudioHeadphoneMonitor();
      if (proMonBtn) {
        proMonBtn.textContent = on ? "Monitor: ON" : "Monitor: OFF";
        proMonBtn.classList.toggle("active-lock", on);
      }
    };
    if (proMonBtn) {
      proMonBtn.addEventListener("click", async () => {
        if (typeof window.setStudioHeadphoneMonitor === "function") {
          await window.setStudioHeadphoneMonitor();
          syncMonBtn();
        }
      });
    }
    window.addEventListener("xl-monitor-changed", syncMonBtn);
    syncMonBtn();

    ["v35EzMicTestBtn", "v35ProMicTestBtn"].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) {
        btn.addEventListener("click", () => {
          const streamSrc =
            (window.__xlStudioAudioNodes && window.__xlStudioAudioNodes.masteredDest && window.__xlStudioAudioNodes.masteredDest.stream) ||
            (window.xlLiveBroadcastDest && window.xlLiveBroadcastDest.stream);
          api.runQuick3sMicLoopback(streamSrc, (msg) => {
            btn.textContent = msg.includes("Test") ? (id.includes("Ez") ? "Mic Check" : "Test Mic (3s)") : msg;
          });
        });
      }
    });

    api.onStateChange((_st, extra) => {
      if (extra && extra.bootReport) updateBootAndSecurityUI(extra.bootReport);
      syncAllV35Controls();
    });
  }

  async function initSecurityVaultAndBootTune() {
    if (!window.xlCamAudioPro) return;
    try {
      const stRes = await fetch("/state");
      const stJson = await stRes.json();
      if (stJson && stJson.ok && stJson.state) {
        if (stJson.state.sessionToken) {
          window.xlCamAudioPro.setSessionToken(stJson.state.sessionToken);
        }
        if (stJson.state.bootBenchmark) {
          updateBootAndSecurityUI(stJson.state.bootBenchmark);
        }
      }
      // Load encrypted RTMPS URL & Stream Key from Windows DPAPI Vault (migrating any legacy localStorage entry)
      const headers = {};
      if (window.xlCamAudioPro.getSessionToken()) {
        headers["X-XL-Session-Token"] = window.xlCamAudioPro.getSessionToken();
      }
      const vRes = await fetch("/security/ingest-vault", { headers });
      const vData = await vRes.json();
      const urlIn = document.getElementById("rtmpsUrlInput");
      const keyIn = document.getElementById("rtmpsKeyInput");
      if (vData && vData.ok) {
        if (vData.rtmpsUrl && urlIn && !urlIn.value) urlIn.value = vData.rtmpsUrl;
        if (vData.streamKey && keyIn && !keyIn.value) keyIn.value = vData.streamKey;
      }
      // Clean legacy plaintext localStorage key if present
      try {
        const legacyUrl = localStorage.getItem("xl_rtmps_server_url");
        if (legacyUrl) {
          if (urlIn && !urlIn.value) urlIn.value = legacyUrl;
          localStorage.removeItem("xl_rtmps_server_url");
        }
      } catch (e) {}
    } catch (e) {}

    // Trigger non-blocking Boot Auto-Tuner with client WebGL2 + Audio topology hints
    const report = await window.xlCamAudioPro.runBootAutoTuneSync("", false);
    if (report) updateBootAndSecurityUI(report);
    syncAllV35Controls();
  }

  function initV35Ui() {
    injectStyles();
    mountHeaderSecurityPill();
    mountGreyCardReticleOverlay();
    mountEzModeControls();
    mountProCameraControls();
    mountProAudioControls();
    bindAllEvents();
    syncAllV35Controls();
    initSecurityVaultAndBootTune();
  }

  window.xlSyncV35SensorBadge = function (info) {
    const el = document.getElementById("v35ActiveSensorBadge");
    if (el && info && info.badge) el.textContent = info.badge;
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initV35Ui);
  } else {
    initV35Ui();
  }
})();
