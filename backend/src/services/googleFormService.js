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

function buildFieldMapping() {
  return [
    {
      formEntry: readEnv("GOOGLE_FORM_ENTRY_FULL_NAME"),
      valueKey: "fullName"
    },
    {
      formEntry: readEnv("GOOGLE_FORM_ENTRY_EMAIL"),
      valueKey: "email"
    },
    {
      formEntry: readEnv("GOOGLE_FORM_ENTRY_PHONE"),
      valueKey: "phone"
    },
    {
      formEntry: readEnv("GOOGLE_FORM_ENTRY_PROGRAM"),
      valueKey: "program"
    },
    {
      formEntry: readEnv("GOOGLE_FORM_ENTRY_LAST_EDUCATION"),
      valueKey: "lastEducation"
    },
    {
      formEntry: readEnv("GOOGLE_FORM_ENTRY_BIRTH_DATE"),
      valueKey: "birthDate"
    },
    {
      formEntry: readEnv("GOOGLE_FORM_ENTRY_ADDRESS"),
      valueKey: "address"
    },
    {
      formEntry: readEnv("GOOGLE_FORM_ENTRY_SUPPORTING_DATA"),
      valueKey: "supportingData"
    },
    {
      formEntry: readEnv("GOOGLE_FORM_ENTRY_ACCOUNT_EMAIL"),
      valueKey: "accountEmail"
    }
  ].filter((item) => item.formEntry);
}

export function isGoogleFormSyncEnabled() {
  return isTrue(process.env.GOOGLE_FORM_ENABLED, "false");
}

export function shouldFailWhenGoogleFormSyncFails() {
  return isTrue(process.env.GOOGLE_FORM_FAIL_ON_ERROR, "false");
}

export async function syncRegistrationToGoogleForm(registration) {
  const enabled = isGoogleFormSyncEnabled();

  if (!enabled) {
    return {
      enabled: false,
      attempted: false,
      success: false,
      error: null
    };
  }

  const actionUrl = readEnv("GOOGLE_FORM_ACTION_URL");
  const timeoutMs = readPositiveNumberEnv("GOOGLE_FORM_TIMEOUT_MS", 4000);
  const fieldMapping = buildFieldMapping();

  if (!actionUrl) {
    return {
      enabled: true,
      attempted: false,
      success: false,
      error:
        "GOOGLE_FORM_ACTION_URL belum diisi. Isi URL Google Form yang berakhiran /formResponse."
    };
  }

  if (fieldMapping.length === 0) {
    return {
      enabled: true,
      attempted: false,
      success: false,
      error:
        "Mapping field Google Form belum diisi. Isi minimal satu entry.* di backend/.env."
    };
  }

  const body = new URLSearchParams();
  for (const item of fieldMapping) {
    const rawValue = registration[item.valueKey];
    const normalizedValue = String(rawValue || "").trim();
    body.append(item.formEntry, normalizedValue);
  }

  body.append("fvv", "1");
  body.append("pageHistory", "0");
  body.append("fbzx", String(Date.now()));

  try {
    const response = await fetchWithTimeout(
      actionUrl,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
        },
        body: body.toString(),
        redirect: "manual"
      },
      timeoutMs
    );

    if (![200, 302].includes(response.status)) {
      throw new Error(`HTTP ${response.status}`);
    }

    return {
      enabled: true,
      attempted: true,
      success: true,
      error: null
    };
  } catch (error) {
    return {
      enabled: true,
      attempted: true,
      success: false,
      error:
        (error?.name === "AbortError"
          ? `Request Google Form timeout (${timeoutMs}ms).`
          : error?.message) ||
        "Gagal kirim data ke Google Form. Cek URL formResponse dan mapping entry.*."
    };
  }
}
