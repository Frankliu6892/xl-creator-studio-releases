const fs = require("fs");
const path = require("path");
const { app, BrowserWindow } = require("electron");

const rootDir = path.join(__dirname, "..");
const buildDir = path.join(rootDir, "build");
const assetsDir = path.join(rootDir, "assets");
const previewDir = process.env.XL_INSTALLER_PREVIEW_DIR || "";

fs.mkdirSync(buildDir, { recursive: true });
if (previewDir) fs.mkdirSync(previewDir, { recursive: true });

function encodeRgbaToBmp24(width, height, rgba) {
  const rowStride = Math.ceil((width * 3) / 4) * 4;
  const imgSize = rowStride * height;
  const fileSize = 54 + imgSize;
  const buf = Buffer.alloc(fileSize, 0);

  // BITMAPFILEHEADER (14 bytes)
  buf.write("BM", 0, 2, "ascii");
  buf.writeUInt32LE(fileSize, 2);
  buf.writeUInt32LE(0, 6);
  buf.writeUInt32LE(54, 10);

  // BITMAPINFOHEADER (40 bytes)
  buf.writeUInt32LE(40, 14);
  buf.writeInt32LE(width, 18);
  buf.writeInt32LE(height, 22); // positive = bottom-up
  buf.writeUInt16LE(1, 26);
  buf.writeUInt16LE(24, 28); // 24-bit BI_RGB
  buf.writeUInt32LE(0, 30);
  buf.writeUInt32LE(imgSize, 34);
  buf.writeInt32LE(2835, 38);
  buf.writeInt32LE(2835, 42);
  buf.writeUInt32LE(0, 46);
  buf.writeUInt32LE(0, 50);

  for (let y = 0; y < height; y++) {
    const srcRow = (height - 1 - y) * width * 4;
    const dstRow = 54 + y * rowStride;
    for (let x = 0; x < width; x++) {
      const r = rgba[srcRow + x * 4 + 0];
      const g = rgba[srcRow + x * 4 + 1];
      const b = rgba[srcRow + x * 4 + 2];
      buf[dstRow + x * 3 + 0] = b;
      buf[dstRow + x * 3 + 1] = g;
      buf[dstRow + x * 3 + 2] = r;
    }
  }
  return buf;
}

function encodePngListToIco(entries) {
  const count = entries.length;
  const headerSize = 6 + count * 16;
  let offset = headerSize;
  const header = Buffer.alloc(headerSize, 0);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // 1 = ICO
  header.writeUInt16LE(count, 4);

  entries.forEach((ent, i) => {
    const pos = 6 + i * 16;
    header[pos + 0] = ent.size >= 256 ? 0 : ent.size;
    header[pos + 1] = ent.size >= 256 ? 0 : ent.size;
    header[pos + 2] = 0;
    header[pos + 3] = 0;
    header.writeUInt16LE(1, pos + 4);
    header.writeUInt16LE(32, pos + 6);
    header.writeUInt32LE(ent.png.length, pos + 8);
    header.writeUInt32LE(offset, pos + 12);
    offset += ent.png.length;
  });

  return Buffer.concat([header, ...entries.map((e) => e.png)]);
}

