import pool from "../config/db.js";
import {
  isGoogleFormSyncEnabled,
  shouldFailWhenGoogleFormSyncFails,
  syncRegistrationToGoogleForm
} from "../services/googleFormService.js";
import {
  getGoogleSheetSyncConfig,
  loadRegistrationsForSheet,
  syncRegistrationsSnapshotToGoogleSheet
} from "../services/googleSheetService.js";

const allowedPackages = new Set(["A", "B", "C"]);
const allowedStatuses = new Set(["pending", "approved"]);

function buildRegistrationTicketNumber(id) {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const sequence = String(id || 0).padStart(4, "0");
  return `PKBM-${yyyy}${mm}${dd}-${sequence}`;
}

function buildGoogleFormStatus(syncResult) {
  if (!syncResult?.enabled) {
    return {
      googleFormStatus: "disabled",
      googleFormError: null
    };
  }

  return {
    googleFormStatus: syncResult.success ? "sent" : "failed",
    googleFormError: syncResult.success ? null : syncResult.error
  };
}

function buildGoogleSheetStatus(syncResult) {
  if (!syncResult?.enabled) {
    return {
      googleSheetStatus: "disabled",
      googleSheetError: null
    };
  }

  if (!syncResult?.attempted) {
    return {
      googleSheetStatus: "idle",
      googleSheetError: null
    };
  }

  return {
    googleSheetStatus: syncResult.success ? "synced" : "failed",
    googleSheetError: syncResult.success ? null : syncResult.error || null
  };
}

async function syncSpreadsheetSnapshotSafe(trigger) {
  const sheetConfig = getGoogleSheetSyncConfig();
  if (!sheetConfig.enabled) {
    return {
      enabled: false,
      attempted: false,
      success: false,
      error: null,
      rowCount: 0
    };
  }

  try {
    const rows = await loadRegistrationsForSheet(pool);
    return await syncRegistrationsSnapshotToGoogleSheet(rows, { trigger });
  } catch (error) {
    return {
      enabled: true,
      attempted: true,
      success: false,
      error: error?.message || "Gagal sync snapshot spreadsheet.",
      rowCount: 0
    };
  }
}

function normalizeStatus(status) {
  const normalized = String(status || "").toLowerCase().trim();
  if (normalized === "acc") {
    return "approved";
  }
  return normalized;
}

