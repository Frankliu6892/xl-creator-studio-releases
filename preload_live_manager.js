const { ipcRenderer, webFrame } = require("electron");

// Relay signaling messages between isolated preload world and main page world via window.postMessage
ipcRenderer.on("xl-vcam-signal-to-mgr", (_event, payload) => {
  window.postMessage({ __xlVcamBridgeFromStudio: true, payload }, window.location.origin || "*");
});

window.addEventListener("message", (ev) => {
  if (!ev || ev.source !== window || !ev.data || !ev.data.__xlVcamBridgeToStudio) return;
  const p = ev.data.payload;
  if (!p || typeof p !== "object" || (p.type !== "mgr-offer" && p.type !== "mgr-ice")) return;
  ipcRenderer.send("xl-vcam-signal-from-mgr", {
    type: p.type,
    sdp: p.sdp ? { type: String(p.sdp.type || ""), sdp: String(p.sdp.sdp || "") } : undefined,
    candidate: p.candidate || undefined
  });
});

// Inject zero-driver Virtual Camera & Mastered Audio devices into TikTok LIVE Manager's main world
const MAIN_WORLD_VCAM_SHIM = `
(function() {
  if (window.__xlVirtualCamInstalled || !navigator.mediaDevices) return;
  window.__xlVirtualCamInstalled = true;

  var origEnumerate = navigator.mediaDevices.enumerateDevices
    ? navigator.mediaDevices.enumerateDevices.bind(navigator.mediaDevices)
    : function() { return Promise.resolve([]); };
  var origGetUserMedia = navigator.mediaDevices.getUserMedia
    ? navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    : null;

  var xlVideoDevice = {
    deviceId: 'xl-studio-vcam',
    kind: 'videoinput',
    label: 'XL Creator Studio 9:16 Virtual Camera (1080p)',
    groupId: 'xl-creator-studio-virtual',
    toJSON: function() {
      return {
        deviceId: this.deviceId,
        kind: this.kind,
        label: this.label,
        groupId: this.groupId
      };
    }
  };

  var xlAudioDevice = {
    deviceId: 'xl-studio-vaudio',
    kind: 'audioinput',
    label: 'XL Studio Mastered Broadcast Audio (-14 LUFS)',
    groupId: 'xl-creator-studio-virtual',
    toJSON: function() {
      return {
        deviceId: this.deviceId,
        kind: this.kind,
        label: this.label,
        groupId: this.groupId
      };
    }
  };

  window.__xlForceDefaultVirtualCam = true;
  var activePc = null;
  var cachedRemoteStream = null;
  var inFlightNegotiation = null;

  function sendToStudio(payload) {
    window.postMessage({ __xlVcamBridgeToStudio: true, payload: payload }, window.location.origin || '*');
  }

  function requestLoopbackStream() {
    if (cachedRemoteStream && cachedRemoteStream.active && cachedRemoteStream.getVideoTracks().length > 0) {
      return Promise.resolve(cachedRemoteStream.clone());
    }
    if (inFlightNegotiation) {
      return inFlightNegotiation.then(function(s) { return s.clone(); });
    }
    inFlightNegotiation = new Promise(function(resolve, reject) {
      var settled = false;
      var finish = function(err, stream) {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        inFlightNegotiation = null;
        if (err) reject(err);
        else resolve(stream);
      };
      var timeout = setTimeout(function() {
        finish(new Error('XL Virtual Camera timeout'));
      }, 4500);

      if (activePc) {
        try { activePc.close(); } catch (e) {}
      }
      var pc = new RTCPeerConnection({ iceServers: [] });
      activePc = pc;
      var inbound = new MediaStream();

      pc.ontrack = function(ev) {
        if (ev.streams && ev.streams[0]) {
          ev.streams[0].getTracks().forEach(function(t) { inbound.addTrack(t); });
        } else if (ev.track) {
          inbound.addTrack(ev.track);
        }
        if (inbound.getVideoTracks().length > 0) {
          cachedRemoteStream = inbound;
          finish(null, inbound);
        }
      };

      pc.onicecandidate = function(ev) {
        if (ev.candidate) {
          sendToStudio({ type: 'mgr-ice', candidate: ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate });
        }
      };

      pc.addTransceiver('video', { direction: 'recvonly' });
      pc.addTransceiver('audio', { direction: 'recvonly' });

      pc.createOffer()
        .then(function(offer) { return pc.setLocalDescription(offer); })
        .then(function() {
          sendToStudio({
            type: 'mgr-offer',
            sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp }
          });
        })
        .catch(function(err) {
          finish(err);
        });
    });
    return inFlightNegotiation.then(function(s) { return s.clone(); });
  }

  window.addEventListener('message', function(ev) {
    if (!ev || !ev.data || !ev.data.__xlVcamBridgeFromStudio) return;
    var msg = ev.data.payload || {};
    if (typeof msg.forceDefault === 'boolean') {
      window.__xlForceDefaultVirtualCam = msg.forceDefault;
    }
    if (!activePc) return;
    if (msg.type === 'studio-answer' && msg.sdp) {
      activePc.setRemoteDescription(new RTCSessionDescription(msg.sdp)).catch(function() {});
    } else if (msg.type === 'studio-ice' && msg.candidate) {
      activePc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(function() {});
    }
  });

  navigator.mediaDevices.enumerateDevices = function() {
    return origEnumerate().then(function(list) {
      return [xlVideoDevice, xlAudioDevice].concat(Array.isArray(list) ? list : []);
    });
  };

  if (origGetUserMedia) {
    navigator.mediaDevices.getUserMedia = function(constraints) {
      var c = constraints || {};
      var reqStr = JSON.stringify(c);
      var wantsXlExplicit = reqStr.indexOf('xl-studio-vcam') !== -1 || reqStr.indexOf('xl-studio-vaudio') !== -1;
      var hasExplicitOtherDevice = false;
      if (c.video && typeof c.video === 'object' && c.video.deviceId) {
        var dStr = JSON.stringify(c.video.deviceId);
        if (dStr.indexOf('xl-studio-vcam') === -1) hasExplicitOtherDevice = true;
      }
      if (wantsXlExplicit || (window.__xlForceDefaultVirtualCam && c.video && !hasExplicitOtherDevice)) {
        return requestLoopbackStream().catch(function() {
          return origGetUserMedia(constraints);
        });
      }
      return origGetUserMedia(constraints);
    };
  }
})();
`;

try {
  webFrame.executeJavaScript(MAIN_WORLD_VCAM_SHIM);
} catch (e) {}
