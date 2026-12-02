// ============================================================================
// XL CREATOR STUDIO — UNIFIED SINGLETON SSE EVENT BUS & LOCAL MONITOR AUDIO CTX
// Consolidates all Studio SSE listeners onto 1 shared HTTP/1.1 connection
// so Chromium's 6-socket per-origin pool is never saturated during live RTMPS.
// ============================================================================
(function initXlStudioEventBus() {
  "use strict";

  let sharedEventSource = null;
  let sharedLocalAudioCtx = null;

  window.xlGetStudioEventSource = function xlGetStudioEventSource() {
    if (sharedEventSource && sharedEventSource.readyState !== 2) {
      return sharedEventSource;
    }
    try {
      sharedEventSource = new EventSource(`${window.location.origin}/events/stream`);
    } catch (_) {
      sharedEventSource = null;
    }
    return sharedEventSource;
  };

  window.xlGetSharedLocalAudioContext = function xlGetSharedLocalAudioContext() {
    if (sharedLocalAudioCtx && sharedLocalAudioCtx.state !== "closed") {
      if (sharedLocalAudioCtx.state === "suspended") {
        sharedLocalAudioCtx.resume().catch(() => {});
      }
      return sharedLocalAudioCtx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    sharedLocalAudioCtx = new AC();
    return sharedLocalAudioCtx;
  };
})();
