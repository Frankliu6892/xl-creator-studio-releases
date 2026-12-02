/* ============================================================================
 * XL Creator Studio v3.5.0 — 4K Camera Engine, 18% Grey Card Calibrator,
 * WebGL2 Image Enhancers, UVC Lens Controls & Modular TTLS Audio DSP
 * ============================================================================ */
(function () {
  "use strict";

  const STORAGE_KEY = "xl_v35_cam_audio_config_v1";

  const SCENE_PRESETS = {
    auto_smart: { sharpness: 22, brightness: 4, contrast: 6, saturation: 5, warmth: 0, denoise: 12, skinSmooth: 0 },
    true_color: { sharpness: 16, brightness: 0, contrast: 2, saturation: 0, warmth: 0, denoise: 8, skinSmooth: 0 },
    crisp_macro: { sharpness: 58, brightness: 4, contrast: 12, saturation: 4, warmth: 0, denoise: 6, skinSmooth: 0 },
    bright_rescue: { sharpness: 24, brightness: 22, contrast: 10, saturation: 8, warmth: 6, denoise: 42, skinSmooth: 14 }
  };

  const DEFAULT_STATE = {
    // Boot Auto-Tuner & Manual Overrides
    autoTuneApplied: false,
    manualResOverride: false,
    bootTier: "A",
    sessionToken: "",

    // Camera Resolution, FPS & Lossless 4K Crop
    inputRes: "auto", // auto | 4k | 2k | 1080p | 720p
    fps: 30, // 24 | 30 | 60
    outputRes: "1080p", // 1080p (1080x1920) | 2k (1440x2560) | 4k (2160x3840)
    sensorZoom: 1.0, // 1.0 .. 2.5 lossless pre-canvas sensor crop
    hdmiRange: "full", // full (0-255) | limited (16-235 -> 0-255 broadcast expand)

    // TTLS-Style Image Enhancers
    scenePreset: "auto_smart",
    sharpness: 22, // 0..100
    brightness: 4, // -50..50
    contrast: 6, // -50..50
    saturation: 5, // -50..50
    warmth: 0, // -50..50
    denoise: 12, // 0..100
    skinSmooth: 0, // 0..100

    // 18% Neutral Grey Card Calibration
    greyCard: {
      calibrated: false,
      mode: "grey18", // grey18 (WB + 18% Exposure) | white90 (WB + 90% White) | wb_only (Chromatic WB Only)
      gainR: 1.0,
      gainG: 1.0,
      gainB: 1.0,
      expMult: 1.0,
      measuredKelvin: 5600,
      sampledRgb: [128, 128, 128]
    },

    // UVC Hardware Sensor Controls
    uvc: {
      focusLocked: false,
      focusDistance: 0,
      exposureLocked: false,
      exposureValue: 0,
      wbLocked: false,
      kelvin: 5200
    },

    // Modular TTLS Audio DSP
    audio: {
      noiseReduction: "clean", // off | clean | strong | max_ai
      echoCancellation: "auto", // auto | on | off
      noiseGateEnabled: true,
      noiseGateDb: -48, // -60 .. -25
      loudnessLock: true, // -14 LUFS auto-leveler
      clarity: 55, // 0..100
      warmth: 50, // 0..100
      deEsser: 52 // 0..100
    }
  };

  function cloneJson(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  let state = cloneJson(DEFAULT_STATE);
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && typeof saved === "object") {
      state = Object.assign(cloneJson(DEFAULT_STATE), saved);
      state.greyCard = Object.assign(cloneJson(DEFAULT_STATE.greyCard), saved.greyCard || {});
      state.uvc = Object.assign(cloneJson(DEFAULT_STATE.uvc), saved.uvc || {});
      state.audio = Object.assign(cloneJson(DEFAULT_STATE.audio), saved.audio || {});
    }
  } catch (e) {}

  function persistState() {
    try {
      const toSave = cloneJson(state);
      delete toSave.sessionToken;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch (e) {}
  }

  // ==========================================================================
  // 1. WebGL2 Zero-Latency Camera Image Enhancer + Grey Card Linear Colorimeter
  // ==========================================================================
  let glCanvas = null;
  let gl = null;
  let glProgram = null;
  let glTex = null;
  let glUniforms = null;
  let glFailed = false;

  const VERT_SRC = `#version 300 es
    in vec2 a_pos;
    out vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      v_uv.y = 1.0 - v_uv.y;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const FRAG_SRC = `#version 300 es
    precision highp float;
    in vec2 v_uv;
    out vec4 outColor;

    uniform sampler2D u_tex;
    uniform vec2 u_texel;
    uniform vec3 u_wbGain;
    uniform float u_expMult;
    uniform float u_brightness;
    uniform float u_contrast;
    uniform float u_saturation;
    uniform float u_warmth;
    uniform float u_sharpness;
    uniform float u_denoise;
    uniform float u_skinSmooth;
    uniform float u_hdmiExpand;

    vec3 srgbToLinear(vec3 c) {
      return pow(max(c, vec3(0.0)), vec3(2.2));
    }
    vec3 linearToSrgb(vec3 c) {
      return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));
    }

    float skinMask(vec3 rgb) {
      // YCbCr skin-chromaticity detector: softens skin pores while keeping product text & eyes sharp
      float y  =  0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b;
      float cb = -0.1687 * rgb.r - 0.3313 * rgb.g + 0.5 * rgb.b + 0.5;
      float cr =  0.5 * rgb.r - 0.4187 * rgb.g - 0.0813 * rgb.b + 0.5;
      float cbFit = 1.0 - smoothstep(0.05, 0.14, abs(cb - 0.40));
      float crFit = 1.0 - smoothstep(0.05, 0.14, abs(cr - 0.60));
      float lumaFit = smoothstep(0.08, 0.22, y) * (1.0 - smoothstep(0.88, 0.98, y));
      return clamp(cbFit * crFit * lumaFit, 0.0, 1.0);
    }

    void main() {
      vec3 center = texture(u_tex, v_uv).rgb;
      vec3 n = texture(u_tex, v_uv + vec2(0.0, -u_texel.y)).rgb;
      vec3 s = texture(u_tex, v_uv + vec2(0.0,  u_texel.y)).rgb;
      vec3 e = texture(u_tex, v_uv + vec2( u_texel.x, 0.0)).rgb;
      vec3 w = texture(u_tex, v_uv + vec2(-u_texel.x, 0.0)).rgb;

      vec3 col = center;
      if (u_hdmiExpand > 0.5) {
        col = clamp((col - vec3(16.0 / 255.0)) * (255.0 / 219.0), 0.0, 1.0);
      }

      // 1. Edge-preserving spatial denoise + portrait skin polish
      float blurNeed = max(u_denoise, u_skinSmooth);
      if (blurNeed > 0.005) {
        vec3 nw = texture(u_tex, v_uv + vec2(-u_texel.x, -u_texel.y) * 1.5).rgb;
        vec3 ne = texture(u_tex, v_uv + vec2( u_texel.x, -u_texel.y) * 1.5).rgb;
        vec3 sw = texture(u_tex, v_uv + vec2(-u_texel.x,  u_texel.y) * 1.5).rgb;
        vec3 se = texture(u_tex, v_uv + vec2( u_texel.x,  u_texel.y) * 1.5).rgb;

        vec3 sum = center * 0.24;
        float wSum = 0.24;
        vec3 samples[8] = vec3[8](n, s, e, w, nw, ne, sw, se);
        for (int i = 0; i < 8; i++) {
          float diff = length(samples[i] - center);
          float bw = exp(-diff * diff * 26.0) * 0.12;
          sum += samples[i] * bw;
          wSum += bw;
        }
        vec3 bilateral = sum / max(wSum, 0.001);
        float sMask = skinMask(center);
        float mixAmt = clamp(u_denoise * 0.55 + u_skinSmooth * 0.68 * sMask, 0.0, 0.82);
        col = mix(col, bilateral, mixAmt);
      }

      // 2. Edge-aware unsharp mask (reduced automatically on soft skin if skinSmooth > 0, full strength on product labels)
      if (u_sharpness > 0.005) {
        vec3 blurCross = (n + s + e + w) * 0.25;
        vec3 detail = col - blurCross;
        float sAtten = 1.0 - (u_skinSmooth * 0.65 * skinMask(center));
        col = clamp(col + detail * (u_sharpness * 1.65 * sAtten), 0.0, 1.0);
      }

      // 3. 18% Grey Card Von Kries Linear Chromatic White Balance + Exposure Normalization
      vec3 lin = srgbToLinear(col);
      lin *= u_wbGain * u_expMult;
      col = linearToSrgb(clamp(lin, 0.0, 1.4));

      // 4. Warmth / Kelvin fine trim
      if (abs(u_warmth) > 0.002) {
        col.r += u_warmth * 0.085;
        col.g += u_warmth * 0.018;
        col.b -= u_warmth * 0.095;
      }

      // 5. Brightness & Contrast
      col += u_brightness * 0.28;
      col = (col - 0.5) * (1.0 + u_contrast * 0.85) + 0.5;

      // 6. Luma-preserving Saturation
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, 1.0 + u_saturation * 0.95);

      outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `;

  function compileShader(ctxGl, type, src) {
    const sh = ctxGl.createShader(type);
    ctxGl.shaderSource(sh, src);
    ctxGl.compileShader(sh);
    if (!ctxGl.getShaderParameter(sh, ctxGl.COMPILE_STATUS)) {
      const log = ctxGl.getShaderInfoLog(sh);
      ctxGl.deleteShader(sh);
      throw new Error(log || "Shader compile error");
    }
    return sh;
  }

  function ensureWebGlPipeline(w, h) {
    if (glFailed) return false;
    if (gl && typeof gl.isContextLost === "function" && gl.isContextLost()) {
      glFailed = true;
      gl = null;
      glProgram = null;
      return false;
    }
    try {
      if (!glCanvas) {
        glCanvas = document.createElement("canvas");
        glCanvas.width = w;
        glCanvas.height = h;
        glCanvas.addEventListener("webglcontextlost", (ev) => {
          ev.preventDefault();
          glFailed = true;
          gl = null;
          glProgram = null;
          glTex = null;
        });
        glCanvas.addEventListener("webglcontextrestored", () => {
          glFailed = false;
          glCanvas = null;
          gl = null;
          glProgram = null;
          glTex = null;
        });
        gl = glCanvas.getContext("webgl2", {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          premultipliedAlpha: false,
          preserveDrawingBuffer: true
        });
        if (!gl) {
          glFailed = true;
          return false;
        }
        const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
        const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
        glProgram = gl.createProgram();
        gl.attachShader(glProgram, vs);
        gl.attachShader(glProgram, fs);
        gl.linkProgram(glProgram);
        if (!gl.getProgramParameter(glProgram, gl.LINK_STATUS)) {
          throw new Error("WebGL2 program link failed");
        }
        gl.useProgram(glProgram);

        const quad = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
          gl.STATIC_DRAW
        );
        const posLoc = gl.getAttribLocation(glProgram, "a_pos");
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

        glTex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, glTex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

        glUniforms = {
          tex: gl.getUniformLocation(glProgram, "u_tex"),
          texel: gl.getUniformLocation(glProgram, "u_texel"),
          wbGain: gl.getUniformLocation(glProgram, "u_wbGain"),
          expMult: gl.getUniformLocation(glProgram, "u_expMult"),
          brightness: gl.getUniformLocation(glProgram, "u_brightness"),
          contrast: gl.getUniformLocation(glProgram, "u_contrast"),
          saturation: gl.getUniformLocation(glProgram, "u_saturation"),
          warmth: gl.getUniformLocation(glProgram, "u_warmth"),
          sharpness: gl.getUniformLocation(glProgram, "u_sharpness"),
          denoise: gl.getUniformLocation(glProgram, "u_denoise"),
          skinSmooth: gl.getUniformLocation(glProgram, "u_skinSmooth"),
          hdmiExpand: gl.getUniformLocation(glProgram, "u_hdmiExpand")
        };
      }
      if (glCanvas.width !== w || glCanvas.height !== h) {
        glCanvas.width = w;
        glCanvas.height = h;
      }
      return true;
    } catch (e) {
      glFailed = true;
      return false;
    }
  }

  function hasActiveImageEnhancements() {
    const gc = state.greyCard || {};
    if (gc.calibrated) return true;
    if (state.hdmiRange === "limited") return true;
    return (
      Math.abs(state.sharpness) > 0.5 ||
      Math.abs(state.brightness) > 0.5 ||
      Math.abs(state.contrast) > 0.5 ||
      Math.abs(state.saturation) > 0.5 ||
      Math.abs(state.warmth) > 0.5 ||
      Math.abs(state.denoise) > 0.5 ||
      Math.abs(state.skinSmooth) > 0.5
    );
  }

  function processCroppedStageFrame(cropCanvas) {
    if (!cropCanvas || !hasActiveImageEnhancements()) return cropCanvas;
    const w = cropCanvas.width;
    const h = cropCanvas.height;
    const gc = state.greyCard || DEFAULT_STATE.greyCard;

    // Saver shader mode on Tier C low-spec devices falls back to ultra-fast 2D filter
    if (state.shaderQuality === "saver" || !ensureWebGlPipeline(w, h)) {
      const ctx2d = cropCanvas.getContext("2d");
      if (ctx2d && (Math.abs(state.brightness) > 1 || Math.abs(state.contrast) > 1 || Math.abs(state.saturation) > 1)) {
        const b = Math.max(40, 100 + state.brightness * 0.6);
        const c = Math.max(50, 100 + state.contrast * 0.8);
        const s = Math.max(20, 100 + state.saturation * 0.9);
        ctx2d.save();
        ctx2d.filter = `brightness(${b}%) contrast(${c}%) saturate(${s}%)`;
        ctx2d.drawImage(cropCanvas, 0, 0);
        ctx2d.restore();
      }
      return cropCanvas;
    }

    gl.viewport(0, 0, w, h);
    gl.useProgram(glProgram);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, glTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cropCanvas);

    gl.uniform1i(glUniforms.tex, 0);
    gl.uniform2f(glUniforms.texel, 1.0 / w, 1.0 / h);
    gl.uniform3f(
      glUniforms.wbGain,
      gc.calibrated ? Number(gc.gainR) || 1.0 : 1.0,
      gc.calibrated ? Number(gc.gainG) || 1.0 : 1.0,
      gc.calibrated ? Number(gc.gainB) || 1.0 : 1.0
    );
    gl.uniform1f(glUniforms.expMult, gc.calibrated ? Number(gc.expMult) || 1.0 : 1.0);
    gl.uniform1f(glUniforms.brightness, (Number(state.brightness) || 0) / 100);
    gl.uniform1f(glUniforms.contrast, (Number(state.contrast) || 0) / 100);
    gl.uniform1f(glUniforms.saturation, (Number(state.saturation) || 0) / 100);
    gl.uniform1f(glUniforms.warmth, (Number(state.warmth) || 0) / 100);
    gl.uniform1f(glUniforms.sharpness, Math.max(0, Number(state.sharpness) || 0) / 100);
    gl.uniform1f(glUniforms.denoise, Math.max(0, Number(state.denoise) || 0) / 100);
    gl.uniform1f(glUniforms.skinSmooth, Math.max(0, Number(state.skinSmooth) || 0) / 100);
    gl.uniform1f(glUniforms.hdmiExpand, state.hdmiRange === "limited" ? 1.0 : 0.0);

    gl.drawArrays(gl.TRIANGLES, 0, 6);

    const outCtx = cropCanvas.getContext("2d");
    if (outCtx) {
      outCtx.clearRect(0, 0, w, h);
      outCtx.drawImage(glCanvas, 0, 0, w, h);
    }
    return cropCanvas;
  }

  // ==========================================================================
  // 2. 18% Neutral Grey Card Calibrator (Center Target Reticle + Stage Eyedropper)
  // ==========================================================================
  let sampleCanvas = null;
  let sampleCtx = null;
  let greyCardEyedropperArmed = false;
  let greyCardReticleState = { active: false, countdown: 0, normX: 0.5, normY: 0.5 };

  function estimateKelvinFromLinearRatio(rLin, bLin) {
    // Maps ambient illuminant R/B ratio to approximate Correlated Color Temperature (2600K..8500K)
    const ratio = rLin / Math.max(0.02, bLin);
    // Warm 3000K light has high R/B (~1.65); Cool 7500K light has low R/B (~0.75); 5500K neutral ~1.0
    const est = Math.round(5500 / Math.pow(Math.max(0.35, Math.min(2.6, ratio)), 0.88));
    return Math.max(2600, Math.min(8500, Math.round(est / 50) * 50));
  }

  function calibrateGreyCardFromSource(sourceEl, normX = 0.5, normY = 0.5, refMode = null) {
    const mode = refMode || (state.greyCard && state.greyCard.mode) || "grey18";
    const srcW = (sourceEl && (sourceEl.videoWidth || sourceEl.width)) || 0;
    const srcH = (sourceEl && (sourceEl.videoHeight || sourceEl.height)) || 0;
    if (!sourceEl || srcW < 16 || srcH < 16) {
      return { ok: false, error: "Connect a live camera feed before calibrating with a grey card." };
    }

    if (!sampleCanvas) {
      sampleCanvas = document.createElement("canvas");
      sampleCanvas.width = 64;
      sampleCanvas.height = 64;
      sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
    }

    const patchW = Math.max(12, Math.min(120, Math.round(srcW * 0.06)));
    const patchH = Math.max(12, Math.min(120, Math.round(srcH * 0.06)));
    const sx = Math.max(0, Math.min(srcW - patchW, Math.round(normX * srcW - patchW / 2)));
    const sy = Math.max(0, Math.min(srcH - patchH, Math.round(normY * srcH - patchH / 2)));

    sampleCtx.clearRect(0, 0, 64, 64);
    sampleCtx.drawImage(sourceEl, sx, sy, patchW, patchH, 0, 0, 64, 64);
    const data = sampleCtx.getImageData(0, 0, 64, 64).data;

    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let validCount = 0;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      // Exclude specular glare (>249) and crushed shadow (<8) outliers
      if (Math.max(r, g, b) <= 249 && Math.min(r, g, b) >= 8) {
        sumR += r;
        sumG += g;
        sumB += b;
        validCount++;
      }
    }

    if (validCount < 40) {
      return {
        ok: false,
        error: "Grey card patch is clipped or too dark — tilt card slightly to avoid light glare and retry."
      };
    }

    const avgR = sumR / validCount;
    const avgG = sumG / validCount;
    const avgB = sumB / validCount;

    const rLin = Math.pow(avgR / 255, 2.2);
    const gLin = Math.pow(avgG / 255, 2.2);
    const bLin = Math.pow(avgB / 255, 2.2);

    const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
    // Anchor green = 1.0 to preserve sensor SNR and compute linear Von Kries chromatic neutrality gains
    // In linear (gamma 2.2) space, 2700K..8000K illuminants span ~[0.30 .. 3.20]
    const gainR = Number(clamp(gLin / Math.max(0.003, rLin), 0.28, 3.40).toFixed(4));
    const gainG = 1.0;
    const gainB = Number(clamp(gLin / Math.max(0.003, bLin), 0.28, 3.40).toFixed(4));

    // Measured linear luminance after white balance
    const yMeasured = 0.2126 * (rLin * gainR) + 0.7152 * gLin + 0.0722 * (bLin * gainB);
    let expMult = 1.0;
    if (mode === "grey18") {
      // Standard 18% reflectance middle-grey card targets Y_linear = 0.184 (~119/255 sRGB)
      expMult = Number(clamp(0.184 / Math.max(0.015, yMeasured), 0.58, 1.85).toFixed(3));
    } else if (mode === "white90") {
      // 90% matte white reference sheet targets Y_linear = 0.76 (~225/255 sRGB)
      expMult = Number(clamp(0.76 / Math.max(0.05, yMeasured), 0.58, 1.65).toFixed(3));
    }

    const measuredKelvin = estimateKelvinFromLinearRatio(rLin, bLin);

    state.greyCard = {
      calibrated: true,
      mode,
      gainR,
      gainG,
      gainB,
      expMult,
      measuredKelvin,
      sampledRgb: [Math.round(avgR), Math.round(avgG), Math.round(avgB)]
    };
    greyCardEyedropperArmed = false;
    greyCardReticleState.active = false;
    persistState();
    notifyUiListeners();

    return {
      ok: true,
      greyCard: cloneJson(state.greyCard),
      summary: `Grey Card Locked • ~${measuredKelvin}K (R×${gainR.toFixed(2)} B×${gainB.toFixed(2)}${expMult !== 1 ? ` Exp×${expMult.toFixed(2)}` : ""})`
    };
  }

  function resetGreyCard() {
    const keepMode = (state.greyCard && state.greyCard.mode) || "grey18";
    state.greyCard = Object.assign(cloneJson(DEFAULT_STATE.greyCard), { mode: keepMode });
    greyCardEyedropperArmed = false;
    greyCardReticleState.active = false;
    persistState();
    notifyUiListeners();
  }

  // ==========================================================================
  // 3. 4K / 2K / 1080p / 60fps Constraint Ladder & Output Canvas Scaling
  // ==========================================================================
  function getTargetInputDimensions() {
    const mode = state.inputRes === "auto"
      ? (state.bootRecommendedInputRes || "4k")
      : state.inputRes;
    if (mode === "4k") return { width: 3840, height: 2160, label: "4K UHD" };
    if (mode === "2k") return { width: 2560, height: 1440, label: "2K QHD" };
    if (mode === "720p") return { width: 1280, height: 720, label: "720p HD" };
    return { width: 1920, height: 1080, label: "1080p FHD" };
  }

  function buildVideoConstraintVariants(deviceId) {
    const target = getTargetInputDimensions();
    const targetFps = Math.max(24, Math.min(60, Number(state.fps) || 30));
    const ladder = [];
    const baseDev = deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "user" };

    if (target.height >= 2160) {
      ladder.push(Object.assign({}, baseDev, { width: { ideal: 3840 }, height: { ideal: 2160 }, frameRate: { ideal: targetFps } }));
      ladder.push(Object.assign({}, baseDev, { width: { ideal: 2560 }, height: { ideal: 1440 }, frameRate: { ideal: targetFps } }));
    } else if (target.height >= 1440) {
      ladder.push(Object.assign({}, baseDev, { width: { ideal: 2560 }, height: { ideal: 1440 }, frameRate: { ideal: targetFps } }));
    }
    if (target.height >= 1080) {
      ladder.push(Object.assign({}, baseDev, { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: targetFps } }));
    }
    ladder.push(Object.assign({}, baseDev, { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: Math.min(30, targetFps) } }));
    ladder.push(Object.assign({}, baseDev));
    return ladder;
  }

  function getOutputDimensions(modeOverride) {
    const m = modeOverride || state.outputRes || "1080p";
    if (m === "4k") return { width: 2160, height: 3840, scale: 2.0, label: "4K (2160×3840)" };
    if (m === "2k") return { width: 1440, height: 2560, scale: 1440 / 1080, label: "2K (1440×2560)" };
    if (m === "720p") return { width: 720, height: 1280, scale: 720 / 1080, label: "720p (720×1280)" };
    return { width: 1080, height: 1920, scale: 1.0, label: "1080p (1080×1920)" };
  }

  function applyCanvasOutputDimensions(camCanvas, cropCanvas, maskCanvas, modeOverride) {
    const dims = getOutputDimensions(modeOverride);
    if (camCanvas && (camCanvas.width !== dims.width || camCanvas.height !== dims.height)) {
      camCanvas.width = dims.width;
      camCanvas.height = dims.height;
    }
    if (cropCanvas && (cropCanvas.width !== dims.width || cropCanvas.height !== dims.height)) {
      cropCanvas.width = dims.width;
      cropCanvas.height = dims.height;
    }
    if (maskCanvas && (maskCanvas.width !== dims.width || maskCanvas.height !== dims.height)) {
      maskCanvas.width = dims.width;
      maskCanvas.height = dims.height;
    }
    return dims;
  }

  // ==========================================================================
  // 4. UVC Hardware Lens & Sensor Capabilities (Focus, Exposure, Kelvin WB)
  // ==========================================================================
  let activeVideoTrackRef = null;
  let lastUvcCapabilities = null;
  let lastTrackSettings = null;

  function inspectVideoTrack(videoStream) {
    const track = videoStream && videoStream.getVideoTracks ? videoStream.getVideoTracks()[0] : null;
    activeVideoTrackRef = track || null;
    lastUvcCapabilities = null;
    lastTrackSettings = null;
    if (!track) return { hasTrack: false };

    try {
      if (typeof track.getSettings === "function") {
        lastTrackSettings = track.getSettings() || {};
      }
      if (typeof track.getCapabilities === "function") {
        lastUvcCapabilities = track.getCapabilities() || {};
      }
    } catch (e) {}

    const w = (lastTrackSettings && lastTrackSettings.width) || 0;
    const h = (lastTrackSettings && lastTrackSettings.height) || 0;
    const fps = Math.round((lastTrackSettings && lastTrackSettings.frameRate) || 30);
    const maxCapH = (lastUvcCapabilities && lastUvcCapabilities.height && lastUvcCapabilities.height.max) || h;
    const is4kFeed = Math.max(w, h) >= 3800 || Math.min(w, h) >= 2100;
    const outDims = getOutputDimensions();

    const badge = w && h
      ? `${w}×${h} @ ${fps}fps${is4kFeed && outDims.width === 1080 ? " • 4K->1080p Supersampled" : ""}`
      : "Camera Ready";

    return {
      hasTrack: true,
      label: track.label || "",
      width: w,
      height: h,
      fps,
      maxCapHeight: maxCapH,
      is4kFeed,
      badge,
      supportsManualFocus: Boolean(
        lastUvcCapabilities &&
        Array.isArray(lastUvcCapabilities.focusMode) &&
        lastUvcCapabilities.focusMode.includes("manual") &&
        lastUvcCapabilities.focusDistance
      ),
      focusRange: (lastUvcCapabilities && lastUvcCapabilities.focusDistance) || null,
      supportsManualExposure: Boolean(
        lastUvcCapabilities &&
        ((Array.isArray(lastUvcCapabilities.exposureMode) && lastUvcCapabilities.exposureMode.includes("manual")) ||
          lastUvcCapabilities.exposureCompensation)
      ),
      exposureRange:
        (lastUvcCapabilities && (lastUvcCapabilities.exposureCompensation || lastUvcCapabilities.exposureTime)) || null,
      supportsManualWb: Boolean(
        lastUvcCapabilities &&
        Array.isArray(lastUvcCapabilities.whiteBalanceMode) &&
        lastUvcCapabilities.whiteBalanceMode.includes("manual") &&
        lastUvcCapabilities.colorTemperature
      ),
      wbKelvinRange: (lastUvcCapabilities && lastUvcCapabilities.colorTemperature) || null
    };
  }

  async function applyUvcHardwareConstraints() {
    if (!activeVideoTrackRef || typeof activeVideoTrackRef.applyConstraints !== "function") return false;
    const caps = lastUvcCapabilities || {};
    const adv = {};

    if (Array.isArray(caps.focusMode)) {
      if (state.uvc.focusLocked && caps.focusMode.includes("manual")) {
        adv.focusMode = "manual";
        if (caps.focusDistance && Number.isFinite(Number(state.uvc.focusDistance))) {
          const r = caps.focusDistance;
          adv.focusDistance = Math.max(r.min || 0, Math.min(r.max || 1000, Number(state.uvc.focusDistance)));
        }
      } else if (caps.focusMode.includes("continuous")) {
        adv.focusMode = "continuous";
      }
    }

    if (Array.isArray(caps.whiteBalanceMode)) {
      if (state.uvc.wbLocked && caps.whiteBalanceMode.includes("manual")) {
        adv.whiteBalanceMode = "manual";
        if (caps.colorTemperature) {
          const r = caps.colorTemperature;
          adv.colorTemperature = Math.max(r.min || 2800, Math.min(r.max || 7500, Number(state.uvc.kelvin) || 5200));
        }
      } else if (caps.whiteBalanceMode.includes("continuous")) {
        adv.whiteBalanceMode = "continuous";
      }
    }

    if (Array.isArray(caps.exposureMode)) {
      if (state.uvc.exposureLocked && caps.exposureMode.includes("manual")) {
        adv.exposureMode = "manual";
      } else if (caps.exposureMode.includes("continuous")) {
        adv.exposureMode = "continuous";
      }
    }
    if (state.uvc.exposureLocked && caps.exposureCompensation && Number.isFinite(Number(state.uvc.exposureValue))) {
      const r = caps.exposureCompensation;
      adv.exposureCompensation = Math.max(r.min ?? -2, Math.min(r.max ?? 2, Number(state.uvc.exposureValue)));
    }

    if (Object.keys(adv).length === 0) return false;
    try {
      await activeVideoTrackRef.applyConstraints({ advanced: [adv] });
      return true;
    } catch (e) {
      return false;
    }
  }

  async function openWindowsCameraDriverDialog(baseHost = "") {
    const label = (activeVideoTrackRef && activeVideoTrackRef.label) || "";
    const headers = { "Content-Type": "application/json" };
    if (state.sessionToken) headers["X-XL-Session-Token"] = state.sessionToken;
    const res = await fetch(`${baseHost}/camera/open-driver-dialog`, {
      method: "POST",
      headers,
      body: JSON.stringify({ label })
    });
    return res.json();
  }

  // ==========================================================================
  // 5. Modular TTLS Audio DSP (Noise Reduction, Echo Cancellation, Gate & 3s Check)
  // ==========================================================================
  let activeAudioTrackRef = null;
  let audioGateWorkletNode = null;
  let humFilter60 = null;
  let humFilter120 = null;
  let detectedHeadphonesOutput = false;

  function detectHeadphoneTopology(devices, selectedSinkId = "") {
    const outputs = (devices || []).filter((d) => d.kind === "audiooutput");
    const chosen = selectedSinkId
      ? outputs.find((d) => d.deviceId === selectedSinkId)
      : outputs.find((d) => d.deviceId === "default") || outputs[0];
    const lbl = (chosen && chosen.label) || "";
    detectedHeadphonesOutput = /headphone|headset|earbud|airpod|galaxy buds|iem|usb audio|scarlett|rode|shure|wave|goxlr/i.test(lbl);
    return detectedHeadphonesOutput;
  }

  function resolveEffectiveEchoCancellation() {
    if (state.audio.echoCancellation === "on") return true;
    if (state.audio.echoCancellation === "off") return false;
    // 'auto': OFF when headphones/earbuds/studio interface detected (preserves full vocal body); ON on open speakers
    return !detectedHeadphonesOutput;
  }

  function resolveBrowserNoiseSuppressionFlag() {
    return state.audio.noiseReduction === "strong" || state.audio.noiseReduction === "max_ai";
  }

  function buildAudioGetUserMediaConstraints(preferredAudioId) {
    const base = {
      echoCancellation: resolveEffectiveEchoCancellation(),
      noiseSuppression: resolveBrowserNoiseSuppressionFlag(),
      autoGainControl: false,
      sampleRate: 48000
    };
    if (preferredAudioId) base.deviceId = { exact: preferredAudioId };
    return base;
  }

  async function hotApplyAudioTrackConstraints(mediaStream) {
    const track = mediaStream && mediaStream.getAudioTracks ? mediaStream.getAudioTracks()[0] : activeAudioTrackRef;
    if (track) activeAudioTrackRef = track;
    if (!activeAudioTrackRef || typeof activeAudioTrackRef.applyConstraints !== "function") return false;
    try {
      await activeAudioTrackRef.applyConstraints({
        echoCancellation: resolveEffectiveEchoCancellation(),
        noiseSuppression: resolveBrowserNoiseSuppressionFlag(),
        autoGainControl: false
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  const registeredWorkletContexts = typeof WeakSet !== "undefined" ? new WeakSet() : null;

  async function createStudioNoiseGateNode(audioCtx) {
    if (!audioCtx) return null;
    // Disconnect any previous filter/gate chain before rebuilding on mic/camera reconnect (H-03)
    if (humFilter60) {
      try { humFilter60.disconnect(); } catch (e) {}
      humFilter60 = null;
    }
    if (humFilter120) {
      try { humFilter120.disconnect(); } catch (e) {}
      humFilter120 = null;
    }
    if (audioGateWorkletNode) {
      try { audioGateWorkletNode.disconnect(); } catch (e) {}
      audioGateWorkletNode = null;
    }

    // AC Mains 60Hz & 120Hz hum notch filters + AudioWorklet downward expander/noise-gate
    humFilter60 = audioCtx.createBiquadFilter();
    humFilter60.type = "notch";
    humFilter60.frequency.value = 60;
    humFilter60.Q.value = 12;

    humFilter120 = audioCtx.createBiquadFilter();
    humFilter120.type = "notch";
    humFilter120.frequency.value = 120;
    humFilter120.Q.value = 12;

    if (audioCtx.audioWorklet && typeof Blob !== "undefined" && typeof URL !== "undefined") {
      try {
        const alreadyRegistered = registeredWorkletContexts && registeredWorkletContexts.has(audioCtx);
        if (!alreadyRegistered) {
          const workletCode = `
            class XlBroadcastNoiseGateProcessor extends AudioWorkletProcessor {
              static get parameterDescriptors() {
                return [
                  { name: 'thresholdLinear', defaultValue: 0.004, minValue: 0.0001, maxValue: 0.2 },
                  { name: 'floorGain', defaultValue: 0.18, minValue: 0.0, maxValue: 1.0 },
                  { name: 'enabled', defaultValue: 1, minValue: 0, maxValue: 1 }
                ];
              }
              constructor() {
                super();
                this.env = 0;
                this.gain = 1;
              }
              process(inputs, outputs, parameters) {
                const input = inputs[0];
                const output = outputs[0];
                if (!input || !input[0] || !output || !output[0]) return true;
                const enabled = parameters.enabled[0] >= 0.5;
                const thresh = parameters.thresholdLinear[0];
                const floorG = parameters.floorGain[0];
                const attackCoeff = 0.015;
                const releaseCoeff = 0.00045;
                for (let ch = 0; ch < output.length; ch++) {
                  const inCh = input[Math.min(ch, input.length - 1)];
                  const outCh = output[ch];
                  for (let i = 0; i < inCh.length; i++) {
                    const s = inCh[i];
                    if (!enabled) {
                      outCh[i] = s;
                      continue;
                    }
                    const absS = Math.abs(s);
                    this.env = absS > this.env
                      ? this.env + (absS - this.env) * 0.08
                      : this.env + (absS - this.env) * 0.002;
                    const targetG = this.env >= thresh
                      ? 1.0
                      : Math.max(floorG, (this.env / Math.max(0.0001, thresh)) * 0.85);
                    this.gain = targetG > this.gain
                      ? this.gain + (targetG - this.gain) * attackCoeff
                      : this.gain + (targetG - this.gain) * releaseCoeff;
                    outCh[i] = s * this.gain;
                  }
                }
                return true;
              }
            }
            registerProcessor('xl-broadcast-noise-gate', XlBroadcastNoiseGateProcessor);
          `;
          const blobUrl = URL.createObjectURL(new Blob([workletCode], { type: "application/javascript" }));
          await audioCtx.audioWorklet.addModule(blobUrl);
          URL.revokeObjectURL(blobUrl);
          if (registeredWorkletContexts) registeredWorkletContexts.add(audioCtx);
        }
        audioGateWorkletNode = new AudioWorkletNode(audioCtx, "xl-broadcast-noise-gate");
      } catch (e) {
        audioGateWorkletNode = null;
      }
    }

    if (!audioGateWorkletNode) {
      audioGateWorkletNode = audioCtx.createGain();
    }

    humFilter60.connect(humFilter120);
    humFilter120.connect(audioGateWorkletNode);
    syncAudioWorkletParams();

    return {
      inputNode: humFilter60,
      outputNode: audioGateWorkletNode
    };
  }

  function syncAudioWorkletParams() {
    if (!audioGateWorkletNode || !audioGateWorkletNode.parameters) return;
    const nr = state.audio.noiseReduction || "clean";
    const gateOn = Boolean(state.audio.noiseGateEnabled || nr !== "off");
    const db = Number(state.audio.noiseGateDb) || -48;
    const effDb = nr === "max_ai" ? Math.max(db, -42) : nr === "strong" ? Math.max(db, -45) : db;
    const threshLin = Math.pow(10, effDb / 20);
    const floorGain = nr === "off" && !state.audio.noiseGateEnabled
      ? 1.0
      : nr === "max_ai"
      ? 0.04
      : nr === "strong"
      ? 0.09
      : nr === "clean"
      ? 0.22
      : 0.12;

    const pEn = audioGateWorkletNode.parameters.get("enabled");
    const pTh = audioGateWorkletNode.parameters.get("thresholdLinear");
    const pFl = audioGateWorkletNode.parameters.get("floorGain");
    if (pEn) pEn.value = gateOn ? 1 : 0;
    if (pTh) pTh.value = threshLin;
    if (pFl) pFl.value = floorGain;
  }

  function applyToneSlidersToStudioChain(nodes = {}) {
    // Maps 0..100 Clarity, Warmth, De-Esser & Loudness Lock onto the Studio Web Audio Biquad/Compressor chain
    const clarityOffset = ((Number(state.audio.clarity ?? 55) - 50) / 50) * 3.5; // -3.5 .. +3.5 dB
    const warmthOffset = ((Number(state.audio.warmth ?? 50) - 50) / 50) * 3.2; // -3.2 .. +3.2 dB
    const deEssStrength = (Number(state.audio.deEsser ?? 52) / 100) * -6.5; // 0 .. -6.5 dB

    if (nodes.presenceFilter) nodes.presenceFilter.gain.value = Number((2.8 + clarityOffset).toFixed(2));
    if (nodes.airFilter) nodes.airFilter.gain.value = Number((2.5 + clarityOffset * 0.85).toFixed(2));
    if (nodes.mudFilter) nodes.mudFilter.gain.value = Number((-3.6 + warmthOffset).toFixed(2));
    if (nodes.deEssFilter) nodes.deEssFilter.gain.value = Number(deEssStrength.toFixed(2));
    if (nodes.compressor) {
      if (state.audio.loudnessLock) {
        nodes.compressor.threshold.value = -22;
        nodes.compressor.ratio.value = 3.2;
      } else {
        nodes.compressor.threshold.value = -10;
        nodes.compressor.ratio.value = 1.4;
      }
    }
    syncAudioWorkletParams();
  }

  // Quick 3-Second "Test My Mic" Hear-Back Recorder (Isolated from Broadcast Bus!)
  let micTestBusy = false;
  async function runQuick3sMicLoopback(masteredStream, onStatus) {
    if (micTestBusy) return;
    if (!masteredStream || !masteredStream.getAudioTracks || masteredStream.getAudioTracks().length === 0) {
      if (onStatus) onStatus("Connect your microphone first");
      return;
    }
    micTestBusy = true;
    try {
      const chunks = [];
      const rec = new MediaRecorder(masteredStream);
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      rec.start();
      for (let s = 3; s >= 1; s--) {
        if (onStatus) onStatus(`Speak now (${s}s)...`);
        await new Promise((r) => setTimeout(r, 950));
      }
      await new Promise((resolve) => {
        rec.onstop = resolve;
        rec.stop();
      });
      if (onStatus) onStatus("Playing back mastered voice...");
      const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
      const url = URL.createObjectURL(blob);
      const aud = new Audio(url);
      await aud.play().catch(() => {});
      await new Promise((resolve) => {
        aud.onended = resolve;
        aud.onerror = resolve;
        setTimeout(resolve, 3600);
      });
      URL.revokeObjectURL(url);
      if (onStatus) onStatus("Test My Mic (3s)");
    } catch (e) {
      if (onStatus) onStatus("Test My Mic (3s)");
    } finally {
      micTestBusy = false;
    }
  }

  // ==========================================================================
  // 6. Non-Blocking Boot Auto-Tuner Client Sync & Studio Profile Serialization
  // ==========================================================================
  const uiListeners = new Set();
  function onStateChange(fn) {
    if (typeof fn === "function") uiListeners.add(fn);
  }
  function notifyUiListeners(extra) {
    uiListeners.forEach((fn) => {
      try { fn(state, extra); } catch (e) {}
    });
  }

  let cachedGl2Supported = null;
  let latestBootReport = null;
  async function runBootAutoTuneSync(baseHost = "", forceRefresh = false) {
    let maxCamHeight = 0;
    try {
      if (lastUvcCapabilities && lastUvcCapabilities.height && lastUvcCapabilities.height.max) {
        maxCamHeight = lastUvcCapabilities.height.max;
      } else if (lastTrackSettings && lastTrackSettings.height) {
        maxCamHeight = lastTrackSettings.height;
      }
      const devs = await navigator.mediaDevices.enumerateDevices().catch(() => []);
      detectHeadphoneTopology(devs);
    } catch (e) {}

    if (cachedGl2Supported === null) {
      try {
        if (gl) {
          cachedGl2Supported = true;
        } else {
          const tc = document.createElement("canvas");
          const probeGl = tc.getContext("webgl2");
          cachedGl2Supported = Boolean(probeGl);
          if (probeGl) {
            const loseExt = probeGl.getExtension("WEBGL_lose_context");
            if (loseExt) loseExt.loseContext();
          }
        }
      } catch (e) {
        cachedGl2Supported = false;
      }
    }
    const glSupported = Boolean(cachedGl2Supported && !glFailed);

    try {
      const res = await fetch(`${baseHost}/system/boot-benchmark`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          force: Boolean(forceRefresh),
          clientHints: {
            maxCamHeight,
            webgl2: glSupported,
            hasHeadphones: detectedHeadphonesOutput
          }
        })
      });
      const report = await res.json();
      if (report && report.ok && report.recommended) {
        latestBootReport = report;
        const rec = report.recommended;
        state.bootTier = rec.tier || "A";
        state.bootRecommendedInputRes = rec.inputRes || "4k";
        state.shaderQuality = rec.shaderQuality || "full";

        // Apply automatic boot recommendations unless user explicitly locked manual overrides
        if (!state.manualResOverride || forceRefresh) {
          state.inputRes = rec.inputRes || "auto";
          state.fps = rec.fps || 30;
          state.outputRes = rec.liveOutputRes || "1080p"; // Confirmed: 4K -> 1080p Supersampled LIVE default
          state.autoTuneApplied = true;
        }
        persistState();
        notifyUiListeners({ bootReport: report });
        return report;
      }
    } catch (e) {}
    return latestBootReport;
  }

  function applyScenePreset(presetKey) {
    const p = SCENE_PRESETS[presetKey];
    if (!p) return;
    state.scenePreset = presetKey;
    Object.assign(state, p);
    persistState();
    notifyUiListeners();
  }

  function updateState(patch = {}) {
    if (!patch || typeof patch !== "object") return state;
    const { greyCard, uvc, audio, ...rest } = patch;
    if (greyCard && typeof greyCard === "object") {
      state.greyCard = Object.assign({}, state.greyCard, greyCard);
    }
    if (uvc && typeof uvc === "object") {
      state.uvc = Object.assign({}, state.uvc, uvc);
    }
    if (audio && typeof audio === "object") {
      state.audio = Object.assign({}, state.audio, audio);
    }
    Object.assign(state, rest);
    persistState();
    notifyUiListeners();
    return state;
  }

  function exportProfileConfig() {
    const snap = cloneJson(state);
    delete snap.sessionToken;
    return snap;
  }

  function importProfileConfig(cfg) {
    if (!cfg || typeof cfg !== "object") return;
    updateState(cloneJson(cfg));
  }

  window.xlCamAudioPro = {
    getState: () => state,
    updateState,
    applyScenePreset,
    SCENE_PRESETS,
    getLatestBootReport: () => latestBootReport,
    runBootAutoTuneSync,
    setSessionToken: (tok) => {
      state.sessionToken = String(tok || "");
    },
    getSessionToken: () => state.sessionToken || "",

    // Camera 4K, Crop & WebGL2 Enhancers
    buildVideoConstraintVariants,
    getOutputDimensions,
    applyCanvasOutputDimensions,
    processCroppedStageFrame,
    hasActiveImageEnhancements,
    inspectVideoTrack,
    applyUvcHardwareConstraints,
    openWindowsCameraDriverDialog,

    // 18% Neutral Grey Card
    calibrateGreyCardFromSource,
    resetGreyCard,
    isEyedropperArmed: () => greyCardEyedropperArmed,
    setEyedropperArmed: (v) => {
      greyCardEyedropperArmed = Boolean(v);
      notifyUiListeners();
    },
    getReticleState: () => greyCardReticleState,
    setReticleState: (st) => {
      Object.assign(greyCardReticleState, st || {});
      notifyUiListeners();
    },

    // Audio DSP
    detectHeadphoneTopology,
    resolveEffectiveEchoCancellation,
    buildAudioGetUserMediaConstraints,
    hotApplyAudioTrackConstraints,
    createStudioNoiseGateNode,
    applyToneSlidersToStudioChain,
    runQuick3sMicLoopback,

    // Profile & UI Hooks
    onStateChange,
    exportProfileConfig,
    importProfileConfig
  };
})();
