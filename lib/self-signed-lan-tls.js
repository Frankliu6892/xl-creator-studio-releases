"use strict";

const crypto = require("crypto");

function derLen(len) {
  if (len < 128) return Buffer.from([len]);
  const hex = len.toString(16);
  const pad = hex.length % 2 ? "0" + hex : hex;
  const bytes = Buffer.from(pad, "hex");
  return Buffer.concat([Buffer.from([0x80 | bytes.length]), bytes]);
}

function derWrap(tag, content) {
  const buf = Buffer.isBuffer(content) ? content : Buffer.from(content);
  return Buffer.concat([Buffer.from([tag]), derLen(buf.length), buf]);
}

function derSeq(items) {
  return derWrap(0x30, Buffer.concat(items));
}

function derSet(items) {
  return derWrap(0x31, Buffer.concat(items));
}

function derOid(oidStr) {
  const parts = oidStr.split(".").map((n) => parseInt(n, 10));
  const out = [40 * parts[0] + parts[1]];
  for (let i = 2; i < parts.length; i++) {
    let v = parts[i];
    if (v === 0) {
      out.push(0);
      continue;
    }
    const bytes = [];
    while (v > 0) {
      bytes.unshift(v & 0x7f);
      v = Math.floor(v / 128);
    }
    for (let j = 0; j < bytes.length - 1; j++) bytes[j] |= 0x80;
    out.push(...bytes);
  }
  return derWrap(0x06, Buffer.from(out));
}

function derInt(bufOrNum) {
  let b;
  if (typeof bufOrNum === "number") {
    const hex = bufOrNum.toString(16);
    b = Buffer.from(hex.length % 2 ? "0" + hex : hex, "hex");
  } else {
    b = Buffer.from(bufOrNum);
  }
  if (b[0] & 0x80) b = Buffer.concat([Buffer.from([0x00]), b]);
  return derWrap(0x02, b);
}

function derUtcTime(date) {
  const pad2 = (n) => String(n).padStart(2, "0");
  const yy = pad2(date.getUTCFullYear() % 100);
  const mm = pad2(date.getUTCMonth() + 1);
  const dd = pad2(date.getUTCDate());
  const hh = pad2(date.getUTCHours());
  const mi = pad2(date.getUTCMinutes());
  const ss = pad2(date.getUTCSeconds());
  return derWrap(0x17, Buffer.from(`${yy}${mm}${dd}${hh}${mi}${ss}Z`, "ascii"));
}

function derUtf8(str) {
  return derWrap(0x0c, Buffer.from(str, "utf8"));
}

function buildPem(label, derBuf) {
  const b64 = derBuf.toString("base64").replace(/(.{64})/g, "$1\n").trim();
  return `-----BEGIN ${label}-----\n${b64}\n-----END ${label}-----\n`;
}

/**
 * Generates an in-memory X.509v3 self-signed TLS keypair + certificate (with IP & DNS SAN)
 * using pure built-in Node.js `crypto` (zero external OpenSSL / PowerShell dependencies).
 */
function generateSelfSignedLanTls(lanIp = "127.0.0.1") {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "der" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" }
  });

  // sha256WithRSAEncryption = 1.2.840.113549.1.1.11
  const sigAlg = derSeq([derOid("1.2.840.113549.1.1.11"), Buffer.from([0x05, 0x00])]);
  const cnAttr = derSet([derSeq([derOid("2.5.4.3"), derUtf8("XL Studio Local Cam")])]);
  const orgAttr = derSet([derSeq([derOid("2.5.4.10"), derUtf8("XL Studio")])]);
  const nameSeq = derSeq([orgAttr, cnAttr]);

  const now = new Date(Date.now() - 3600 * 1000);
  const exp = new Date(Date.now() + 825 * 24 * 3600 * 1000);
  const validity = derSeq([derUtcTime(now), derUtcTime(exp)]);

  const sanItems = [derWrap(0x82, Buffer.from("localhost", "ascii"))];
  const ipv4Parts = String(lanIp || "").split(".").map((x) => parseInt(x, 10));
  if (ipv4Parts.length === 4 && ipv4Parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) {
    sanItems.push(derWrap(0x87, Buffer.from(ipv4Parts)));
  }
  sanItems.push(derWrap(0x87, Buffer.from([127, 0, 0, 1])));

  const sanExt = derSeq([
    derOid("2.5.29.17"),
    derWrap(0x04, derSeq(sanItems))
  ]);
  const basicConstraintsExt = derSeq([
    derOid("2.5.29.19"),
    derWrap(0x04, derSeq([]))
  ]);
  const extensions = derWrap(0xa3, derSeq([basicConstraintsExt, sanExt]));

  const serialBytes = crypto.randomBytes(12);
  serialBytes[0] &= 0x7f;

  const tbsCert = derSeq([
    derWrap(0xa0, derInt(2)), // v3
    derInt(serialBytes),
    sigAlg,
    nameSeq,
    validity,
    nameSeq,
    publicKey,
    extensions
  ]);

  const signer = crypto.createSign("RSA-SHA256");
  signer.update(tbsCert);
  const sigBytes = signer.sign(privateKey);
  const bitString = derWrap(0x03, Buffer.concat([Buffer.from([0x00]), sigBytes]));

  const fullCertDer = derSeq([tbsCert, sigAlg, bitString]);
  return {
    key: privateKey,
    cert: buildPem("CERTIFICATE", fullCertDer)
  };
}

module.exports = { generateSelfSignedLanTls };
