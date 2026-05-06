const USER_SESSION_KEY = "pkbm_user_session";
const USER_TOKEN_KEY = "pkbm_user_token";
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
const API_TIMEOUT_MS = Number(import.meta.env.VITE_API_TIMEOUT_MS || 12000);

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

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = API_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });

    let result = {};
    try {
      result = await response.json();
    } catch (_error) {
      result = {};
    }
    return { response, result };
  } catch (error) {
    const isTimeout =
      error?.name === "AbortError" ||
      String(error?.message || "").toLowerCase().includes("aborted");
    if (isTimeout) {
      throw new Error("Koneksi ke server timeout. Coba lagi.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function persistSessionData(token, session) {
  localStorage.setItem(USER_TOKEN_KEY, token);
  localStorage.setItem(USER_SESSION_KEY, JSON.stringify(session));
}

export function loadUserSession() {
  const raw = localStorage.getItem(USER_SESSION_KEY);
  const session = safeParseJson(raw || "null", null);
  if (!session || !session.email) {
    return null;
  }
  return session;
}

export function loadUserToken() {
  return String(localStorage.getItem(USER_TOKEN_KEY) || "").trim();
}

export function clearUserSession() {
  localStorage.removeItem(USER_SESSION_KEY);
  localStorage.removeItem(USER_TOKEN_KEY);
}

export async function registerUser(payload) {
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

  const { response, result } = await fetchJsonWithTimeout(
    `${API_BASE_URL}/auth/register`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        fullName,
        phone,
        email,
        password
      })
    }
  );

  if (!response.ok || !result.success) {
    return {
      success: false,
      message:
        response.status === 409
          ? "Email sudah terdaftar. Silakan login."
          : result?.message || "Register gagal. Silakan coba lagi."
    };
  }

  const token = String(result?.data?.token || "");
  const session = result?.data?.session || null;
  if (!token || !session?.email) {
    return {
      success: false,
      message: "Data sesi user tidak lengkap dari server."
    };
  }

  persistSessionData(token, session);
  return {
    success: true,
    session
  };
}

export async function loginUser(payload) {
  const email = normalizeEmail(payload?.email);
  const password = String(payload?.password || "");

  if (!email || !password) {
    return {
      success: false,
      message: "Masukkan email dan password."
    };
  }

  const { response, result } = await fetchJsonWithTimeout(
    `${API_BASE_URL}/auth/login`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email,
        password
      })
    }
  );

  if (!response.ok || !result.success) {
    return {
      success: false,
      message: result?.message || "Login gagal. Silakan coba lagi."
    };
  }

  const token = String(result?.data?.token || "");
  const session = result?.data?.session || null;
  if (!token || !session?.email) {
    return {
      success: false,
      message: "Data sesi user tidak lengkap dari server."
    };
  }

  persistSessionData(token, session);
  return {
    success: true,
    session
  };
}

export async function loginWithGoogle(credential) {
  if (!credential) {
    return {
      success: false,
      message: "Token Google tidak ditemukan."
    };
  }

  const { response, result } = await fetchJsonWithTimeout(
    `${API_BASE_URL}/auth/google`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ credential })
    }
  );

  if (!response.ok || !result.success) {
    return {
      success: false,
      message: result?.message || "Login Google gagal. Silakan coba lagi."
    };
  }

  const token = String(result?.data?.token || "");
  const session = result?.data?.session || null;
  if (!token || !session?.email) {
    return {
      success: false,
      message: "Data sesi user tidak lengkap dari server."
    };
  }

  persistSessionData(token, session);
  return {
    success: true,
    session
  };
}

export async function verifyUserSession() {
  const token = loadUserToken();
  const cachedSession = loadUserSession();
  if (!token) {
    return {
      success: false,
      session: null
    };
  }

  try {
    const { response, result } = await fetchJsonWithTimeout(`${API_BASE_URL}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (!response.ok || !result.success || !result?.data?.session?.email) {
      clearUserSession();
      return {
        success: false,
        session: null
      };
    }

    const session = result.data.session;
    localStorage.setItem(USER_SESSION_KEY, JSON.stringify(session));
    return {
      success: true,
      session
    };
  } catch (_error) {
    if (cachedSession?.email) {
      return {
        success: true,
        session: cachedSession
      };
    }
    return {
      success: false,
      session: null
    };
  }
}
