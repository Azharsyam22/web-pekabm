import { useEffect, useMemo, useState } from "react";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
const API_TIMEOUT_MS = Number(import.meta.env.VITE_API_TIMEOUT_MS || 12000);
const TOKEN_KEY = "pkbm_admin_token";
const FALLBACK_SHEET_PUBLIC_URL =
  import.meta.env.VITE_GOOGLE_SHEET_PUBLIC_URL || "";

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = API_TIMEOUT_MS) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });

    let result = {};
    try {
      result = await response.json();
    } catch (_error) {
      result = {};
    }

    return { response, result };
  } catch (error) {
    const isTimeout =
      error?.name === "AbortError" ||
      String(error?.message || "").toLowerCase().includes("aborted");
    if (isTimeout) {
      throw new Error("Koneksi ke server timeout. Coba lagi.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M8 12.5L10.8 15.2L16.8 9.2"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 7.8V12L15.2 14"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <path d="M4.5 7H19.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M9.5 7V5.5C9.5 4.95 9.95 4.5 10.5 4.5H13.5C14.05 4.5 14.5 4.95 14.5 5.5V7"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M8 7.8L8.9 18.2C8.98 19.15 9.77 19.9 10.72 19.9H13.28C14.23 19.9 15.02 19.15 15.1 18.2L16 7.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M10.3 10.3V16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M13.7 10.3V16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
      <path d="M20 20L16.2 16.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <path
        d="M20 5V9H16"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 19V15H8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.9 9.5C7.7 7.7 9.6 6.5 11.8 6.5C14 6.5 15.9 7.7 16.7 9.5M17.1 14.5C16.3 16.3 14.4 17.5 12.2 17.5C10 17.5 8.1 16.3 7.3 14.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SheetIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <rect x="4.5" y="3.5" width="15" height="17" rx="2.2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 8H16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M8 12H16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M8 16H12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function LoadingSpinnerIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 animate-spin" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <path
        d="M4.5 10.5L12 4.5L19.5 10.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.5 9.8V18.5H17.5V9.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <path d="M15.5 8.5L19 12L15.5 15.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M9.5 12H19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path
        d="M12.5 19H7.5C6.4 19 5.5 18.1 5.5 17V7C5.5 5.9 6.4 5 7.5 5H12.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M5 19.2C6.2 16.4 8.7 14.8 12 14.8C15.3 14.8 17.8 16.4 19 19.2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function formatDate(value) {
  if (!value) {
    return "-";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
}

function toProgramLabel(program) {
  const code = String(program || "").toUpperCase();
  if (["A", "B", "C"].includes(code)) {
    return `Paket ${code}`;
  }
  return program || "-";
}

export default function AdminPanel({ onNavigate }) {
  const [authToken, setAuthToken] = useState(() =>
    localStorage.getItem(TOKEN_KEY) || ""
  );
  const [sessionChecked, setSessionChecked] = useState(() =>
    !localStorage.getItem(TOKEN_KEY)
  );
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminUsername, setAdminUsername] = useState("");
  const [loginForm, setLoginForm] = useState({
    username: "",
    password: ""
  });
  const [loadingLogin, setLoadingLogin] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [loadingSpreadsheetSync, setLoadingSpreadsheetSync] = useState(false);
  const [loadingActionId, setLoadingActionId] = useState("");
  const [search, setSearch] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [registrations, setRegistrations] = useState([]);
  const [statusTarget, setStatusTarget] = useState(null);
  const [pendingNoteOption, setPendingNoteOption] = useState("belum di proses");
  const [pendingCustomNote, setPendingCustomNote] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [spreadsheetMeta, setSpreadsheetMeta] = useState({
    enabled: false,
    enabledByEnv: false,
    webhookConfigured: false,
    publicUrl: FALLBACK_SHEET_PUBLIC_URL
  });

  async function verifySession(token) {
    try {
      const { response, result } = await fetchJsonWithTimeout(
        `${API_BASE_URL}/admin/me`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Sesi admin tidak valid.");
      }

      setIsAuthenticated(true);
      setAdminUsername(result?.data?.username || "admin");
      setErrorMessage("");
    } catch (_error) {
      localStorage.removeItem(TOKEN_KEY);
      setAuthToken("");
      setIsAuthenticated(false);
      setAdminUsername("");
    } finally {
      setSessionChecked(true);
    }
  }

  useEffect(() => {
    if (!authToken) {
      setSessionChecked(true);
      setIsAuthenticated(false);
      return;
    }
    verifySession(authToken);
  }, [authToken]);

  async function loadRegistrations(token) {
    setLoadingData(true);
    try {
      const { response, result } = await fetchJsonWithTimeout(
        `${API_BASE_URL}/registrations`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengambil data pendaftar.");
      }
      setRegistrations(Array.isArray(result.data) ? result.data : []);
      setErrorMessage("");
    } catch (error) {
      setErrorMessage(error.message || "Gagal mengambil data pendaftar.");
    } finally {
      setLoadingData(false);
    }
  }

  useEffect(() => {
    if (!isAuthenticated || !authToken) {
      return;
    }
    loadRegistrations(authToken);
    loadSpreadsheetIntegration(authToken);
  }, [isAuthenticated, authToken]);

  async function loadSpreadsheetIntegration(token) {
    try {
      const { response, result } = await fetchJsonWithTimeout(
        `${API_BASE_URL}/admin/spreadsheet`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal membaca konfigurasi spreadsheet.");
      }

      setSpreadsheetMeta({
        enabled: Boolean(result?.data?.enabled),
        enabledByEnv: Boolean(result?.data?.enabledByEnv),
        webhookConfigured: Boolean(result?.data?.webhookConfigured),
        publicUrl: String(result?.data?.publicUrl || FALLBACK_SHEET_PUBLIC_URL)
      });
    } catch (_error) {
      setSpreadsheetMeta((prev) => ({
        ...prev,
        enabled: false,
        enabledByEnv: false,
        webhookConfigured: false,
        publicUrl: prev.publicUrl || FALLBACK_SHEET_PUBLIC_URL
      }));
    }
  }

  async function handleLogin(event) {
    event.preventDefault();
    setLoadingLogin(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const { response, result } = await fetchJsonWithTimeout(
        `${API_BASE_URL}/admin/login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(loginForm)
        }
      );
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Login admin gagal.");
      }

      const token = result?.data?.token || "";
      if (!token) {
        throw new Error("Token admin tidak ditemukan.");
      }

      localStorage.setItem(TOKEN_KEY, token);
      setAuthToken(token);
      setSuccessMessage("Login admin berhasil.");
      setLoginForm({ username: "", password: "" });
    } catch (error) {
      setErrorMessage(error.message || "Login admin gagal.");
    } finally {
      setLoadingLogin(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem(TOKEN_KEY);
    setAuthToken("");
    setIsAuthenticated(false);
    setAdminUsername("");
    setRegistrations([]);
    setSuccessMessage("Logout berhasil.");
  }

  async function handleSyncSpreadsheetNow() {
    if (!authToken || loadingSpreadsheetSync) {
      return;
    }

    setLoadingSpreadsheetSync(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const { response, result } = await fetchJsonWithTimeout(
        `${API_BASE_URL}/admin/spreadsheet/sync`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${authToken}`
          }
        },
        Math.max(API_TIMEOUT_MS, 20000)
      );

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Sinkron spreadsheet gagal.");
      }

      setSuccessMessage(
        result.message || "Sinkron spreadsheet berhasil dijalankan."
      );
      await loadRegistrations(authToken);
      await loadSpreadsheetIntegration(authToken);
    } catch (error) {
      setErrorMessage(error.message || "Sinkron spreadsheet gagal.");
    } finally {
      setLoadingSpreadsheetSync(false);
    }
  }

  async function handleUpdateStatus(id, status, notes = null) {
    const actionId = `${id}:${status}`;
    setLoadingActionId(actionId);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const { response, result } = await fetchJsonWithTimeout(
        `${API_BASE_URL}/registrations/${id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${authToken}`
          },
          body: JSON.stringify({ status, notes })
        }
      );
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal memperbarui status.");
      }

      setSuccessMessage(
        `Status pendaftar #${id} berhasil diubah ke ${
          status === "approved" ? "ACC" : "Pending"
        }.`
      );
      await loadRegistrations(authToken);
      return true;
    } catch (error) {
      setErrorMessage(error.message || "Gagal memperbarui status.");
      return false;
    } finally {
      setLoadingActionId("");
    }
  }

  function openStatusConfirmation(item, status) {
    if (!item?.id || !status) {
      return;
    }

    if (status === "pending") {
      setPendingNoteOption("belum di proses");
      setPendingCustomNote("");
    }

    setStatusTarget({
      id: item.id,
      fullName: item.fullName || "",
      status
    });
  }

  function closeStatusConfirmation() {
    if (
      statusTarget?.id &&
      statusTarget?.status &&
      loadingActionId === `${statusTarget.id}:${statusTarget.status}`
    ) {
      return;
    }

    setStatusTarget(null);
  }

  function openDeleteConfirmation(item) {
    if (!item?.id) {
      return;
    }
    setDeleteTarget({
      id: item.id,
      fullName: item.fullName || ""
    });
  }

  function closeDeleteConfirmation() {
    if (
      deleteTarget?.id &&
      loadingActionId === `${deleteTarget.id}:delete`
    ) {
      return;
    }
    setDeleteTarget(null);
  }

  async function handleDeleteRegistration(id) {
    if (!id) {
      return;
    }

    const actionId = `${id}:delete`;
    setLoadingActionId(actionId);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const { response, result } = await fetchJsonWithTimeout(
        `${API_BASE_URL}/registrations/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${authToken}`
          }
        }
      );
      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal menghapus data.");
      }

      setSuccessMessage(`Data pendaftar #${id} berhasil dihapus.`);
      await loadRegistrations(authToken);
    } catch (error) {
      setErrorMessage(error.message || "Gagal menghapus data.");
    } finally {
      setLoadingActionId("");
      setDeleteTarget((current) => (current?.id === id ? null : current));
    }
  }

  useEffect(() => {
    if (!deleteTarget && !statusTarget) {
      return undefined;
    }

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        closeStatusConfirmation();
        closeDeleteConfirmation();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [deleteTarget, statusTarget, loadingActionId]);

  const filteredRows = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) {
      return registrations;
    }
    return registrations.filter((item) =>
      [
        item.fullName,
        item.email,
        item.phone,
        item.program,
        item.status,
        String(item.id || "")
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [registrations, search]);

  const summary = useMemo(() => {
    const total = registrations.length;
    const approved = registrations.filter(
      (item) => String(item.status || "").toLowerCase() === "approved"
    ).length;
    const pending = total - approved;

    return {
      total,
      approved,
      pending
    };
  }, [registrations]);

  if (!sessionChecked) {
    return (
      <div className="min-h-screen premium-admin-page bg-slate-100">
        <div className="flex min-h-screen items-center justify-center px-4">
          <div className="w-full max-w-md rounded-2xl border border-sky-100 bg-white p-6 shadow-xl">
            <p className="text-sm font-semibold uppercase tracking-wider text-sky-600">
              Admin Panel
            </p>
            <p className="mt-3 text-slate-600">Memeriksa sesi admin...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen premium-admin-page bg-slate-100">
        <div className="mx-auto flex min-h-screen max-w-md items-center px-4 py-8">
          <div className="w-full rounded-3xl border border-sky-100 bg-white p-6 shadow-xl sm:p-7">
          <p className="text-sm font-bold uppercase tracking-wider text-sky-600">
            Admin Panel
          </p>
          <h1 className="mt-2 font-heading text-2xl font-bold text-slate-900">
            Login Admin PKBM
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Halaman ini hanya untuk admin melihat data pendaftaran.
          </p>

          {errorMessage ? (
            <p className="mt-4 rounded-xl bg-amber-100 px-3 py-2 text-sm text-amber-700">
              {errorMessage}
            </p>
          ) : null}
          {successMessage ? (
            <p className="mt-4 rounded-xl bg-emerald-100 px-3 py-2 text-sm text-emerald-700">
              {successMessage}
            </p>
          ) : null}
          {loadingActionId ? (
            <p className="mt-4 inline-flex items-center gap-2 rounded-xl bg-sky-100 px-3 py-2 text-sm text-sky-700">
              <LoadingSpinnerIcon />
              Memproses aksi admin, mohon tunggu...
            </p>
          ) : null}

          <form onSubmit={handleLogin} className="mt-4 space-y-3">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Username
              </label>
              <input
                type="text"
                required
                value={loginForm.username}
                onChange={(event) =>
                  setLoginForm((prev) => ({ ...prev, username: event.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none ring-sky-300 focus:ring"
                placeholder="Masukkan username admin"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                Password
              </label>
              <input
                type="password"
                required
                value={loginForm.password}
                onChange={(event) =>
                  setLoginForm((prev) => ({ ...prev, password: event.target.value }))
                }
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none ring-sky-300 focus:ring"
                placeholder="Masukkan password admin"
              />
            </div>
            <button
              type="submit"
              disabled={loadingLogin}
              className="w-full rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 px-4 py-2.5 font-semibold text-white shadow-md transition hover:from-sky-700 hover:to-cyan-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loadingLogin ? "Memproses..." : "Login"}
            </button>
          </form>

          <a
            href="/"
            onClick={(event) => {
              if (!onNavigate) {
                return;
              }
              event.preventDefault();
              onNavigate("/");
            }}
            className="mt-4 inline-flex text-sm font-semibold text-sky-700 transition hover:text-sky-800"
          >
            Kembali ke halaman utama
          </a>
        </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen premium-admin-page bg-slate-100">
      <div className="w-full">
        <div className="premium-admin-shell border-y border-sky-100/80 bg-white/95 p-4 shadow-lg backdrop-blur sm:p-6 lg:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-sky-600">
                Admin Panel
              </p>
              <h1 className="mt-2 font-heading text-2xl font-bold text-slate-900">
                Data Pendaftaran PKBM
              </h1>
              <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-sky-50 px-3 py-1 text-sm text-slate-700">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-sky-100 text-sky-700">
                  <UserIcon />
                </span>
                Login sebagai: <span className="font-semibold">{adminUsername}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href="/"
                onClick={(event) => {
                  if (!onNavigate) {
                    return;
                  }
                  event.preventDefault();
                  onNavigate("/");
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-white px-4 py-2 text-sm font-semibold text-sky-700 shadow-sm transition hover:bg-sky-50"
              >
                <HomeIcon />
                Halaman Utama
              </a>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-900"
              >
                <LogoutIcon />
                Logout
              </button>
            </div>
          </div>

          {errorMessage ? (
            <p className="mt-4 rounded-xl bg-amber-100 px-3 py-2 text-sm text-amber-700">
              {errorMessage}
            </p>
          ) : null}
          {successMessage ? (
            <p className="mt-4 rounded-xl bg-emerald-100 px-3 py-2 text-sm text-emerald-700">
              {successMessage}
            </p>
          ) : null}

          <div className="mt-5 flex flex-wrap gap-3">
            <div className="relative min-w-0 w-full flex-1 sm:min-w-64">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                <SearchIcon />
              </span>
              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cari nama, email, telp, paket..."
                className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3.5 py-2.5 outline-none ring-sky-300 transition focus:ring"
              />
            </div>
            <button
              type="button"
              onClick={() => loadRegistrations(authToken)}
              disabled={loadingData}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-sky-200 bg-white px-4 py-2.5 font-semibold text-sky-700 shadow-sm transition hover:bg-sky-50 disabled:opacity-60 sm:w-auto"
            >
              <RefreshIcon />
              {loadingData ? "Memuat..." : "Refresh"}
            </button>
            {spreadsheetMeta.publicUrl ? (
              <a
                href={spreadsheetMeta.publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 px-4 py-2.5 font-semibold text-white shadow-md transition hover:from-sky-700 hover:to-cyan-700 sm:w-auto"
              >
                <SheetIcon />
                Buka Spreadsheet
              </a>
            ) : null}
          </div>

          {spreadsheetMeta.enabled ? (
            <p className="mt-3 rounded-xl bg-sky-50 px-3 py-2 text-sm text-sky-700">
              Sinkron spreadsheet otomatis aktif. Data baru, perubahan status, dan
              penghapusan otomatis diperbarui ke spreadsheet tanpa perlu klik tombol.
            </p>
          ) : null}

          {!spreadsheetMeta.enabled ? (
            <p className="mt-3 rounded-xl bg-amber-100 px-3 py-2 text-sm text-amber-700">
              Sinkron real-time ke spreadsheet belum aktif. Isi konfigurasi
              Google Sheet di backend/.env.
            </p>
          ) : null}

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50 to-cyan-50 p-4 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
                Total Pendaftar
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{summary.total}</p>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-green-50 p-4 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                ACC
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{summary.approved}</p>
            </div>
            <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-orange-50 p-4 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                Pending
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">{summary.pending}</p>
            </div>
          </div>

          <div className="mt-5 md:hidden">
            {filteredRows.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-500 shadow-sm">
                {loadingData ? "Memuat data..." : "Belum ada data pendaftar."}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredRows.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        ID #{item.id}
                      </p>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                          item.status === "approved"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {item.status === "approved"
                          ? "ACC"
                          : item.notes
                          ? `Pending: ${item.notes}`
                          : "Pending"}
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-bold text-slate-900">{item.fullName}</h3>
                    <div className="mt-2 space-y-1.5 text-sm text-slate-700">
                      <p>Email: {item.email}</p>
                      <p>Telp: {item.phone}</p>
                      <p>Program: {toProgramLabel(item.program)}</p>
                      <p>T. Ajaran: {item.supportingData || "-"}</p>
                      <p>Waktu: {formatDate(item.createdAt)}</p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => openStatusConfirmation(item, "approved")}
                        disabled={loadingActionId === `${item.id}:approved`}
                        title="ACC"
                        aria-label={`ACC pendaftar ${item.fullName}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 shadow-sm transition hover:bg-emerald-600 hover:text-white disabled:opacity-70"
                      >
                        {loadingActionId === `${item.id}:approved` ? (
                          <LoadingSpinnerIcon />
                        ) : (
                          <CheckIcon />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openStatusConfirmation(item, "pending")}
                        disabled={loadingActionId === `${item.id}:pending`}
                        title="Pending"
                        aria-label={`Set pending pendaftar ${item.fullName}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700 shadow-sm transition hover:bg-amber-500 hover:text-white disabled:opacity-70"
                      >
                        {loadingActionId === `${item.id}:pending` ? (
                          <LoadingSpinnerIcon />
                        ) : (
                          <ClockIcon />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteConfirmation(item)}
                        disabled={loadingActionId === `${item.id}:delete`}
                        title="Hapus"
                        aria-label={`Hapus pendaftar ${item.fullName}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 shadow-sm transition hover:bg-rose-600 hover:text-white disabled:opacity-70"
                      >
                        {loadingActionId === `${item.id}:delete` ? (
                          <LoadingSpinnerIcon />
                        ) : (
                          <TrashIcon />
                        )}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 hidden overflow-auto rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
            <table className="min-w-full text-left text-sm">
              <thead className="sticky top-0 z-10 bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-3 py-3 font-semibold">ID</th>
                  <th className="px-3 py-3 font-semibold">Nama</th>
                  <th className="px-3 py-3 font-semibold">Email</th>
                  <th className="px-3 py-3 font-semibold">Telp</th>
                  <th className="px-3 py-3 font-semibold">Program</th>
                  <th className="px-3 py-3 font-semibold">Tahun Ajaran</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 font-semibold">Waktu</th>
                  <th className="px-3 py-3 font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-3 py-6 text-center text-slate-500">
                      {loadingData ? "Memuat data..." : "Belum ada data pendaftar."}
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((item) => (
                    <tr
                      key={item.id}
                      className="border-t border-slate-100 transition hover:bg-sky-50/40"
                    >
                      <td className="px-3 py-3">{item.id}</td>
                      <td className="px-3 py-3 font-medium text-slate-800">
                        {item.fullName}
                      </td>
                      <td className="px-3 py-3">{item.email}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{item.phone}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{toProgramLabel(item.program)}</td>
                      <td className="px-3 py-3 whitespace-nowrap">{item.supportingData || "-"}</td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                            item.status === "approved"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {item.status === "approved"
                            ? "ACC"
                            : item.notes
                            ? `Pending: ${item.notes}`
                            : "Pending"}
                        </span>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        {formatDate(item.createdAt)}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-nowrap gap-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openStatusConfirmation(item, "approved")}
                            disabled={loadingActionId === `${item.id}:approved`}
                            title="ACC"
                            aria-label={`ACC pendaftar ${item.fullName}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-600 hover:text-white disabled:opacity-70"
                          >
                            {loadingActionId === `${item.id}:approved` ? (
                              <LoadingSpinnerIcon />
                            ) : (
                              <CheckIcon />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openStatusConfirmation(item, "pending")}
                            disabled={loadingActionId === `${item.id}:pending`}
                            title="Pending"
                            aria-label={`Set pending pendaftar ${item.fullName}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-amber-500 hover:text-white disabled:opacity-70"
                          >
                            {loadingActionId === `${item.id}:pending` ? (
                              <LoadingSpinnerIcon />
                            ) : (
                              <ClockIcon />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeleteConfirmation(item)}
                            disabled={loadingActionId === `${item.id}:delete`}
                            title="Hapus"
                            aria-label={`Hapus pendaftar ${item.fullName}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-rose-600 hover:text-white disabled:opacity-70"
                          >
                            {loadingActionId === `${item.id}:delete` ? (
                              <LoadingSpinnerIcon />
                            ) : (
                              <TrashIcon />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {statusTarget ? (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[2px]"
          onClick={closeStatusConfirmation}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="status-dialog-title"
          >
            <p
              id="status-dialog-title"
              className="font-heading text-xl font-bold text-slate-900"
            >
              Ubah Status Pendaftaran?
            </p>
            <p className="mt-3 text-sm text-slate-600">
              Data ID #{statusTarget.id}
              {statusTarget.fullName ? ` (${statusTarget.fullName})` : ""} akan
              diubah menjadi{" "}
              <span className="font-semibold text-slate-900">
                {statusTarget.status === "approved" ? "ACC" : "Pending"}
              </span>
              .
            </p>
            <p
              className={`mt-2 text-sm font-semibold ${
                statusTarget.status === "approved"
                  ? "text-emerald-600"
                  : "text-amber-600"
              }`}
            >
              Pastikan status yang dipilih sudah sesuai.
            </p>

            {statusTarget.status === "pending" && (
              <div className="mt-4 rounded-xl bg-slate-50 p-3">
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Catatan Pending (Opsional)
                </label>
                <select
                  value={pendingNoteOption}
                  onChange={(e) => setPendingNoteOption(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                >
                  <option value="belum di proses">Belum di proses</option>
                  <option value="administrasi belum lengkap">Administrasi belum lengkap</option>
                  <option value="lainnya">Lainnya (Ketik sendiri)</option>
                </select>
                {pendingNoteOption === "lainnya" && (
                  <input
                    type="text"
                    value={pendingCustomNote}
                    onChange={(e) => setPendingCustomNote(e.target.value)}
                    placeholder="Tulis catatan..."
                    className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  />
                )}
              </div>
            )}

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={closeStatusConfirmation}
                disabled={
                  loadingActionId === `${statusTarget.id}:${statusTarget.status}`
                }
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  let finalNote = null;
                  if (statusTarget.status === "pending") {
                    finalNote = pendingNoteOption === "lainnya" ? pendingCustomNote : pendingNoteOption;
                  }
                  const success = await handleUpdateStatus(
                    statusTarget.id,
                    statusTarget.status,
                    finalNote
                  );
                  if (success) {
                    setStatusTarget((current) =>
                      current?.id === statusTarget.id &&
                      current?.status === statusTarget.status
                        ? null
                        : current
                    );
                  }
                }}
                disabled={
                  loadingActionId === `${statusTarget.id}:${statusTarget.status}`
                }
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-70 ${
                  statusTarget.status === "approved"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-amber-500 hover:bg-amber-600"
                }`}
              >
                {loadingActionId === `${statusTarget.id}:${statusTarget.status}` ? (
                  <>
                    <LoadingSpinnerIcon />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    {statusTarget.status === "approved" ? (
                      <CheckIcon />
                    ) : (
                      <ClockIcon />
                    )}
                    {statusTarget.status === "approved"
                      ? "Ya, Ubah ke ACC"
                      : "Ya, Ubah ke Pending"}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {deleteTarget ? (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[2px]"
          onClick={closeDeleteConfirmation}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-dialog-title"
          >
            <p
              id="delete-dialog-title"
              className="font-heading text-xl font-bold text-slate-900"
            >
              Hapus Data Pendaftaran?
            </p>
            <p className="mt-3 text-sm text-slate-600">
              Data ID #{deleteTarget.id}
              {deleteTarget.fullName ? ` (${deleteTarget.fullName})` : ""} akan
              dihapus permanen dari Admin Panel dan spreadsheet.
            </p>
            <p className="mt-2 text-sm font-semibold text-rose-600">
              Tindakan ini tidak bisa dibatalkan.
            </p>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={closeDeleteConfirmation}
                disabled={loadingActionId === `${deleteTarget.id}:delete`}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleDeleteRegistration(deleteTarget.id)}
                disabled={loadingActionId === `${deleteTarget.id}:delete`}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {loadingActionId === `${deleteTarget.id}:delete` ? (
                  <>
                    <LoadingSpinnerIcon />
                    Menghapus...
                  </>
                ) : (
                  <>
                    <TrashIcon />
                    Hapus Data
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

