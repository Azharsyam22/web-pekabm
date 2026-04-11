import crypto from "crypto";

const DEFAULT_USER_TOKEN_EXPIRY_SECONDS = 60 * 60 * 24 * 30;
const DEFAULT_HASH_ITERATIONS = 120000;
const HASH_KEY_LENGTH = 32;
const HASH_DIGEST = "sha256";

function getSecret() {
  const configuredSecret = String(process.env.USER_TOKEN_SECRET || "").trim();
  if (configuredSecret) {
    return configuredSecret;
  }
  return String(process.env.ADMIN_TOKEN_SECRET || "dev-user-secret-change-me");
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

function timingSafeEqualText(a, b) {
  const left = Buffer.from(String(a || ""));
  const right = Buffer.from(String(b || ""));
  if (left.length !== right.length) {
    return false;
  }
  return crypto.timingSafeEqual(left, right);
}

function pbkdf2Async(password, salt, iterations) {
  return new Promise((resolve, reject) => {
    crypto.pbkdf2(
      password,
      salt,
      iterations,
      HASH_KEY_LENGTH,
      HASH_DIGEST,
      (error, derivedKey) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(derivedKey.toString("hex"));
      }
    );
  });
}

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function normalizePhone(phone) {
  return String(phone || "").trim();
}

export function normalizeName(fullName) {
  return String(fullName || "").trim();
}

export async function hashUserPassword(password) {
  const safePassword = String(password || "");
  const salt = crypto.randomBytes(16).toString("hex");
  const hashed = await pbkdf2Async(safePassword, salt, DEFAULT_HASH_ITERATIONS);
  return `pbkdf2$${DEFAULT_HASH_ITERATIONS}$${salt}$${hashed}`;
}

export async function verifyUserPassword(password, storedHash) {
  const safePassword = String(password || "");
  const raw = String(storedHash || "");
  const parts = raw.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") {
    return false;
  }

  const iterations = Number(parts[1]);
  const salt = parts[2];
  const expectedHash = parts[3];

  if (!Number.isFinite(iterations) || iterations <= 0 || !salt || !expectedHash) {
    return false;
  }

  const computedHash = await pbkdf2Async(safePassword, salt, iterations);
  return timingSafeEqualText(computedHash, expectedHash);
}

export function issueUserToken(userPayload) {
  const expiresInSeconds = Number(
    process.env.USER_TOKEN_EXPIRES_SECONDS || DEFAULT_USER_TOKEN_EXPIRY_SECONDS
  );
  const nowSeconds = Math.floor(Date.now() / 1000);
  const payload = {
    id: Number(userPayload?.id || 0),
    fullName: String(userPayload?.fullName || ""),
    email: normalizeEmail(userPayload?.email),
    phone: normalizePhone(userPayload?.phone),
    exp: nowSeconds + expiresInSeconds
  };

  const payloadBase64 = toBase64Url(JSON.stringify(payload));
  const signature = signPayload(payloadBase64);
  return `${payloadBase64}.${signature}`;
}

export function verifyUserToken(token) {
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

    if (!payload?.id || !payload?.email) {
      return { valid: false, payload: null };
    }

    return { valid: true, payload };
  } catch (_error) {
    return { valid: false, payload: null };
  }
}
