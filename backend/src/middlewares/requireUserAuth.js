import { verifyUserToken } from "../services/userAuthService.js";

export default function requireUserAuth(req, res, next) {
  const authHeader = String(req.headers.authorization || "").trim();
  if (!authHeader.toLowerCase().startsWith("bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Token user tidak ditemukan."
    });
  }

  const token = authHeader.slice(7).trim();
  const verification = verifyUserToken(token);
  if (!verification.valid) {
    return res.status(401).json({
      success: false,
      message: "Token user tidak valid atau sudah kedaluwarsa."
    });
  }

  req.user = verification.payload;
  return next();
}
