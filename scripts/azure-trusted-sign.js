const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

function loadEnvSigning() {
  const envPath = path.join(__dirname, "..", ".env.signing");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (k && v && !process.env[k]) process.env[k] = v;
  }
}

function findSignToolExe() {
  if (process.env.SIGNTOOL_PATH && fs.existsSync(process.env.SIGNTOOL_PATH)) {
    return process.env.SIGNTOOL_PATH;
  }
  const sdkRoot = "C:\\Program Files (x86)\\Windows Kits\\10\\bin";
  if (fs.existsSync(sdkRoot)) {
    const vers = fs
      .readdirSync(sdkRoot)
      .filter((d) => /^10\./.test(d))
      .sort()
      .reverse();
    for (const v of vers) {
      const candidate = path.join(sdkRoot, v, "x64", "signtool.exe");
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  const cacheDir = path.join(process.env.LOCALAPPDATA || "", "electron-builder", "Cache", "winCodeSign");
  if (fs.existsSync(cacheDir)) {
    for (const sub of fs.readdirSync(cacheDir)) {
      const candidate = path.join(cacheDir, sub, "windows-10", "x64", "signtool.exe");
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return "signtool.exe";
}

function findAzureDlibDll() {
  if (process.env.AZURE_DLIB_PATH && fs.existsSync(process.env.AZURE_DLIB_PATH)) {
    return process.env.AZURE_DLIB_PATH;
  }
  const defaultInstall = path.join(
    process.env.LOCALAPPDATA || "",
    "AzureTrustedSigning",
    "bin",
    "x64",
    "Azure.CodeSigning.Dlib.dll"
  );
  if (fs.existsSync(defaultInstall)) return defaultInstall;
  return null;
}

exports.default = async function signWithAzureTrustedSigning(configuration) {
  loadEnvSigning();

  const endpoint = process.env.AZURE_TRUSTED_SIGNING_ENDPOINT;
  const account = process.env.AZURE_TRUSTED_SIGNING_ACCOUNT;
  const profile = process.env.AZURE_TRUSTED_SIGNING_PROFILE;

  if (!endpoint || !account || !profile) {
    return;
  }

  const targetPath = configuration && configuration.path;
  if (!targetPath || !fs.existsSync(targetPath)) return;

  // Skip third-party bundled CLI tools so builds sign in <5s
  const base = path.basename(targetPath).toLowerCase();
  if (base === "ffmpeg.exe" || base === "whisper-cli.exe") {
    return;
  }

  const dlibPath = findAzureDlibDll();
  if (!dlibPath) {
    throw new Error(
      "Azure.CodeSigning.Dlib.dll not found. Run: powershell -ExecutionPolicy Bypass -File scripts/setup-signing-tools.ps1"
    );
  }

  const signtool = findSignToolExe();
  const metaPath = path.join(os.tmpdir(), `xl_azure_sign_meta_${process.pid}.json`);
  fs.writeFileSync(
    metaPath,
    JSON.stringify(
      {
        Endpoint: endpoint,
        CodeSigningAccountName: account,
        CertificateProfileName: profile
      },
      null,
      2
    ),
    "utf8"
  );

  try {
    console.log(`  • Azure Trusted Signing: ${path.basename(targetPath)}`);
    execFileSync(
      signtool,
      [
        "sign",
        "/v",
        "/debug",
        "/fd",
        "SHA256",
        "/tr",
        "http://timestamp.acs.microsoft.com",
        "/td",
        "SHA256",
        "/dlib",
        dlibPath,
        "/dmdf",
        metaPath,
        targetPath
      ],
      { stdio: "inherit" }
    );
  } finally {
    try {
      fs.unlinkSync(metaPath);
    } catch (e) {}
  }
};
