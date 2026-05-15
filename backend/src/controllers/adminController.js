import {
  getAdminUsername,
  isAdminAuthConfigured,
  issueAdminToken,
  verifyAdminCredentials
} from "../services/adminAuthService.js";
import pool from "../config/db.js";
import {
  getGoogleSheetSyncConfig,
  loadRegistrationsForSheet,
  syncRegistrationsSnapshotToGoogleSheet
} from "../services/googleSheetService.js";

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

export function getSpreadsheetIntegration(_req, res) {
  const config = getGoogleSheetSyncConfig();

  return res.json({
    success: true,
    data: {
      enabled: config.enabled,
      enabledByEnv: config.enabledByEnv,
      webhookConfigured: config.webhookConfigured,
      publicUrl: config.publicUrl || ""
    }
  });
}

export async function syncSpreadsheetNow(_req, res) {
  const config = getGoogleSheetSyncConfig();

  if (!config.enabled) {
    return res.status(400).json({
      success: false,
      message:
        "Sinkron Spreadsheet belum aktif. Isi GOOGLE_SHEET_SYNC_ENABLED=true dan GOOGLE_SHEET_WEBHOOK_URL di backend/.env."
    });
  }

  try {
    const rows = await loadRegistrationsForSheet(pool);
    const syncResult = await syncRegistrationsSnapshotToGoogleSheet(rows, {
      trigger: "manual_sync"
    });

    if (!syncResult.success) {
      return res.status(502).json({
        success: false,
        message: "Sinkron spreadsheet gagal.",
        error: syncResult.error || null
      });
    }

    return res.json({
      success: true,
      message: `Sinkron spreadsheet berhasil (${syncResult.rowCount} baris).`,
      data: {
        rowCount: syncResult.rowCount
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat sinkron spreadsheet.",
      error: error?.message || "unknown error"
    });
  }
}
