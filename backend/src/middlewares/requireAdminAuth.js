import {
  isAdminAuthConfigured,
  verifyAdminToken
} from "../services/adminAuthService.js";

export default function requireAdminAuth(req, res, next) {
  if (!isAdminAuthConfigured()) {
    return res.status(503).json({
      success: false,
      message:
        "Konfigurasi admin belum lengkap di backend/.env. Hubungi pengelola sistem."
    });
  }

  const header = String(req.headers.authorization || "").trim();
  if (!header.toLowerCase().startsWith("bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Akses admin ditolak. Login terlebih dahulu."
    });
  }

  const token = header.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Akses admin ditolak. Login terlebih dahulu."
    });
  }

  const verification = verifyAdminToken(token);
  if (!verification.valid) {
    return res.status(401).json({
      success: false,
      message: "Sesi admin tidak valid atau sudah kedaluwarsa. Silakan login ulang."
    });
  }

  req.admin = verification.payload;
  return next();
}
