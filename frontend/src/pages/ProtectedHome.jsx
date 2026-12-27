import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { logout } from "../services/api";
import { useAuthStore } from "../store";

export default function ProtectedHome() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const user = useAuthStore((state) => state.user);
  const setUnauthenticated = useAuthStore((state) => state.setUnauthenticated);
  const navigate = useNavigate();

  async function handleLogout() {
    setError("");
    setLoading(true);
    try {
      await logout();
      setUnauthenticated();
      navigate("/login", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>IronLog</h1>
        <p>Signed in as {user?.email}</p>
        {error && <p role="alert">{error}</p>}
        <button disabled={loading} onClick={handleLogout} type="button">
          {loading ? "Signing out..." : "Sign out"}
        </button>
      </section>
    </main>
  );
}
