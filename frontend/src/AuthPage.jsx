import { useState } from "react";
import { loginUser, registerUser } from "./authStorage";
import authHeroPhoto from "./assets/images/paket-b12365c4.webp";

export default function AuthPage({ onNavigate, onLoginSuccess }) {
  const [mode, setMode] = useState("login");
  const [loginForm, setLoginForm] = useState({
    email: "",
    password: ""
  });
  const [registerForm, setRegisterForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    password: "",
    confirmPassword: ""
  });
  const [status, setStatus] = useState({
    type: "",
    message: ""
  });
  const [loading, setLoading] = useState(false);

  function onChangeLogin(field, value) {
    setLoginForm((prev) => ({ ...prev, [field]: value }));
  }

  function onChangeRegister(field, value) {
    setRegisterForm((prev) => ({ ...prev, [field]: value }));
  }

  function goHome() {
    if (!onNavigate) {
      return;
    }
    onNavigate("/");
  }

  async function handleLogin(event) {
    event.preventDefault();
    setLoading(true);
    setStatus({ type: "", message: "" });
    try {
      const result = await loginUser(loginForm);
      if (!result.success) {
        setStatus({ type: "error", message: result.message });
        setLoading(false);
        return;
      }

      setStatus({ type: "success", message: "Login berhasil. Mengarahkan ke homepage..." });
      if (onLoginSuccess) {
        onLoginSuccess(result.session);
      }
      setTimeout(() => {
        goHome();
        setLoading(false);
      }, 220);
    } catch (error) {
      setStatus({
        type: "error",
        message: error?.message || "Login gagal. Silakan coba lagi."
      });
      setLoading(false);
    }
  }

  async function handleRegister(event) {
    event.preventDefault();
    setLoading(true);
    setStatus({ type: "", message: "" });

    const password = String(registerForm.password || "");
    const confirmPassword = String(registerForm.confirmPassword || "");

    if (password.length < 6) {
      setStatus({ type: "error", message: "Password minimal 6 karakter." });
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setStatus({ type: "error", message: "Konfirmasi password tidak sama." });
      setLoading(false);
      return;
    }

    try {
      const result = await registerUser(registerForm);
      if (!result.success) {
        setStatus({ type: "error", message: result.message });
        setLoading(false);
        return;
      }

      setStatus({
        type: "success",
        message: "Akun berhasil dibuat. Anda sudah login dan akan diarahkan ke homepage."
      });
      if (onLoginSuccess) {
        onLoginSuccess(result.session);
      }
      setTimeout(() => {
        goHome();
        setLoading(false);
      }, 220);
    } catch (error) {
      setStatus({
        type: "error",
        message: error?.message || "Register gagal. Silakan coba lagi."
      });
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen premium-auth-page bg-slate-100">
      <div className="premium-auth-shell grid min-h-screen overflow-hidden bg-white lg:grid-cols-[1.05fr_0.95fr]">
          <div
            className="auth-hero-panel relative overflow-hidden p-6 text-white sm:p-8 lg:p-10"
            style={{
              backgroundImage: `url(${authHeroPhoto})`
            }}
          >
            <div className="auth-hero-overlay absolute inset-0" aria-hidden="true" />
            <div className="auth-hero-pattern absolute inset-0" aria-hidden="true" />
            <div className="relative z-10">
              <button
                type="button"
                onClick={goHome}
                className="inline-flex rounded-full border border-white/40 bg-white/15 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/25 sm:px-4 sm:text-sm"
              >
                Kembali ke Homepage
              </button>

              <p className="mt-6 text-xs font-bold uppercase tracking-[0.25em] text-cyan-100">
                Akun Pengguna
              </p>
              <h1 className="auth-title mt-3 font-heading text-3xl font-bold leading-tight sm:text-4xl">
                Selamat Datang Kembali
              </h1>
              <p className="mt-4 max-w-lg text-sm text-sky-100 sm:text-base">
                Login untuk memilih paket PKBM, isi data pendaftaran, dan kirim
                data dengan alur yang jelas.
              </p>
            </div>

            <div className="auth-hero-photo-wrap relative z-10 mt-8 max-w-xl rounded-2xl border border-white/30 bg-white/12 p-5 backdrop-blur-md">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-100">
                Alur Cepat
              </p>
              <ul className="mt-3 space-y-2 text-sm text-sky-100 sm:text-base">
                <li>1. Login atau register akun</li>
                <li>2. Pilih paket A, B, atau C</li>
                <li>3. Isi data diri lalu review</li>
                <li>4. Kirim pendaftaran ke sistem</li>
              </ul>
            </div>
          </div>

          <div className="auth-form-side flex items-center justify-center p-6 sm:p-8 lg:p-10">
            <div className="auth-form-card mx-auto w-full max-w-[460px] rounded-3xl border border-slate-200 bg-white p-6 shadow-lg sm:p-7">
              <h2 className="auth-form-title mb-5 text-center font-heading text-4xl font-bold text-slate-900">
                {mode === "login" ? "Login" : "Register"}
              </h2>
              <div className="auth-mode-switch mb-6 inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setMode("login")}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  mode === "login"
                    ? "bg-white text-sky-700 shadow"
                    : "text-slate-600 hover:text-slate-800"
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => setMode("register")}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  mode === "register"
                    ? "bg-white text-sky-700 shadow"
                    : "text-slate-600 hover:text-slate-800"
                }`}
              >
                Register
              </button>
              </div>

              {status.message ? (
                <p
                  className={`mb-4 rounded-xl px-3 py-2 text-sm ${
                    status.type === "success"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {status.message}
                </p>
              ) : null}

              {mode === "login" ? (
                <form className="space-y-3" onSubmit={handleLogin}>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={loginForm.email}
                      onChange={(event) => onChangeLogin("email", event.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none ring-sky-300 focus:ring"
                      placeholder="nama@email.com"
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
                      onChange={(event) => onChangeLogin("password", event.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none ring-sky-300 focus:ring"
                      placeholder="Masukkan password"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-sky-600 px-4 py-2.5 font-semibold text-white transition hover:bg-sky-700 disabled:opacity-70"
                  >
                    {loading ? "Memproses..." : "Masuk"}
                  </button>
                </form>
              ) : (
                <form className="space-y-3" onSubmit={handleRegister}>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      required
                      value={registerForm.fullName}
                      onChange={(event) => onChangeRegister("fullName", event.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none ring-sky-300 focus:ring"
                      placeholder="Nama lengkap"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Nomor Kontak
                    </label>
                    <input
                      type="tel"
                      required
                      value={registerForm.phone}
                      onChange={(event) => onChangeRegister("phone", event.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none ring-sky-300 focus:ring"
                      placeholder="08xxxxxxxxxx"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={registerForm.email}
                      onChange={(event) => onChangeRegister("email", event.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none ring-sky-300 focus:ring"
                      placeholder="nama@email.com"
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                        Password
                      </label>
                      <input
                        type="password"
                        required
                        value={registerForm.password}
                        onChange={(event) => onChangeRegister("password", event.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none ring-sky-300 focus:ring"
                        placeholder="Minimal 6 karakter"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                        Konfirmasi
                      </label>
                      <input
                        type="password"
                        required
                        value={registerForm.confirmPassword}
                        onChange={(event) =>
                          onChangeRegister("confirmPassword", event.target.value)
                        }
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 outline-none ring-sky-300 focus:ring"
                        placeholder="Ulangi password"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-sky-600 px-4 py-2.5 font-semibold text-white transition hover:bg-sky-700 disabled:opacity-70"
                  >
                    {loading ? "Memproses..." : "Buat Akun"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
    </div>
  );
}
