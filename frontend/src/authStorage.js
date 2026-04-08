const USER_ACCOUNTS_KEY = "pkbm_user_accounts";
const USER_SESSION_KEY = "pkbm_user_session";

function safeParseJson(value, fallback) {
  try {
    return JSON.parse(value);
  } catch (_error) {
    return fallback;
  }
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function readAccounts() {
  const raw = localStorage.getItem(USER_ACCOUNTS_KEY);
  const parsed = safeParseJson(raw || "[]", []);
  return Array.isArray(parsed) ? parsed : [];
}

function saveAccounts(accounts) {
  localStorage.setItem(USER_ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function loadUserSession() {
  const raw = localStorage.getItem(USER_SESSION_KEY);
  const session = safeParseJson(raw || "null", null);
  if (!session || !session.email) {
    return null;
  }
  return session;
}

export function clearUserSession() {
  localStorage.removeItem(USER_SESSION_KEY);
}

export function registerUser(payload) {
  const fullName = String(payload?.fullName || "").trim();
  const phone = String(payload?.phone || "").trim();
  const email = normalizeEmail(payload?.email);
  const password = String(payload?.password || "");

  if (!fullName || !phone || !email || !password) {
    return {
      success: false,
      message: "Lengkapi nama, nomor kontak, email, dan password."
    };
  }

  const accounts = readAccounts();
  const exists = accounts.some((item) => normalizeEmail(item.email) === email);
  if (exists) {
    return {
      success: false,
      message: "Email sudah terdaftar. Silakan login."
    };
  }

  const nextAccount = {
    id: Date.now(),
    fullName,
    phone,
    email,
    password
  };

  accounts.push(nextAccount);
  saveAccounts(accounts);

  const session = {
    fullName: nextAccount.fullName,
    email: nextAccount.email,
    phone: nextAccount.phone
  };
  localStorage.setItem(USER_SESSION_KEY, JSON.stringify(session));

  return {
    success: true,
    session
  };
}

export function loginUser(payload) {
  const email = normalizeEmail(payload?.email);
  const password = String(payload?.password || "");

  if (!email || !password) {
    return {
      success: false,
      message: "Masukkan email dan password."
    };
  }

  const accounts = readAccounts();
  const account = accounts.find((item) => normalizeEmail(item.email) === email);
  if (!account || account.password !== password) {
    return {
      success: false,
      message: "Email atau password salah."
    };
  }

  const session = {
    fullName: account.fullName,
    email: account.email,
    phone: account.phone
  };
  localStorage.setItem(USER_SESSION_KEY, JSON.stringify(session));

  return {
    success: true,
    session
  };
}
