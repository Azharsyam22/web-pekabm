import pool from "../config/db.js";
import {
  hashUserPassword,
  issueUserToken,
  normalizeEmail,
  normalizeName,
  normalizePhone,
  verifyUserPassword
} from "../services/userAuthService.js";
import { OAuth2Client } from "google-auth-library";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID || "586257156096-mivvbjjkp7hnmdf5lb9vr62f9npm1ekp.apps.googleusercontent.com");

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^[0-9+\-\s()]{8,20}$/;

function buildSessionPayload(user) {
  return {
    id: Number(user.id),
    fullName: normalizeName(user.fullName),
    email: normalizeEmail(user.email),
    phone: normalizePhone(user.phone)
  };
}

function sanitizeAuthInput(body) {
  return {
    fullName: normalizeName(body?.fullName),
    phone: normalizePhone(body?.phone),
    email: normalizeEmail(body?.email),
    password: String(body?.password || "")
  };
}

export async function registerUser(req, res) {
  try {
    const { fullName, phone, email, password } = sanitizeAuthInput(req.body);

    if (!fullName || !phone || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Lengkapi nama, nomor kontak, email, dan password."
      });
    }

    if (fullName.length < 3) {
      return res.status(400).json({
        success: false,
        message: "Nama minimal 3 karakter."
      });
    }

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Format email tidak valid."
      });
    }

    if (!phoneRegex.test(phone)) {
      return res.status(400).json({
        success: false,
        message: "Format nomor kontak tidak valid."
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password minimal 6 karakter."
      });
    }

    const [existingRows] = await pool.query(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [email]
    );
    if (existingRows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email sudah terdaftar. Silakan login."
      });
    }

    const passwordHash = await hashUserPassword(password);
    const [insertResult] = await pool.execute(
      `INSERT INTO users (full_name, phone, email, password_hash)
       VALUES (?, ?, ?, ?)`,
      [fullName, phone, email, passwordHash]
    );

    const session = buildSessionPayload({
      id: insertResult.insertId,
      fullName,
      email,
      phone
    });
    const token = issueUserToken(session);

    return res.status(201).json({
      success: true,
      message: "Akun berhasil dibuat.",
      data: {
        token,
        session
      }
    });
  } catch (error) {
    if (error?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Email sudah terdaftar. Silakan login."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server saat register.",
      error: error?.message || "unknown error"
    });
  }
}

export async function loginUser(req, res) {
  try {
    const { email, password } = sanitizeAuthInput(req.body);

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Masukkan email dan password."
      });
    }

    const [rows] = await pool.query(
      `SELECT
        id,
        full_name AS fullName,
        phone,
        email,
        password_hash AS passwordHash
      FROM users
      WHERE email = ?
      LIMIT 1`,
      [email]
    );

    if (!rows.length) {
      return res.status(401).json({
        success: false,
        message: "Email atau password salah."
      });
    }

    const user = rows[0];
    const passwordMatches = await verifyUserPassword(password, user.passwordHash);
    if (!passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Email atau password salah."
      });
    }

    const session = buildSessionPayload(user);
    const token = issueUserToken(session);

    return res.json({
      success: true,
      message: "Login berhasil.",
      data: {
        token,
        session
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server saat login.",
      error: error?.message || "unknown error"
    });
  }
}

export async function loginWithGoogle(req, res) {
  try {
    const { credential } = req.body;
    if (!credential) {
      return res.status(400).json({
        success: false,
        message: "Token Google diperlukan."
      });
    }

    // Karena menggunakan useGoogleLogin dari frontend (custom button), kita mendapatkan access_token,
    // bukan ID Token JWT. Jadi kita verifikasi menggunakan UserInfo API.
    const googleResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: {
        Authorization: `Bearer ${credential}`
      }
    });

    if (!googleResponse.ok) {
      return res.status(400).json({
        success: false,
        message: "Gagal memverifikasi token Google."
      });
    }

    const payload = await googleResponse.json();
    if (!payload || !payload.email) {
      return res.status(400).json({
        success: false,
        message: "Data pengguna Google tidak valid."
      });
    }

    const email = normalizeEmail(payload.email);
    const fullName = normalizeName(payload.name || "Google User");

    const [rows] = await pool.query(
      `SELECT id, full_name AS fullName, phone, email, password_hash AS passwordHash FROM users WHERE email = ? LIMIT 1`,
      [email]
    );

    let user;
    if (rows.length > 0) {
      user = rows[0];
    } else {
      // Create new user if not exists
      const passwordHash = await hashUserPassword(Math.random().toString(36).slice(-10) + "Google!");
      const [insertResult] = await pool.execute(
        `INSERT INTO users (full_name, phone, email, password_hash) VALUES (?, ?, ?, ?)`,
        [fullName, "", email, passwordHash]
      );
      user = { id: insertResult.insertId, fullName, email, phone: "" };
    }

    const session = buildSessionPayload(user);
    const token = issueUserToken(session);

    return res.json({
      success: true,
      message: "Login Google berhasil.",
      data: {
        token,
        session
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server saat login Google.",
      error: error?.message || "unknown error"
    });
  }
}

export function getUserSession(req, res) {
  return res.json({
    success: true,
    data: {
      session: {
        id: req.user?.id,
        fullName: req.user?.fullName || "",
        email: req.user?.email || "",
        phone: req.user?.phone || ""
      }
    }
  });
}