function buildSidebarSvg(isUninstall) {
  const accentPrimary = isUninstall ? "#E11D48" : "#FE2C55";
  const accentCyan = isUninstall ? "#52525B" : "#25F4EE";
  const pillLabel = isUninstall ? "UNINSTALL" : "LIVE STUDIO";
  const subLine1 = isUninstall ? "Cleanly remove app" : "9:16 LIVE Broadcaster";
  const subLine2 = isUninstall ? "&amp; desktop shortcuts" : "Shop Widgets &amp; Audio";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="164" height="314" viewBox="0 0 164 314">
    <defs>
      <linearGradient id="sbBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0D0D10"/>
        <stop offset="55%" stop-color="#141418"/>
        <stop offset="100%" stop-color="#0B0B0E"/>
      </linearGradient>
      <radialGradient id="topGlow" cx="50%" cy="28%" r="62%">
        <stop offset="0%" stop-color="${accentPrimary}" stop-opacity="0.18"/>
        <stop offset="100%" stop-color="#0D0D10" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="cyanGlow" cx="25%" cy="18%" r="55%">
        <stop offset="0%" stop-color="${accentCyan}" stop-opacity="0.13"/>
        <stop offset="100%" stop-color="#0D0D10" stop-opacity="0"/>
      </radialGradient>
    </defs>

    <rect width="164" height="314" fill="url(#sbBg)"/>
    <rect width="164" height="314" fill="url(#topGlow)"/>
    <rect width="164" height="314" fill="url(#cyanGlow)"/>

    <!-- Right-edge divider hairline separating sidebar from dark wizard content -->
    <rect x="163" y="0" width="1" height="314" fill="#27272E"/>

    <!-- Top Chromatic Accent Bar -->
    <rect x="0" y="0" width="82" height="3" fill="${accentCyan}"/>
    <rect x="82" y="0" width="82" height="3" fill="${accentPrimary}"/>

    <!-- Subtle 9:16 Stage Frame Card Inside Sidebar -->
    <rect x="20" y="24" width="124" height="218" rx="14" fill="#18181D" stroke="#2A2A32" stroke-width="1"/>
    <path d="M 30 44 V 34 H 40" stroke="${accentCyan}" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M 134 224 V 234 H 124" stroke="${accentPrimary}" stroke-width="2" fill="none" stroke-linecap="round"/>

    <!-- Live Tally Dot -->
    <circle cx="128" cy="40" r="4" fill="${accentPrimary}"/>
    <circle cx="128" cy="40" r="1.6" fill="#FFFFFF"/>

    <!-- Centered Brand Icon Badge -->
    <g transform="translate(45, 56)">
      <rect x="0" y="0" width="70" height="70" rx="16" fill="${accentCyan}" opacity="0.9"/>
      <rect x="4" y="4" width="70" height="70" rx="16" fill="${accentPrimary}" opacity="0.9"/>
      <rect x="2" y="2" width="70" height="70" rx="16" fill="#111115" stroke="#32323B" stroke-width="1.2"/>
      <text x="37" y="47" text-anchor="middle" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" font-weight="900" font-size="31" letter-spacing="-0.5">XL</text>
    </g>

    <!-- Brand Typography -->
    <text x="82" y="156" text-anchor="middle" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" font-weight="800" font-size="13.5" letter-spacing="0.2">XL Creator Studio</text>

    <!-- Crimson Pill -->
    <rect x="35" y="167" width="94" height="20" rx="10" fill="${accentPrimary}"/>
    <text x="82" y="180.5" text-anchor="middle" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" font-weight="800" font-size="9" letter-spacing="1.2">${pillLabel}</text>

    <!-- Concise Feature Spec -->
    <text x="82" y="206" text-anchor="middle" fill="#D4D4D8" font-family="Segoe UI, Arial, sans-serif" font-weight="600" font-size="9.8">${subLine1}</text>
    <text x="82" y="220" text-anchor="middle" fill="#A1A1AA" font-family="Segoe UI, Arial, sans-serif" font-weight="500" font-size="9.5">${subLine2}</text>

    <!-- Bottom Spec Footer -->
    <line x1="26" y1="264" x2="138" y2="264" stroke="#24242B" stroke-width="1"/>
    <text x="82" y="281" text-anchor="middle" fill="#A1A1AA" font-family="Consolas, Segoe UI, monospace" font-weight="700" font-size="9">-14 LUFS • 1080p • 9:16</text>
    <text x="82" y="296" text-anchor="middle" fill="#71717A" font-family="Segoe UI, Arial, sans-serif" font-weight="600" font-size="8.5">XL Exhibit Production LLC</text>
  </svg>`;
}

function buildHeaderSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="57" viewBox="0 0 150 57">
    <rect width="150" height="57" fill="#161618"/>
    <!-- Subtle Top-Right Badge -->
    <g transform="translate(101, 10)">
      <rect x="0" y="0" width="34" height="34" rx="8" fill="#25F4EE" opacity="0.88"/>
      <rect x="2.5" y="2.5" width="34" height="34" rx="8" fill="#FE2C55" opacity="0.88"/>
      <rect x="1.2" y="1.2" width="34" height="34" rx="8" fill="#121216" stroke="#32323B" stroke-width="1"/>
      <text x="18.2" y="23.5" text-anchor="middle" fill="#FFFFFF" font-family="Segoe UI, Arial, sans-serif" font-weight="900" font-size="15">XL</text>
    </g>
    <!-- Bottom Accent Rule -->
    <rect x="0" y="55" width="104" height="2" fill="#242429"/>
    <rect x="104" y="55" width="23" height="2" fill="#25F4EE"/>
    <rect x="127" y="55" width="23" height="2" fill="#FE2C55"/>
  </svg>`;
}