export async function createRegistration(req, res) {
  let connection;
  let googleFormSyncResult = {
    enabled: false,
    attempted: false,
    success: false,
    error: null
  };
  let googleSheetSyncResult = {
    enabled: false,
    attempted: false,
    success: false,
    error: null
  };

  try {
    const {
      fullName,
      email,
      phone,
      program,
      lastEducation,
      birthDate,
      address,
      supportingData,
      accountEmail
    } = req.body;

    if (!fullName || !email || !phone || !program || !lastEducation || !birthDate || !address) {
      return res.status(400).json({
        success: false,
        message:
          "Nama, email, nomor telp, pilihan paket, pendidikan terakhir, tanggal lahir, dan alamat wajib diisi."
      });
    }

    if (!allowedPackages.has(program)) {
      return res.status(400).json({
        success: false,
        message: "Pilihan paket hanya boleh A, B, atau C."
      });
    }

    const sanitizedName = String(fullName).trim();
    const sanitizedEmail = String(email).trim().toLowerCase();
    const sanitizedPhone = String(phone).trim();
    const sanitizedLastEducation = String(lastEducation).trim();
    const sanitizedBirthDate = String(birthDate).trim();
    const sanitizedAddress = String(address).trim();
    const sanitizedSupportingData = String(supportingData || "").trim();
    const sanitizedAccountEmail = String(accountEmail || "").trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[0-9+\-\s()]{8,20}$/;
    const birthDateRegex = /^\d{4}-\d{2}-\d{2}$/;

    if (sanitizedName.length < 3) {
      return res.status(400).json({
        success: false,
        message: "Nama minimal 3 karakter."
      });
    }

    if (!emailRegex.test(sanitizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Format email tidak valid."
      });
    }

    if (!phoneRegex.test(sanitizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "Format nomor telp tidak valid."
      });
    }

    if (sanitizedLastEducation.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Pendidikan terakhir wajib diisi."
      });
    }

    if (!birthDateRegex.test(sanitizedBirthDate)) {
      return res.status(400).json({
        success: false,
        message: "Format tanggal lahir tidak valid."
      });
    }

    if (Number.isNaN(new Date(sanitizedBirthDate).getTime())) {
      return res.status(400).json({
        success: false,
        message: "Tanggal lahir tidak valid."
      });
    }

    if (sanitizedAddress.length < 5) {
      return res.status(400).json({
        success: false,
        message: "Alamat minimal 5 karakter."
      });
    }

    if (sanitizedAccountEmail && !emailRegex.test(sanitizedAccountEmail)) {
      return res.status(400).json({
        success: false,
        message: "Format akun email tidak valid."
      });
    }

    const googleFormEnabled = isGoogleFormSyncEnabled();

    googleFormSyncResult = await syncRegistrationToGoogleForm({
      fullName: sanitizedName,
      email: sanitizedEmail,
      phone: sanitizedPhone,
      program,
      lastEducation: sanitizedLastEducation,
      birthDate: sanitizedBirthDate,
      address: sanitizedAddress,
      supportingData: sanitizedSupportingData,
      accountEmail: sanitizedAccountEmail
    });

    if (
      googleFormEnabled &&
      shouldFailWhenGoogleFormSyncFails() &&
      !googleFormSyncResult.success
    ) {
      return res.status(502).json({
        success: false,
        message:
          "Gagal mengirim data ke Google Form. Cek konfigurasi Google Form di backend/.env.",
        error: googleFormSyncResult.error
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [result] = await connection.execute(
      `INSERT INTO registrations
        (full_name, email, phone, program, last_education, birth_date, address, supporting_data, account_email)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sanitizedName,
        sanitizedEmail,
        sanitizedPhone,
        program,
        sanitizedLastEducation,
        sanitizedBirthDate,
        sanitizedAddress,
        sanitizedSupportingData || null,
        sanitizedAccountEmail || null
      ]
    );
    const insertId = result.insertId;
    await connection.commit();
    googleSheetSyncResult = await syncSpreadsheetSnapshotSafe("create");

    return res.status(201).json({
      success: true,
      message: "Pendaftaran berhasil disimpan.",
      data: {
        id: insertId,
        ticketNumber: buildRegistrationTicketNumber(insertId),
        fullName: sanitizedName,
        email: sanitizedEmail,
        phone: sanitizedPhone,
        program,
        lastEducation: sanitizedLastEducation,
        birthDate: sanitizedBirthDate,
        address: sanitizedAddress,
        supportingData: sanitizedSupportingData || null,
        accountEmail: sanitizedAccountEmail || null,
        status: "pending",
        dbStatus: "saved",
        ...buildGoogleFormStatus(googleFormSyncResult),
        ...buildGoogleSheetStatus(googleSheetSyncResult)
      }
    });
  } catch (error) {
    try {
      if (connection) {
        await connection.rollback();
      }
    } catch (_rollbackError) {
      // no-op
    }

    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server saat memproses pendaftaran.",
      error: error.message
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

export async function listRegistrations(_req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT
        id,
        full_name AS fullName,
        email,
        phone,
        program,
        last_education AS lastEducation,
        birth_date AS birthDate,
        address,
        supporting_data AS supportingData,
        account_email AS accountEmail,
        status,
        created_at AS createdAt
       FROM registrations
       ORDER BY created_at DESC`
    );

    return res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server saat mengambil data.",
      error: error.message
    });
  }
}

export async function updateRegistrationStatus(req, res) {
  try {
    const id = Number(req.params.id);
    const status = normalizeStatus(req.body?.status);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID pendaftaran tidak valid."
      });
    }

    if (!allowedStatuses.has(status)) {
      return res.status(400).json({
        success: false,
        message: "Status hanya boleh pending atau approved."
      });
    }

    const [result] = await pool.execute(
      "UPDATE registrations SET status = ? WHERE id = ?",
      [status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Data pendaftaran tidak ditemukan."
      });
    }

    const googleSheetSyncResult = await syncSpreadsheetSnapshotSafe("status_update");

    return res.json({
      success: true,
      message: "Status pendaftaran berhasil diperbarui.",
      data: {
        id,
        status,
        ...buildGoogleSheetStatus(googleSheetSyncResult)
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server saat memperbarui status.",
      error: error.message
    });
  }
}

export async function deleteRegistration(req, res) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID pendaftaran tidak valid."
      });
    }

    const [result] = await pool.execute("DELETE FROM registrations WHERE id = ?", [
      id
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Data pendaftaran tidak ditemukan."
      });
    }

    const googleSheetSyncResult = await syncSpreadsheetSnapshotSafe("delete");

    return res.json({
      success: true,
      message: "Data pendaftaran berhasil dihapus.",
      data: {
        id,
        ...buildGoogleSheetStatus(googleSheetSyncResult)
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan server saat menghapus data.",
      error: error.message
    });
  }
}
