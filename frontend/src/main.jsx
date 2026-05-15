import React, { useCallback, useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom/client";
import App from "./pages/Home";
import AdminPanel from "./pages/AdminPanel";
import AuthPage from "./pages/AuthPage";
import {
  clearUserSession,
  loadUserSession,
  verifyUserSession
} from "./utils/authStorage";
import { GoogleOAuthProvider } from '@react-oauth/google';
import "./index.css";

const GOOGLE_CLIENT_ID =
  String(import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim() ||
  "586257156096-mivvbjjkp7hnmdf5lb9vr62f9npm1ekp.apps.googleusercontent.com";
const APP_VIEW = String(import.meta.env.VITE_APP_VIEW || "").trim().toLowerCase();
const IS_ADMIN_ONLY = APP_VIEW === "admin";
const PUBLIC_APP_URL =
  String(import.meta.env.VITE_PUBLIC_APP_URL || "http://localhost:5173/").trim() ||
  "http://localhost:5173/";

function toView(pathname) {
  if (IS_ADMIN_ONLY) {
    return "admin";
  }

  const normalizedPath = String(pathname || "").toLowerCase();
  if (normalizedPath.startsWith("/login")) {
    return "login";
  }
  return "home";
}

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.error("UI fatal error:", error);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-100 px-4 py-12">
          <div className="mx-auto w-full max-w-lg rounded-2xl border border-sky-100 bg-white p-6 text-center shadow-lg">
            <p className="text-sm font-bold uppercase tracking-wider text-sky-600">
              Sistem Perlu Dimuat Ulang
            </p>
            <h1 className="mt-2 font-heading text-2xl font-bold text-slate-900">
              Terjadi gangguan tampilan
            </h1>
            <p className="mt-3 text-sm text-slate-600">
              Silakan muat ulang halaman. Data yang sudah tersimpan di server
              tetap aman.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function RootRouter() {
  const [view, setView] = useState(() => toView(window.location.pathname));
  const [viewTransitionKey, setViewTransitionKey] = useState(0);
  const [routePhase, setRoutePhase] = useState("idle");
  const [isRouteTransitioning, setIsRouteTransitioning] = useState(false);
  const [userSession, setUserSession] = useState(() => loadUserSession());
  const routeTimersRef = useRef([]);

  const clearRouteTimers = useCallback(() => {
    routeTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
    routeTimersRef.current = [];
  }, []);

  const startRouteTransition = useCallback(
    (nextView) => {
      clearRouteTimers();
      setIsRouteTransitioning(true);
      setRoutePhase("out");

      const outTimer = window.setTimeout(() => {
        setView(nextView);
        setViewTransitionKey((prev) => prev + 1);
        window.scrollTo({ top: 0, left: 0, behavior: "auto" });
        setRoutePhase("in");

        const inTimer = window.setTimeout(() => {
          setRoutePhase("idle");
          setIsRouteTransitioning(false);
        }, 280);

        routeTimersRef.current.push(inTimer);
      }, 130);

      routeTimersRef.current.push(outTimer);
    },
    [clearRouteTimers]
  );

  const handleNavigate = useCallback(
    (path) => {
      const normalizedPath = String(path || "/");
      if (IS_ADMIN_ONLY && normalizedPath === "/") {
        window.location.href = PUBLIC_APP_URL;
        return;
      }

      const nextPath =
        normalizedPath.startsWith("/login")
          ? normalizedPath
          : "/";
      const nextView = toView(nextPath);
      const currentPath = `${window.location.pathname}${window.location.search}`;

      if (currentPath !== nextPath) {
        window.history.pushState({}, "", nextPath);
      }

      if (view !== nextView) {
        startRouteTransition(nextView);
        return;
      }

      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    },
    [startRouteTransition, view]
  );

  useEffect(() => {
    function handlePopState() {
      const nextView = toView(window.location.pathname);
      if (nextView === view) {
        return;
      }
      startRouteTransition(nextView);
    }

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [startRouteTransition, view]);

  useEffect(() => {
    return () => {
      clearRouteTimers();
    };
  }, [clearRouteTimers]);

  useEffect(() => {
    let isMounted = true;

    verifyUserSession().then((result) => {
      if (!isMounted) {
        return;
      }
      if (!result.success) {
        setUserSession(null);
        return;
      }
      setUserSession(result.session);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleUserLoginSuccess = useCallback((session) => {
    setUserSession(session || loadUserSession());
  }, []);

  const handleUserLogout = useCallback(() => {
    clearUserSession();
    setUserSession(null);
  }, []);

  return (
    <div className={`page-switch ${isRouteTransitioning ? "is-route-transitioning" : ""}`}>
      <div
        key={viewTransitionKey}
        className={`page-switch-view ${routePhase !== "idle" ? `route-${routePhase}` : ""}`}
      >
        {view === "admin" ? (
          <AdminPanel onNavigate={handleNavigate} />
        ) : view === "login" ? (
          <AuthPage
            onNavigate={handleNavigate}
            onLoginSuccess={handleUserLoginSuccess}
          />
        ) : (
          <App
            onNavigate={handleNavigate}
            userSession={userSession}
            onUserLogout={handleUserLogout}
          />
        )}
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
    <AppErrorBoundary>
      <RootRouter />
    </AppErrorBoundary>
  </GoogleOAuthProvider>
);
