import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { logout } from "../services/api";
import { useAuthStore } from "../store";
import { useTrainingBlocksStore } from "../trainingBlocksStore";
import { useWorkoutsStore } from "../workoutsStore";

export default function ProtectedHome() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const user = useAuthStore((state) => state.user);
  const setUnauthenticated = useAuthStore((state) => state.setUnauthenticated);
  const clearBlocks = useTrainingBlocksStore((state) => state.clearBlocks);
  const clearWorkouts = useWorkoutsStore((state) => state.clearWorkouts);
  const navigate = useNavigate();

  async function handleLogout() {
    setError("");
    setLoading(true);
    try {
      await logout();
      setUnauthenticated();
      clearBlocks();
      clearWorkouts();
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
        <p>
          <Link to="/app/training-blocks">Manage training blocks</Link>
        </p>
        {error && <p role="alert">{error}</p>}
        <button disabled={loading} onClick={handleLogout} type="button">
          {loading ? "Signing out..." : "Sign out"}
        </button>
      </section>
    </main>
  );
}
