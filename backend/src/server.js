import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import registrationRoutes from "./routes/registrationRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import {
  checkDbConnection,
  ensureRegistrationSchema,
  ensureUserSchema
} from "./config/db.js";
import securityHeaders from "./middlewares/securityHeaders.js";
import { isAdminAuthConfigured } from "./services/adminAuthService.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const app = express();
const port = Number(process.env.PORT || 5000);
const defaultOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://[::1]:5173"
];

function normalizeOrigin(value) {
  return String(value || "").trim().replace(/\/+$/, "").toLowerCase();
}

const corsOrigins = (process.env.CORS_ORIGIN || defaultOrigins.join(","))
  .split(",")
  .map((origin) => normalizeOrigin(origin))
  .filter(Boolean);
const allowAllCors = corsOrigins.includes("*");
const isProduction = String(process.env.NODE_ENV || "").toLowerCase() === "production";

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(securityHeaders);

app.use(
  cors({
    origin(origin, callback) {
      const normalizedOrigin = normalizeOrigin(origin);
      const isAllowed =
        allowAllCors ||
        !origin ||
        corsOrigins.includes(normalizedOrigin);

      if (isAllowed) {
        callback(null, true);
        return;
      }

      callback(new Error(`CORS origin tidak diizinkan: ${origin}`));
    }
  })
);
app.use(express.json({ limit: "200kb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    message: "API PKBM Pekayon aktif."
  });
});

app.use("/api/admin", adminRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/registrations", registrationRoutes);

app.use((error, _req, res, _next) => {
  const isCorsError = String(error?.message || "")
    .toLowerCase()
    .includes("cors origin tidak diizinkan");
  const statusCode = isCorsError ? 403 : 500;

  res.status(statusCode).json({
    success: false,
    message: isCorsError ? "Akses origin ditolak oleh CORS." : "Internal server error.",
    ...(isProduction
      ? {}
      : {
          error: error.message
        })
  });
});

async function start() {
  if (!isAdminAuthConfigured()) {
    console.warn(
      "Konfigurasi admin belum lengkap. Isi ADMIN_USERNAME, ADMIN_PASSWORD, dan ADMIN_TOKEN_SECRET di backend/.env."
    );
  }

  if (!String(process.env.USER_TOKEN_SECRET || "").trim()) {
    console.warn(
      "USER_TOKEN_SECRET belum diisi. Untuk production wajib isi di backend/.env agar sesi user aman."
    );
  }

  try {
    await checkDbConnection();
    await ensureRegistrationSchema();
    await ensureUserSchema();
    console.log("Koneksi database aktif.");
  } catch (error) {
    console.warn(
      "Database belum tersambung. API tetap berjalan untuk health check/login admin. Detail:",
      error.message
    );
  }

  const server = app.listen(port, () => {
    console.log(`Server berjalan di http://localhost:${port}`);
  });

  server.on("error", (error) => {
    if (error?.code === "EADDRINUSE") {
      console.error(
        `Port ${port} sudah dipakai proses lain. Tutup proses lama backend atau ganti PORT di backend/.env.`
      );
      return;
    }

    console.error("Gagal menjalankan server:", error?.message || error);
  });
}

start();
