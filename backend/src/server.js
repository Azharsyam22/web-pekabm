import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import registrationRoutes from "./routes/registrationRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import { checkDbConnection, ensureRegistrationSchema } from "./config/db.js";
import securityHeaders from "./middlewares/securityHeaders.js";
import { isAdminAuthConfigured } from "./services/adminAuthService.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 5000);
const defaultOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://[::1]:5173"
];
const corsOrigins = (process.env.CORS_ORIGIN || defaultOrigins.join(","))
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const isProduction = String(process.env.NODE_ENV || "").toLowerCase() === "production";

app.disable("x-powered-by");
app.use(securityHeaders);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || corsOrigins.includes(origin)) {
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

  try {
    await checkDbConnection();
    await ensureRegistrationSchema();
    console.log("Koneksi database aktif.");
  } catch (error) {
    console.warn(
      "Database belum tersambung. API tetap berjalan untuk health check/login admin. Detail:",
      error.message
    );
  }

  app.listen(port, () => {
    console.log(`Server berjalan di http://localhost:${port}`);
  });
}

start();
