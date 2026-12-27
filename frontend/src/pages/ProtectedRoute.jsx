import { useEffect } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { ApiError, getCurrentUser } from "../services/api";
import { useAuthStore } from "../store";

export default function ProtectedRoute() {
  const status = useAuthStore((state) => state.status);
  const error = useAuthStore((state) => state.error);
  const setAuthenticated = useAuthStore((state) => state.setAuthenticated);
  const setUnauthenticated = useAuthStore((state) => state.setUnauthenticated);
  const setAuthError = useAuthStore((state) => state.setAuthError);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((user) => {
        if (active) setAuthenticated(user);
      })
      .catch((requestError) => {
        if (!active) return;
        if (requestError instanceof ApiError && requestError.status === 401) {
          setUnauthenticated();
        } else {
          setAuthError("Unable to verify your session. Try reloading.");
        }
      });
    return () => {
      active = false;
    };
  }, [setAuthenticated, setAuthError, setUnauthenticated]);

  if (status === "loading") {
    return <main className="auth-page">Checking your session...</main>;
  }
  if (status === "error") {
    return (
      <main className="auth-page">
        <p role="alert">{error}</p>
        <button onClick={() => window.location.reload()} type="button">
          Retry
        </button>
      </main>
    );
  }
  if (status !== "authenticated") {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}
