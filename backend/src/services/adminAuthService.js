import crypto from "crypto";

const DEFAULT_TOKEN_EXPIRY_SECONDS = 60 * 60 * 8;

function getSecret() {
  return String(process.env.ADMIN_TOKEN_SECRET || "").trim();
}

function toBase64Url(value) {
  return Buffer.from(value).toString("base64url");
}

function fromBase64Url(value) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function signPayload(payloadBase64) {
  return crypto
    .createHmac("sha256", getSecret())
    .update(payloadBase64)
    .digest("base64url");
}

export function getAdminUsername() {
  return String(process.env.ADMIN_USERNAME || "").trim();
}

function getAdminPassword() {
  return String(process.env.ADMIN_PASSWORD || "");
}

export function isAdminAuthConfigured() {
  return Boolean(getAdminUsername() && getAdminPassword() && getSecret());
}

export function verifyAdminCredentials(username, password) {
  if (!isAdminAuthConfigured()) {
    return false;
  }

  const expectedUsername = getAdminUsername();
  const expectedPassword = getAdminPassword();

  return username === expectedUsername && password === expectedPassword;
}

export function issueAdminToken() {
  if (!isAdminAuthConfigured()) {
    throw new Error(
      "Konfigurasi admin belum lengkap. Isi ADMIN_USERNAME, ADMIN_PASSWORD, dan ADMIN_TOKEN_SECRET."
    );
  }

  const expiresInSeconds = Number(
    process.env.ADMIN_TOKEN_EXPIRES_SECONDS || DEFAULT_TOKEN_EXPIRY_SECONDS
  );
  const nowSeconds = Math.floor(Date.now() / 1000);
  const payload = {
    username: getAdminUsername(),
    exp: nowSeconds + expiresInSeconds
  };

  const payloadBase64 = toBase64Url(JSON.stringify(payload));
  const signature = signPayload(payloadBase64);
  return `${payloadBase64}.${signature}`;
}

export function verifyAdminToken(token) {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return { valid: false, payload: null };
  }

  const [payloadBase64, signature] = token.split(".");
  if (!payloadBase64 || !signature) {
    return { valid: false, payload: null };
  }

  const expectedSignature = signPayload(payloadBase64);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);
  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return { valid: false, payload: null };
  }

  try {
    const payloadRaw = fromBase64Url(payloadBase64);
    const payload = JSON.parse(payloadRaw);
    const nowSeconds = Math.floor(Date.now() / 1000);
    if (!payload?.exp || nowSeconds >= payload.exp) {
      return { valid: false, payload: null };
    }

    return { valid: true, payload };
  } catch (_error) {
    return { valid: false, payload: null };
  }
}