app.disableHardwareAcceleration();

app.whenReady().then(async () => {
  try {
    const win = new BrowserWindow({
      width: 600,
      height: 600,
      show: false,
      webPreferences: { nodeIntegration: false, contextIsolation: true }
    });

    await win.loadURL("data:text/html;charset=utf-8,<html><body style='margin:0;background:#000;'></body></html>");

    const iconSvg = fs.readFileSync(path.join(assetsDir, "icon.svg"), "utf8");
    const sidebarSvg = buildSidebarSvg(false);
    const unSidebarSvg = buildSidebarSvg(true);
    const headerSvg = buildHeaderSvg();

    const rendered = await win.webContents.executeJavaScript(`
      (async () => {
        async function rasterizeSvg(svgStr, w, h) {
          const url = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svgStr)));
          const img = new Image();
          await new Promise((res, rej) => {
            img.onload = res;
            img.onerror = rej;
            img.src = url;
          });
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          const ctx = c.getContext("2d");
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const pngB64 = c.toDataURL("image/png").split(",")[1];
          const rgba = Array.from(ctx.getImageData(0, 0, w, h).data);
          return { pngB64, rgba };
        }

        const sidebar = await rasterizeSvg(${JSON.stringify(sidebarSvg)}, 164, 314);
        const unSidebar = await rasterizeSvg(${JSON.stringify(unSidebarSvg)}, 164, 314);
        const header = await rasterizeSvg(${JSON.stringify(headerSvg)}, 150, 57);
        const icon512 = await rasterizeSvg(${JSON.stringify(iconSvg)}, 512, 512);
        const icoSizes = [16, 32, 48, 64, 128, 256];
        const icoFrames = [];
        for (const s of icoSizes) {
          const r = await rasterizeSvg(${JSON.stringify(iconSvg)}, s, s);
          icoFrames.push({ size: s, pngB64: r.pngB64 });
        }
        return { sidebar, unSidebar, header, icon512Png: icon512.pngB64, icoFrames };
      })();
    `);

    // Write 24-bit uncompressed BMPs for NSIS
    fs.writeFileSync(
      path.join(buildDir, "installerSidebar.bmp"),
      encodeRgbaToBmp24(164, 314, rendered.sidebar.rgba)
    );
    fs.writeFileSync(
      path.join(buildDir, "uninstallerSidebar.bmp"),
      encodeRgbaToBmp24(164, 314, rendered.unSidebar.rgba)
    );
    fs.writeFileSync(
      path.join(buildDir, "installerHeader.bmp"),
      encodeRgbaToBmp24(150, 57, rendered.header.rgba)
    );

    // Write refreshed obsidian-charcoal PNG & multi-size ICO
    fs.writeFileSync(path.join(assetsDir, "icon.png"), Buffer.from(rendered.icon512Png, "base64"));
    fs.writeFileSync(
      path.join(assetsDir, "icon.ico"),
      encodePngListToIco(
        rendered.icoFrames.map((f) => ({ size: f.size, png: Buffer.from(f.pngB64, "base64") }))
      )
    );

    if (previewDir) {
      fs.writeFileSync(path.join(previewDir, "preview_installerSidebar.png"), Buffer.from(rendered.sidebar.pngB64, "base64"));
      fs.writeFileSync(path.join(previewDir, "preview_installerHeader.png"), Buffer.from(rendered.header.pngB64, "base64"));
      fs.writeFileSync(path.join(previewDir, "preview_icon512.png"), Buffer.from(rendered.icon512Png, "base64"));
    }

    console.log("GENERATED_INSTALLER_THEME_ASSETS_OK");
    process.exit(0);
  } catch (err) {
    console.error("GENERATE_INSTALLER_THEME_FAILED:", err);
    process.exit(1);
  }
});
