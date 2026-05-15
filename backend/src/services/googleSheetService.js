function isTrue(value, fallback = "false") {
  return String(value ?? fallback).toLowerCase() === "true";
}

function readEnv(name) {
  return String(process.env[name] || "").trim();
}

function readPositiveNumberEnv(name, fallbackValue) {
  const parsed = Number(process.env[name]);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallbackValue;
  }
  return parsed;
}

function delay(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timerId = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal
    });
  } finally {
    clearTimeout(timerId);
  }
}

function getJakartaDateStamp(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}${m}${d}`;
  }

  const formatted = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);

  return formatted.replaceAll("-", "");
}

function formatDateForSheet(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
}

function formatDateOnlyForSheet(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(date);
}

function toProgramLabel(program) {
  const code = String(program || "").toUpperCase();
  if (["A", "B", "C"].includes(code)) {
    return `Paket ${code}`;
  }
  return String(program || "-");
}

function toStatusLabel(status) {
  const normalized = String(status || "").toLowerCase().trim();
  return normalized === "approved" ? "ACC" : "Pending";
}

function buildRegistrationTicketNumber(id, createdAt = new Date()) {
  const dateStamp = getJakartaDateStamp(createdAt);
  const sequence = String(id || 0).padStart(4, "0");
  return `PKBM-${dateStamp}-${sequence}`;
}

function buildSheetRows(rows) {
  return rows.map((row) => {
    const createdAtDate = row.createdAt ? new Date(row.createdAt) : new Date();
    const phoneText = String(row.phone || "").trim();
    return {
      id: row.id || "",
      ticketNumber: buildRegistrationTicketNumber(row.id, createdAtDate),
      fullName: row.fullName || "",
      email: row.email || "",
      phone: phoneText,
      program: toProgramLabel(row.program),
      lastEducation: row.lastEducation || "-",
      birthDate: formatDateOnlyForSheet(row.birthDate),
      address: row.supportingData || "-",
      supportingData: row.address || "-",
      accountEmail: row.accountEmail || "-",
      status: row.status === "pending" && row.notes ? `Pending: ${row.notes}` : toStatusLabel(row.status),
      createdAt: formatDateForSheet(createdAtDate)
    };
  });
}

function getColumns() {
  return [
    "ID",
    "No Tiket",
    "Nama",
    "Email",
    "Nomor Telp",
    "Program",
    "Pendidikan Terakhir",
    "Tanggal Lahir",
    "Tahun Ajaran",
    "Alamat",
    "Akun Login",
    "Status",
    "Waktu Daftar"
  ];
}

export function getGoogleSheetSyncConfig() {
  const enabledByEnv = isTrue(process.env.GOOGLE_SHEET_SYNC_ENABLED, "false");
  const webhookUrl = readEnv("GOOGLE_SHEET_WEBHOOK_URL");
  const publicUrl = readEnv("GOOGLE_SHEET_PUBLIC_URL");
  const timeoutMs = readPositiveNumberEnv("GOOGLE_SHEET_TIMEOUT_MS", 15000);
  const retries = readPositiveNumberEnv("GOOGLE_SHEET_RETRIES", 1);

  return {
    enabled: enabledByEnv && Boolean(webhookUrl),
    enabledByEnv,
    webhookConfigured: Boolean(webhookUrl),
    webhookUrl,
    publicUrl,
    timeoutMs,
    retries: Math.min(3, retries)
  };
}

export async function loadRegistrationsForSheet(pool) {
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
      notes,
      created_at AS createdAt
    FROM registrations
    ORDER BY created_at DESC`
  );

  return rows;
}

export async function syncRegistrationsSnapshotToGoogleSheet(
  rows,
  options = {}
) {
  const config = getGoogleSheetSyncConfig();

  if (!config.enabled) {
    return {
      enabled: config.enabled,
      attempted: false,
      success: false,
      error: null,
      rowCount: Array.isArray(rows) ? rows.length : 0
    };
  }

  const sheetRows = buildSheetRows(Array.isArray(rows) ? rows : []);
  const payload = {
    secret: readEnv("GOOGLE_SHEET_SECRET") || undefined,
    source: "pkbm-website",
    event: String(options.trigger || "snapshot"),
    generatedAt: new Date().toISOString(),
    columns: getColumns(),
    rows: sheetRows
  };

  const maxAttempts = config.retries + 1;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetchWithTimeout(
        config.webhookUrl,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        },
        config.timeoutMs
      );

      const rawBody = await response.text();
      let parsedBody = null;

      try {
        parsedBody = rawBody ? JSON.parse(rawBody) : null;
      } catch (_error) {
        parsedBody = null;
      }

      if (!response.ok) {
        throw new Error(
          `Google Sheet webhook ${response.status}: ${rawBody || "unknown error"}`
        );
      }

      if (!parsedBody || parsedBody.success !== true) {
        throw new Error(
          parsedBody?.message ||
            "Webhook merespons sukses HTTP tetapi proses update spreadsheet gagal."
        );
      }

      return {
        enabled: true,
        attempted: true,
        success: true,
        error: null,
        rowCount:
          Number.isFinite(Number(parsedBody?.rowCount)) &&
          Number(parsedBody?.rowCount) >= 0
            ? Number(parsedBody.rowCount)
            : sheetRows.length
      };
    } catch (error) {
      lastError =
        error?.name === "AbortError"
          ? `Request Google Sheet timeout (${config.timeoutMs}ms).`
          : error?.message || "Gagal sinkron ke Google Spreadsheet.";

      if (attempt < maxAttempts) {
        await delay(220 * attempt);
      }
    }
  }

  return {
    enabled: true,
    attempted: true,
    success: false,
    error: lastError,
    rowCount: sheetRows.length
  };
}
