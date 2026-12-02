# XL Creator Studio

**XL Creator Studio (`v3.8.1`)** is a free, open-source professional 9:16 live e-commerce broadcast workstation (built for DSLR capture cards & phone rigs), universal drag-and-drop multi-dock studio, `-14 LUFS` audio mastering suite, and short-form video studio for Windows 10/11 (64-bit).

- **Website & Download Page**: [https://xlexhibitproduction.com/creator-studio](https://xlexhibitproduction.com/creator-studio)
- **Latest Windows Release**: [GitHub Releases (`v3.8.1`)](https://github.com/Frankliu6892/xl-creator-studio-releases/releases/latest)
- **License**: [MIT License](./LICENSE)

---

## Core Features

1. **9:16 LIVE Broadcast Stage & 4K Supersampling**: Eye-line framing (`38%`), 18% grey-card color/exposure calibration, MediaPipe AI background segmentation, multi-cam scenes (`F1–F4`), and hardware-encrypted RTMPS / keyless Virtual Camera streaming.
2. **Stage Pads, Compliant LIVE Auctions & Companion Touch Deck**: 4-minute conversion loop timer, movable 9:16 Shop widgets, interactive LIVE games, TikTok Shop–compliant LIVE Auction lot queue & CSV packing ledger, and PIN-protected Wi-Fi Phone/Tablet Touch Deck + USB MIDI Learn.
3. **-14 LUFS Broadcast Audio & Local Spotify Auto-Ducker**: Zero-latency AudioWorklet compressor/limiter, 5-second room calibration, and zero-key Windows CoreAudio per-app auto-ducking for local media players.
4. **Eye-Line Teleprompter, Offline Whisper AI ASR & 1080p MP4 Export**: Bundled offline `whisper.cpp` (`ggml-tiny.en`) speech-to-text captions, inline transcript editor, 3-second hook banners, GPU H.264 encoding (`h264_nvenc` / `h264_amf` / `h264_qsv` with `libx264` fallback), and Wi-Fi QR phone transfer.
5. **Safe Uninstallation**: Includes Windows Installed Apps NSIS uninstallation (`build/installer.nsh`) and standalone `Uninstall XL Creator Studio.exe` that preserves user recordings by default.

---

## Building from Source

```bash
npm install
npm start        # Run in development mode
npm run dist     # Build Windows 64-bit NSIS installer in dist/
```

---

## Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).

### Team Roles & Members
- **Committers and reviewers**: [@Frankliu6892](https://github.com/Frankliu6892)
- **Approvers**: [@Frankliu6892](https://github.com/Frankliu6892)

### Privacy Policy
This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it. All video recording, audio DSP mastering (`FFmpeg`), background segmentation (`MediaPipe`), and speech-to-text transcription (`whisper.cpp`) run locally on the user's machine. The application only checks `https://xlexhibitproduction.com/studio-updates/latest.yml` for software updates. Full website privacy policy: [https://xlexhibitproduction.com/privacy](https://xlexhibitproduction.com/privacy).
