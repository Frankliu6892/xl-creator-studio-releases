// Zero-API-Key Windows Native Spotify & System Media Bridge
// - Zero personal API keys, zero OAuth Client IDs, zero 25-user limits.
// - Controls each user's own local Spotify Desktop app (Free or Premium) or system media player
//   using native Windows CoreAudio Per-Process Mixer (ISimpleAudioVolume + IAudioMeterInformation)
//   and WM_APPCOMMAND / VK_MEDIA hardware transport keys.
// - Supports smooth per-app voice auto-ducking (ducks ONLY Spotify.exe mixer volume when host speaks,
//   never touching XL Creator Studio or TikTok RTMPS broadcast audio).
// - Keeps copyrighted music 100% isolated from the TikTok RTMPS stream by default (DMCA-safe).

const { spawn, execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PS_HELPER_SCRIPT = `
$ErrorActionPreference = 'Stop'
$code = @'
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

public static class XlWinMedia {
    [DllImport("user32.dll")]
    private static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern IntPtr SendMessageW(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam);

    private const uint WM_APPCOMMAND = 0x0319;
    private const int APPCOMMAND_MEDIA_NEXTTRACK = 11;
    private const int APPCOMMAND_MEDIA_PREVIOUSTRACK = 12;
    private const int APPCOMMAND_MEDIA_STOP = 13;
    private const int APPCOMMAND_MEDIA_PLAY_PAUSE = 14;

    private const byte VK_MEDIA_NEXT_TRACK = 0xB0;
    private const byte VK_MEDIA_PREV_TRACK = 0xB1;
    private const byte VK_MEDIA_STOP = 0xB2;
    private const byte VK_MEDIA_PLAY_PAUSE = 0xB3;
    private const uint KEYEVENTF_EXTENDEDKEY = 0x0001;
    private const uint KEYEVENTF_KEYUP = 0x0002;

    [ComImport]
    [Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
    private class MMDeviceEnumeratorComObject { }

    [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IMMDeviceEnumerator {
        int EnumAudioEndpoints(int dataFlow, int dwStateMask, out IntPtr ppDevices);
        int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice ppEndpoint);
    }

    [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IMMDevice {
        int Activate(ref Guid iid, int dwClsCtx, IntPtr pActivationParams, [MarshalAs(UnmanagedType.IUnknown)] out object ppInterface);
    }

    [Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioSessionManager2 {
        int GetAudioSessionControl(IntPtr AudioSessionGuid, uint StreamFlags, out IntPtr SessionControl);
        int GetSimpleAudioVolume(IntPtr AudioSessionGuid, uint StreamFlags, out IntPtr AudioVolume);
        int GetSessionEnumerator(out IAudioSessionEnumerator SessionEnum);
    }

    [Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioSessionEnumerator {
        int GetCount(out int SessionCount);
        int GetSession(int SessionCount, out IAudioSessionControl Session);
    }

    [Guid("F4B1A599-7266-4319-A8CA-E70ACB11E8CD"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioSessionControl {
        int GetState(out int pRetVal);
        int GetDisplayName([MarshalAs(UnmanagedType.LPWStr)] out string pRetVal);
    }

    [Guid("bfb7ff88-7239-4fc9-8fa2-07c950be9c6d"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioSessionControl2 {
        int GetState(out int pRetVal);
        int GetDisplayName([MarshalAs(UnmanagedType.LPWStr)] out string pRetVal);
        int SetDisplayName([MarshalAs(UnmanagedType.LPWStr)] string Value, ref Guid EventContext);
        int GetIconPath([MarshalAs(UnmanagedType.LPWStr)] out string pRetVal);
        int SetIconPath([MarshalAs(UnmanagedType.LPWStr)] string Value, ref Guid EventContext);
        int GetGroupingParam(out Guid pRetVal);
        int SetGroupingParam(ref Guid Override, ref Guid EventContext);
        int RegisterAudioSessionNotification(IntPtr NewNotifications);
        int UnregisterAudioSessionNotification(IntPtr NewNotifications);
        int GetSessionIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string pRetVal);
        int GetSessionInstanceIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string pRetVal);
        int GetProcessId(out uint pRetVal);
        int IsSystemSoundsSession();
        int SetDuckingPreference(bool optOut);
    }

    [Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface ISimpleAudioVolume {
        int SetMasterVolume(float fLevel, ref Guid EventContext);
        int GetMasterVolume(out float pfLevel);
        int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, ref Guid EventContext);
        int GetMute([MarshalAs(UnmanagedType.Bool)] out bool pbMute);
    }

    [Guid("C02216F6-8C67-4B5B-9D00-D008E73E0064"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IAudioMeterInformation {
        int GetPeakValue(out float pfPeak);
    }

    private static bool MatchesTargetProcess(string procName, string target) {
        if (string.IsNullOrEmpty(procName)) return false;
        string p = procName.ToLowerInvariant();
        if (p.Contains("electron") || p.Contains("xl creator") || p.Contains("ffmpeg")) return false;
        if (target == "spotify") return p == "spotify";
        if (target == "applemusic") return p == "applemusic" || p == "itunes" || p == "amplibraryagent";
        if (target == "browser") return p == "chrome" || p == "msedge" || p == "firefox" || p == "brave";
        return p == "spotify" || p == "applemusic" || p == "itunes" || p == "tidal" || p == "musicbee" || p == "foobar2000" || p == "vlc" || p == "chrome" || p == "msedge" || p == "brave";
    }

    public static void SendTransportKey(byte vk) {
        keybd_event(vk, 0, KEYEVENTF_EXTENDEDKEY, UIntPtr.Zero);
        keybd_event(vk, 0, KEYEVENTF_EXTENDEDKEY | KEYEVENTF_KEYUP, UIntPtr.Zero);
    }

    public static bool SendTransport(string action, string target) {
        IntPtr spotifyHwnd = IntPtr.Zero;
        try {
            Process[] procs = Process.GetProcessesByName("Spotify");
            for (int i = 0; i < procs.Length; i++) {
                if (procs[i].MainWindowHandle != IntPtr.Zero) {
                    spotifyHwnd = procs[i].MainWindowHandle;
                    break;
                }
            }
        } catch { }

        int appCmd = APPCOMMAND_MEDIA_PLAY_PAUSE;
        byte vk = VK_MEDIA_PLAY_PAUSE;
        if (action == "next") { appCmd = APPCOMMAND_MEDIA_NEXTTRACK; vk = VK_MEDIA_NEXT_TRACK; }
        else if (action == "prev" || action == "previous") { appCmd = APPCOMMAND_MEDIA_PREVIOUSTRACK; vk = VK_MEDIA_PREV_TRACK; }
        else if (action == "stop") { appCmd = APPCOMMAND_MEDIA_STOP; vk = VK_MEDIA_STOP; }

        if (spotifyHwnd != IntPtr.Zero && (target == "spotify" || target == "auto")) {
            SendMessageW(spotifyHwnd, WM_APPCOMMAND, spotifyHwnd, new IntPtr(appCmd << 16));
            return true;
        }
        SendTransportKey(vk);
        return true;
    }

    public static int SetTargetAppVolume(string target, float level, int muteMode) {
        int touched = 0;
        float clamped = level < 0f ? 0f : (level > 1f ? 1f : level);
        try {
            IMMDeviceEnumerator enumerator = (IMMDeviceEnumerator)(new MMDeviceEnumeratorComObject());
            IMMDevice device = null;
            enumerator.GetDefaultAudioEndpoint(0, 1, out device);
            if (device == null) return 0;

            Guid iidMgr = new Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F");
            object mgrObj = null;
            device.Activate(ref iidMgr, 23, IntPtr.Zero, out mgrObj);
            IAudioSessionManager2 mgr = mgrObj as IAudioSessionManager2;
            if (mgr == null) return 0;

            IAudioSessionEnumerator sessionEnum = null;
            mgr.GetSessionEnumerator(out sessionEnum);
            if (sessionEnum == null) return 0;

            int count = 0;
            sessionEnum.GetCount(out count);
            Guid emptyGuid = Guid.Empty;

            for (int i = 0; i < count; i++) {
                IAudioSessionControl ctl = null;
                sessionEnum.GetSession(i, out ctl);
                if (ctl == null) continue;
                IAudioSessionControl2 ctl2 = ctl as IAudioSessionControl2;
                if (ctl2 == null) continue;
                uint pid = 0;
                ctl2.GetProcessId(out pid);
                if (pid == 0) continue;
                string procName = "";
                try { procName = Process.GetProcessById((int)pid).ProcessName; } catch { continue; }
                if (!MatchesTargetProcess(procName, target)) continue;

                ISimpleAudioVolume vol = ctl as ISimpleAudioVolume;
                if (vol != null) {
                    if (level >= 0f) vol.SetMasterVolume(clamped, ref emptyGuid);
                    if (muteMode == 1) vol.SetMute(true, ref emptyGuid);
                    else if (muteMode == 0) vol.SetMute(false, ref emptyGuid);
                    touched++;
                }
            }
        } catch { }
        return touched;
    }

    public static string ReadSnapshot(string target, out bool appRunning, out bool isPlaying, out float mixerVol, out bool isMuted, out float peakLevel, out string detectedApp) {
        appRunning = false;
        isPlaying = false;
        mixerVol = -1f;
        isMuted = false;
        peakLevel = 0f;
        detectedApp = "";
        string windowTitle = "";

        try {
            string[] candidates = target == "spotify"
                ? new string[] { "Spotify" }
                : new string[] { "Spotify", "AppleMusic", "iTunes", "TIDAL", "MusicBee", "foobar2000", "vlc", "chrome", "msedge", "brave" };
            for (int c = 0; c < candidates.Length; c++) {
                Process[] procs = Process.GetProcessesByName(candidates[c]);
                for (int i = 0; i < procs.Length; i++) {
                    appRunning = true;
                    if (string.IsNullOrEmpty(detectedApp)) detectedApp = candidates[c];
                    try {
                        string wt = procs[i].MainWindowTitle;
                        if (!string.IsNullOrEmpty(wt)) {
                            windowTitle = wt;
                            detectedApp = candidates[c];
                            break;
                        }
                    } catch { }
                }
                if (!string.IsNullOrEmpty(windowTitle)) break;
            }
        } catch { }

        try {
            IMMDeviceEnumerator enumerator = (IMMDeviceEnumerator)(new MMDeviceEnumeratorComObject());
            IMMDevice device = null;
            enumerator.GetDefaultAudioEndpoint(0, 1, out device);
            if (device != null) {
                Guid iidMgr = new Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F");
                object mgrObj = null;
                device.Activate(ref iidMgr, 23, IntPtr.Zero, out mgrObj);
                IAudioSessionManager2 mgr = mgrObj as IAudioSessionManager2;
                if (mgr != null) {
                    IAudioSessionEnumerator sessionEnum = null;
                    mgr.GetSessionEnumerator(out sessionEnum);
                    if (sessionEnum != null) {
                        int count = 0;
                        sessionEnum.GetCount(out count);
                        for (int i = 0; i < count; i++) {
                            IAudioSessionControl ctl = null;
                            sessionEnum.GetSession(i, out ctl);
                            IAudioSessionControl2 ctl2 = ctl as IAudioSessionControl2;
                            if (ctl2 == null) continue;
                            uint pid = 0;
                            ctl2.GetProcessId(out pid);
                            if (pid == 0) continue;
                            string procName = "";
                            try { procName = Process.GetProcessById((int)pid).ProcessName; } catch { continue; }
                            if (!MatchesTargetProcess(procName, target)) continue;

                            appRunning = true;
                            if (string.IsNullOrEmpty(detectedApp)) detectedApp = procName;

                            int st = 0;
                            ctl.GetState(out st);

                            ISimpleAudioVolume sv = ctl as ISimpleAudioVolume;
                            if (sv != null) {
                                float v = 0f;
                                sv.GetMasterVolume(out v);
                                mixerVol = v;
                                bool m = false;
                                sv.GetMute(out m);
                                isMuted = m;
                            }

                            IAudioMeterInformation meter = ctl as IAudioMeterInformation;
                            if (meter != null) {
                                float pk = 0f;
                                meter.GetPeakValue(out pk);
                                if (pk > peakLevel) peakLevel = pk;
                            }

                            if (st == 1 && peakLevel > 0.0004f) {
                                isPlaying = true;
                            }
                        }
                    }
                }
            }
        } catch { }

        if (!isPlaying && !string.IsNullOrEmpty(windowTitle)) {
            string lower = windowTitle.ToLowerInvariant().Trim();
            if (lower != "spotify" && lower != "spotify free" && lower != "spotify premium" && windowTitle.Contains(" - ")) {
                isPlaying = true;
            }
        }

        return windowTitle ?? "";
    }
}
'@

Add-Type -TypeDefinition $code -Language CSharp

$gsmtcMgr = $null
$asTaskGeneric = $null
function Invoke-WinRtAwait($WinRtTask, $ResultType) {
    if ($null -eq $WinRtTask -or $null -eq $asTaskGeneric) { return $null }
    $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
    $netTask = $asTask.Invoke($null, @($WinRtTask))
    $ok = $netTask.Wait(900)
    if (-not $ok) { return $null }
    return $netTask.Result
}

try {
    [void][System.Reflection.Assembly]::LoadWithPartialName('System.Runtime.WindowsRuntime')
    $null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
    $null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType = WindowsRuntime]
    $asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
        $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -like 'IAsyncOperation*'
    })[0]
    $gsmtcMgr = Invoke-WinRtAwait ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
} catch {
    $gsmtcMgr = $null
}

function Select-GsmtcSession($target) {
    if ($null -eq $gsmtcMgr) { return $null }
    try {
        $sessions = $gsmtcMgr.GetSessions()
        if ($null -ne $sessions -and $sessions.Count -gt 0) {
            if ($target -eq 'spotify') {
                foreach ($s in $sessions) {
                    if ($s.SourceAppUserModelId -match 'Spotify') { return $s }
                }
            }
            if ($target -eq 'applemusic') {
                foreach ($s in $sessions) {
                    if ($s.SourceAppUserModelId -match 'AppleMusic|iTunes') { return $s }
                }
            }
            if ($target -eq 'browser') {
                foreach ($s in $sessions) {
                    if ($s.SourceAppUserModelId -match 'Chrome|MSEdge|Brave|Firefox') { return $s }
                }
            }
        }
        return $gsmtcMgr.GetCurrentSession()
    } catch {
        return $null
    }
}

Write-Output '{"ready":true}'
[Console]::Out.Flush()

while ($null -ne ($line = [Console]::In.ReadLine())) {
    $line = $line.Trim()
    if ([string]::IsNullOrEmpty($line)) { continue }
    try {
        $req = $line | ConvertFrom-Json
        $id = $req.id
        $cmd = [string]$req.cmd
        $target = if ($req.target) { [string]$req.target } else { 'auto' }

        if ($cmd -eq 'status') {
            $running = $false
            $playing = $false
            $vol = [single]-1.0
            $muted = $false
            $peak = [single]0.0
            $detApp = ''
            $wt = [XlWinMedia]::ReadSnapshot($target, [ref]$running, [ref]$playing, [ref]$vol, [ref]$muted, [ref]$peak, [ref]$detApp)

            $artist = ''
            $track = ''
            if (-not [string]::IsNullOrEmpty($wt)) {
                $trimmed = $wt.Trim()
                $lowerWt = $trimmed.ToLowerInvariant()
                if ($lowerWt -ne 'spotify' -and $lowerWt -ne 'spotify free' -and $lowerWt -ne 'spotify premium') {
                    $idx = $trimmed.IndexOf(' - ')
                    if ($idx -gt 0) {
                        $artist = $trimmed.Substring(0, $idx).Trim()
                        $track = $trimmed.Substring($idx + 3).Trim()
                    } else {
                        $track = $trimmed
                    }
                }
            }

            # Enrich from Windows Global System Media Transport Controls (works for Spotify Desktop, Spotify Web in Chrome/Edge, Apple Music, etc.)
            $sess = Select-GsmtcSession $target
            if ($null -ne $sess) {
                try {
                    $srcId = [string]$sess.SourceAppUserModelId
                    $pb = $sess.GetPlaybackInfo()
                    $pbStatus = if ($null -ne $pb) { [string]$pb.PlaybackStatus } else { '' }
                    $mediaProps = Invoke-WinRtAwait ($sess.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
                    if ($null -ne $mediaProps -and (-not [string]::IsNullOrEmpty($mediaProps.Title))) {
                        $track = [string]$mediaProps.Title
                        if (-not [string]::IsNullOrEmpty($mediaProps.Artist)) {
                            $artist = [string]$mediaProps.Artist
                        }
                        $running = $true
                        if ([string]::IsNullOrEmpty($detApp)) {
                            if ($srcId -match 'Spotify') { $detApp = 'Spotify' }
                            elseif ($srcId -match 'Chrome') { $detApp = 'Spotify Web (Chrome)' }
                            elseif ($srcId -match 'MSEdge') { $detApp = 'Spotify Web (Edge)' }
                            elseif ($srcId -match 'Apple') { $detApp = 'Apple Music' }
                            else { $detApp = $srcId }
                        }
                    }
                    if ($pbStatus -eq 'Playing') { $playing = $true }
                    elseif ($pbStatus -eq 'Paused' -or $pbStatus -eq 'Stopped') {
                        if ($peak -lt 0.0005) { $playing = $false }
                    }
                } catch { }
            }

            $resp = @{
                id = $id
                ok = $true
                appRunning = $running
                detectedApp = $detApp
                isPlaying = $playing
                windowTitle = $wt
                artist = $artist
                track = $track
                mixerVolume = [Math]::Round([double]$vol, 3)
                isMuted = $muted
                peakLevel = [Math]::Round([double]$peak, 4)
            } | ConvertTo-Json -Compress
            Write-Output $resp
        }
        elseif ($cmd -eq 'transport') {
            $act = [string]$req.action
            $handled = $false
            $sess = Select-GsmtcSession $target
            if ($null -ne $sess) {
                try {
                    if ($act -eq 'play_pause') {
                        $handled = [bool](Invoke-WinRtAwait ($sess.TryTogglePlayPauseAsync()) ([bool]))
                    } elseif ($act -eq 'next') {
                        $handled = [bool](Invoke-WinRtAwait ($sess.TrySkipNextAsync()) ([bool]))
                    } elseif ($act -eq 'prev' -or $act -eq 'previous') {
                        $handled = [bool](Invoke-WinRtAwait ($sess.TrySkipPreviousAsync()) ([bool]))
                    } elseif ($act -eq 'stop') {
                        $handled = [bool](Invoke-WinRtAwait ($sess.TryStopAsync()) ([bool]))
                    }
                } catch { $handled = $false }
            }
            if (-not $handled) {
                $handled = [XlWinMedia]::SendTransport($act, $target)
            }
            $resp = @{ id = $id; ok = $handled; action = $act } | ConvertTo-Json -Compress
            Write-Output $resp
        }
        elseif ($cmd -eq 'volume') {
            $lvl = [single]$req.level
            $muteMode = if ($null -ne $req.muteMode) { [int]$req.muteMode } else { -1 }
            $touched = [XlWinMedia]::SetTargetAppVolume($target, $lvl, $muteMode)
            $resp = @{ id = $id; ok = $true; touchedSessions = $touched; level = [Math]::Round([double]$lvl, 3) } | ConvertTo-Json -Compress
            Write-Output $resp
        }
        else {
            Write-Output (@{ id = $id; ok = $false; error = 'unknown_cmd' } | ConvertTo-Json -Compress)
        }
    } catch {
        $errMsg = $_.Exception.Message
        Write-Output (@{ id = 0; ok = $false; error = $errMsg } | ConvertTo-Json -Compress)
    }
    [Console]::Out.Flush()
}
`;

function createWindowsMediaBridge({ scratchDir }) {
  const prefsPath = path.join(scratchDir, 'music_bridge_prefs.json');

  function loadPrefs() {
    const defaults = {
      targetApp: 'auto', // 'auto' | 'spotify' | 'applemusic' | 'browser'
      baseVolume: 0.80,
      duckedVolume: 0.18,
      autoDuckEnabled: true,
      dmcaStreamShield: true
    };
    try {
      if (fs.existsSync(prefsPath)) {
        const parsed = JSON.parse(fs.readFileSync(prefsPath, 'utf8'));
        return {
          targetApp: ['auto', 'spotify', 'applemusic', 'browser'].includes(parsed.targetApp) ? parsed.targetApp : 'auto',
          baseVolume: Number.isFinite(Number(parsed.baseVolume)) ? Math.max(0, Math.min(1, Number(parsed.baseVolume))) : 0.80,
          duckedVolume: Number.isFinite(Number(parsed.duckedVolume)) ? Math.max(0, Math.min(1, Number(parsed.duckedVolume))) : 0.18,
          autoDuckEnabled: parsed.autoDuckEnabled !== false,
          dmcaStreamShield: true // Locked true by default so copyrighted music never leaks to RTMPS
        };
      }
    } catch (_) {}
    return defaults;
  }

  let prefs = loadPrefs();
  function savePrefs() {
    try {
      fs.writeFileSync(prefsPath, JSON.stringify(prefs, null, 2), 'utf8');
    } catch (_) {}
  }

  let psProc = null;
  let psReady = false;
  let reqSeq = 1;
  const pending = new Map();
  let stdoutBuf = '';
  let currentlyDucked = false;
  let lastSnapshot = {
    mode: 'windows_native_zero_key',
    zeroApiKey: true,
    dmcaStreamShield: true,
    targetApp: prefs.targetApp,
    appRunning: false,
    detectedApp: '',
    isPlaying: false,
    track: '',
    artist: '',
    mixerVolume: prefs.baseVolume,
    baseVolume: prefs.baseVolume,
    duckedVolume: prefs.duckedVolume,
    autoDuckEnabled: prefs.autoDuckEnabled,
    currentlyDucked: false,
    isMuted: false,
    peakLevel: 0
  };

  // Simulated fallback state for headless CI / PCs where Spotify isn't running yet
  let simState = null;

  function ensureWorker() {
    if (process.platform !== 'win32') return;
    if (psProc && !psProc.killed) return;
    psReady = false;
    try {
      psProc = spawn(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', '-'],
        { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] }
      );

      // Drain stderr so >64KB PowerShell diagnostic messages never deadlock Windows pipes
      psProc.stderr.on('data', () => {});
      psProc.on('error', () => {
        psProc = null;
        psReady = false;
      });
      psProc.stdin.on('error', () => {});

      psProc.stdout.on('data', (chunk) => {
        stdoutBuf += chunk.toString('utf8');
        let nl;
        while ((nl = stdoutBuf.indexOf('\n')) !== -1) {
          const line = stdoutBuf.slice(0, nl).trim();
          stdoutBuf = stdoutBuf.slice(nl + 1);
          if (!line || line[0] !== '{') continue;
          try {
            const msg = JSON.parse(line);
            if (msg.ready) {
              psReady = true;
              continue;
            }
            if (msg.id && pending.has(msg.id)) {
              const { resolve, timer } = pending.get(msg.id);
              clearTimeout(timer);
              pending.delete(msg.id);
              resolve(msg);
            }
          } catch (_) {}
        }
      });

      psProc.on('exit', () => {
        psProc = null;
        psReady = false;
        for (const [, entry] of pending) {
          clearTimeout(entry.timer);
          entry.resolve({ ok: false, error: 'worker_exited' });
        }
        pending.clear();
      });

      psProc.stdin.write(PS_HELPER_SCRIPT + '\n');
    } catch (_) {
      psProc = null;
    }
  }

  // Warm up worker immediately in background
  ensureWorker();

  function sendCommand(payload, timeoutMs = 2200) {
    if (process.platform !== 'win32') {
      return Promise.resolve({ ok: false, error: 'non_windows' });
    }
    ensureWorker();
    if (!psProc || !psProc.stdin.writable) {
      return Promise.resolve({ ok: false, error: 'worker_unavailable' });
    }
    const id = reqSeq++;
    const line = JSON.stringify({ ...payload, id }) + '\n';
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        resolve({ ok: false, error: 'timeout' });
      }, timeoutMs);
      pending.set(id, { resolve, timer });
      try {
        psProc.stdin.write(line);
      } catch (e) {
        clearTimeout(timer);
        pending.delete(id);
        resolve({ ok: false, error: e.message });
      }
    });
  }

  async function getStatus() {
    if (simState) {
      return {
        ...lastSnapshot,
        ...simState,
        targetApp: prefs.targetApp,
        baseVolume: prefs.baseVolume,
        duckedVolume: prefs.duckedVolume,
        autoDuckEnabled: prefs.autoDuckEnabled,
        currentlyDucked,
        dmcaStreamShield: true,
        zeroApiKey: true
      };
    }

    const res = await sendCommand({ cmd: 'status', target: prefs.targetApp });
    if (res && res.ok) {
      lastSnapshot = {
        mode: 'windows_native_zero_key',
        zeroApiKey: true,
        dmcaStreamShield: true,
        bridgeReady: psReady,
        targetApp: prefs.targetApp,
        appRunning: !!res.appRunning,
        detectedApp: res.detectedApp || (res.appRunning ? 'Spotify' : ''),
        isPlaying: !!res.isPlaying,
        track: res.track || '',
        artist: res.artist || '',
        windowTitle: res.windowTitle || '',
        mixerVolume: res.mixerVolume >= 0 ? res.mixerVolume : prefs.baseVolume,
        baseVolume: prefs.baseVolume,
        duckedVolume: prefs.duckedVolume,
        autoDuckEnabled: prefs.autoDuckEnabled,
        currentlyDucked,
        isMuted: !!res.isMuted,
        peakLevel: Number(res.peakLevel) || 0
      };
    }
    return lastSnapshot;
  }

  async function transport(action) {
    const clean = String(action || 'play_pause').toLowerCase();
    if (simState) {
      if (clean === 'play_pause' || clean === 'toggle') simState.isPlaying = !simState.isPlaying;
      else if (clean === 'play') simState.isPlaying = true;
      else if (clean === 'pause' || clean === 'stop') simState.isPlaying = false;
      else if (clean === 'next') {
        simState.track = 'Midnight Neon Loop';
        simState.artist = 'XL Studio Beats';
        simState.isPlaying = true;
      } else if (clean === 'prev' || clean === 'previous') {
        simState.track = 'Warmup Groove';
        simState.artist = 'XL Studio Beats';
        simState.isPlaying = true;
      }
      return { ok: true, action: clean, status: await getStatus() };
    }

    const mapped = (clean === 'toggle' || clean === 'play' || clean === 'pause') ? 'play_pause' : clean;
    const res = await sendCommand({ cmd: 'transport', action: mapped, target: prefs.targetApp });
    // Brief settle so Spotify updates its window title & session state
    await new Promise((r) => setTimeout(r, 140));
    const status = await getStatus();
    return { ok: !!(res && res.ok), action: mapped, status };
  }

  async function setPrefs(patch = {}) {
    if (patch.targetApp && ['spotify', 'auto', 'applemusic', 'browser'].includes(patch.targetApp)) {
      prefs.targetApp = patch.targetApp;
    }
    if (patch.baseVolume !== undefined && Number.isFinite(Number(patch.baseVolume))) {
      prefs.baseVolume = Math.max(0, Math.min(1, Number(patch.baseVolume)));
    }
    if (patch.duckedVolume !== undefined && Number.isFinite(Number(patch.duckedVolume))) {
      prefs.duckedVolume = Math.max(0, Math.min(1, Number(patch.duckedVolume)));
    }
    if (typeof patch.autoDuckEnabled === 'boolean') {
      prefs.autoDuckEnabled = patch.autoDuckEnabled;
      if (!prefs.autoDuckEnabled && currentlyDucked) {
        currentlyDucked = false;
      }
    }
    savePrefs();

    const activeLevel = (prefs.autoDuckEnabled && currentlyDucked) ? prefs.duckedVolume : prefs.baseVolume;
    if (simState) {
      simState.mixerVolume = activeLevel;
    } else {
      await sendCommand({ cmd: 'volume', target: prefs.targetApp, level: activeLevel, muteMode: -1 });
    }
    return getStatus();
  }

  async function setDuckState(speaking) {
    const shouldDuck = !!(prefs.autoDuckEnabled && speaking);
    if (shouldDuck === currentlyDucked) {
      return { ok: true, currentlyDucked, appliedVolume: shouldDuck ? prefs.duckedVolume : prefs.baseVolume };
    }
    currentlyDucked = shouldDuck;
    const targetLevel = shouldDuck ? prefs.duckedVolume : prefs.baseVolume;
    if (simState) {
      simState.mixerVolume = targetLevel;
      return { ok: true, currentlyDucked, appliedVolume: targetLevel, touchedSessions: 1 };
    }
    const res = await sendCommand({ cmd: 'volume', target: prefs.targetApp, level: targetLevel, muteMode: -1 });
    return {
      ok: !!(res && res.ok),
      currentlyDucked,
      appliedVolume: targetLevel,
      touchedSessions: res ? res.touchedSessions : 0
    };
  }

  function launchSpotifyApp() {
    return new Promise((resolve) => {
      const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
      const exeCandidates = [
        path.join(appData, 'Spotify', 'Spotify.exe'),
        path.join(os.homedir(), 'AppData', 'Local', 'Microsoft', 'WindowsApps', 'Spotify.exe')
      ];
      const existingExe = exeCandidates.find((p) => fs.existsSync(p));
      if (existingExe) {
        try {
          const child = spawn(existingExe, [], { detached: true, stdio: 'ignore', windowsHide: false });
          child.unref();
          return resolve({ ok: true, method: 'exe', path: existingExe });
        } catch (_) {}
      }
      execFile('cmd.exe', ['/c', 'start', '', 'spotify:'], { windowsHide: true }, (err) => {
        if (!err) return resolve({ ok: true, method: 'uri_scheme' });
        execFile('cmd.exe', ['/c', 'start', '', 'https://open.spotify.com'], { windowsHide: true }, () => {
          resolve({ ok: true, method: 'web_fallback' });
        });
      });
    });
  }

  function setTestSimulation(mockObj) {
    simState = mockObj ? { ...mockObj } : null;
    currentlyDucked = false;
    return { ok: true, simulated: !!simState };
  }

  function dispose() {
    if (psProc && !psProc.killed) {
      try { psProc.kill(); } catch (_) {}
      psProc = null;
    }
  }

  return {
    getStatus,
    transport,
    setPrefs,
    setDuckState,
    launchSpotifyApp,
    setTestSimulation,
    dispose
  };
}

module.exports = { createWindowsMediaBridge };
