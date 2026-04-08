import { verifyAdminToken } from "../services/adminAuthService.js";

export default function requireAdminAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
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
