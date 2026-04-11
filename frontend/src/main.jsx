import React, { useCallback, useEffect, useRef, useState } from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import AdminPanel from "./AdminPanel";
import AuthPage from "./AuthPage";
import {
  clearUserSession,
  loadUserSession,
  verifyUserSession
} from "./authStorage";
import "./index.css";

const ADMIN_PATH = (import.meta.env.VITE_ADMIN_PATH || "/admin").trim() || "/admin";
const ADMIN_PATH_LOWER = ADMIN_PATH.toLowerCase();

function toView(pathname) {
  const normalizedPath = String(pathname || "").toLowerCase();
  if (normalizedPath.startsWith(ADMIN_PATH_LOWER)) {
    return "admin";
  }
  if (normalizedPath.startsWith("/login")) {
    return "login";
  }
  return "home";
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
      const nextPath =
        normalizedPath === "/admin" || normalizedPath === ADMIN_PATH
          ? ADMIN_PATH
          : normalizedPath === "/login"
          ? "/login"
          : "/";
      const nextView = toView(nextPath);
      const currentPath = window.location.pathname;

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

ReactDOM.createRoot(document.getElementById("root")).render(<RootRouter />);
