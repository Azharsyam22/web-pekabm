import {
  getAdminUsername,
  isAdminAuthConfigured,
  issueAdminToken,
  verifyAdminCredentials
} from "../services/adminAuthService.js";

export function loginAdmin(req, res) {
  if (!isAdminAuthConfigured()) {
    return res.status(503).json({
      success: false,
      message:
        "Konfigurasi admin belum lengkap di backend/.env. Hubungi pengelola sistem."
    });
  }

  const username = String(req.body?.username || "").trim();
  const password = String(req.body?.password || "");

  if (!username || !password) {
    return res.status(400).json({
      success: false,
      message: "Username dan password admin wajib diisi."
    });
  }

  const isValid = verifyAdminCredentials(username, password);
  if (!isValid) {
    return res.status(401).json({
      success: false,
      message: "Username atau password admin salah."
    });
  }

  let token = "";
  try {
    token = issueAdminToken();
  } catch (_error) {
    return res.status(503).json({
      success: false,
      message:
        "Konfigurasi admin belum lengkap di backend/.env. Hubungi pengelola sistem."
    });
  }

  return res.json({
    success: true,
    message: "Login admin berhasil.",
    data: {
      token,
      username: getAdminUsername()
    }
  });
}

export function getAdminSession(req, res) {
  return res.json({
    success: true,
    data: {
      username: req.admin?.username || getAdminUsername()
    }
  });
}
