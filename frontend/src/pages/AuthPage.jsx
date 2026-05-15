import { useState } from "react";
import { loginUser, registerUser, loginWithGoogle } from "../utils/authStorage";
import authHeroPhoto from "../assets/images/paket-b12365c4.webp";
import { LogIn, UserPlus, Mail, Lock, User, Phone } from "lucide-react";
import { useGoogleLogin } from '@react-oauth/google';

const GoogleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
  </svg>
);

export default function AuthPage({ onNavigate, onLoginSuccess }) {
  const [mode, setMode] = useState(() => {
    const searchParams = new URLSearchParams(window.location.search);
    return searchParams.get("mode") === "register" ? "register" : "login";
  });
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

  // Gunakan Google Login kustom agar kita bisa kirim credential ke backend
  const handleGoogleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      setLoading(true);
      setStatus({ type: "", message: "" });
      
      try {
        const result = await loginWithGoogle(tokenResponse.access_token);
        if (!result.success) {
          setStatus({ type: "error", message: result.message });
          setLoading(false);
          return;
        }

        setStatus({ type: "success", message: "Login Google berhasil. Mengarahkan ke homepage..." });
        if (onLoginSuccess) {
          onLoginSuccess(result.session);
        }
        setTimeout(() => {
          goHome();
          setLoading(false);
        }, 220);
      } catch (err) {
        setStatus({ type: "error", message: "Gagal memproses login Google." });
        setLoading(false);
      }
    },
    onError: () => {
      setStatus({ type: "error", message: "Gagal menyambungkan ke Google." });
    }
  });

  return (
    <div className="min-h-screen premium-auth-page bg-[#f8fafc]">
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

        <div className="auth-form-side flex items-center justify-center p-6 sm:p-8 lg:p-10 bg-[#f8fafc]">
          <div className="auth-form-card mx-auto w-full max-w-[440px] rounded-3xl bg-white p-8 shadow-[0_4px_40px_rgba(0,0,0,0.04)] sm:p-10 border border-slate-100">
            <div className="mb-8 flex flex-col items-center text-center">
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-[#0f284b]">
                {mode === "login" ? (
                  <LogIn size={26} strokeWidth={2.5} />
                ) : (
                  <UserPlus size={26} strokeWidth={2.5} />
                )}
              </div>
              <h2 className="mb-2 font-heading text-[26px] font-bold tracking-tight text-[#0f284b]">
                {mode === "login" ? "Selamat Datang" : "Daftar Akun"}
              </h2>
              <p className="text-sm text-slate-500">
                {mode === "login"
                  ? "Silakan masuk untuk melanjutkan ke PKBM"
                  : "Bergabunglah dengan PKBM sekarang"}
              </p>
            </div>

            {status.message && (
              <p
                className={`mb-6 rounded-xl px-4 py-3 text-sm font-medium ${
                  status.type === "success"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-100"
                    : "bg-amber-50 text-amber-700 border border-amber-100"
                }`}
              >
                {status.message}
              </p>
            )}

            {mode === "login" ? (
              <form className="space-y-4" onSubmit={handleLogin}>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Email
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                      <Mail size={18} />
                    </div>
                    <input
                      type="email"
                      required
                      value={loginForm.email}
                      onChange={(e) => onChangeLogin("email", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-3.5 pl-11 pr-4 text-sm text-slate-800 outline-none transition focus:border-[#0f284b] focus:ring-1 focus:ring-[#0f284b]"
                      placeholder="email@contoh.com"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Password
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                      <Lock size={18} />
                    </div>
                    <input
                      type="password"
                      required
                      value={loginForm.password}
                      onChange={(e) => onChangeLogin("password", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-3.5 pl-11 pr-4 text-sm text-slate-800 outline-none transition focus:border-[#0f284b] focus:ring-1 focus:ring-[#0f284b]"
                      placeholder="••••••••"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-[#0f284b] py-3.5 text-sm font-semibold text-white transition hover:bg-[#0a1b33] disabled:opacity-70 shadow-md hover:shadow-lg"
                  >
                    {loading ? "Memproses..." : "Masuk"}
                  </button>
                </div>
              </form>
            ) : (
              <form className="space-y-4" onSubmit={handleRegister}>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Nama Lengkap
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                      <User size={18} />
                    </div>
                    <input
                      type="text"
                      required
                      value={registerForm.fullName}
                      onChange={(e) => onChangeRegister("fullName", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm text-slate-800 outline-none transition focus:border-[#0f284b] focus:ring-1 focus:ring-[#0f284b]"
                      placeholder="Nama Anda"
                    />
                  </div>
                </div>
                {/* Kolom Nomor Kontak tetap ada, tetapi dibuat opsional atau disesuaikan */}
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Nomor Kontak
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                      <Phone size={18} />
                    </div>
                    <input
                      type="tel"
                      required
                      value={registerForm.phone}
                      onChange={(e) => onChangeRegister("phone", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm text-slate-800 outline-none transition focus:border-[#0f284b] focus:ring-1 focus:ring-[#0f284b]"
                      placeholder="08xxxxxxxxxx"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Email
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                      <Mail size={18} />
                    </div>
                    <input
                      type="email"
                      required
                      value={registerForm.email}
                      onChange={(e) => onChangeRegister("email", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm text-slate-800 outline-none transition focus:border-[#0f284b] focus:ring-1 focus:ring-[#0f284b]"
                      placeholder="email@contoh.com"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Password
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                      <Lock size={18} />
                    </div>
                    <input
                      type="password"
                      required
                      value={registerForm.password}
                      onChange={(e) => onChangeRegister("password", e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm text-slate-800 outline-none transition focus:border-[#0f284b] focus:ring-1 focus:ring-[#0f284b]"
                      placeholder="••••••••"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Konfirmasi Password
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                      <Lock size={18} />
                    </div>
                    <input
                      type="password"
                      required
                      value={registerForm.confirmPassword}
                      onChange={(e) =>
                        onChangeRegister("confirmPassword", e.target.value)
                      }
                      className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm text-slate-800 outline-none transition focus:border-[#0f284b] focus:ring-1 focus:ring-[#0f284b]"
                      placeholder="••••••••"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-[#0f284b] py-3.5 text-sm font-semibold text-white transition hover:bg-[#0a1b33] disabled:opacity-70 shadow-md hover:shadow-lg"
                  >
                    {loading ? "Memproses..." : "Daftar"}
                  </button>
                </div>
              </form>
            )}

            <div className="relative my-7">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="bg-white px-4 text-slate-400">atau</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:border-slate-300"
            >
              <GoogleIcon />
              Masuk dengan Google
            </button>

            <div className="mt-8 text-center text-sm text-slate-500">
              {mode === "login" ? (
                <>
                  Belum punya akun?{" "}
                  <button
                    onClick={() => setMode("register")}
                    className="font-semibold text-[#0f284b] hover:underline"
                  >
                    Daftar
                  </button>
                </>
              ) : (
                <>
                  Sudah punya akun?{" "}
                  <button
                    onClick={() => setMode("login")}
                    className="font-semibold text-[#0f284b] hover:underline"
                  >
                    Masuk
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
