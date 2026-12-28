import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  createWorkout,
  getTrainingBlock,
  getWorkout,
  updateWorkout,
} from "../services/api";
import { useWorkoutsStore } from "../workoutsStore";

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function toLocalDateTime(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

export default function WorkoutFormPage() {
  const { trainingBlockId, workoutId } = useParams();
  const isEditing = Boolean(workoutId);
  const block = useWorkoutsStore((state) => state.trainingBlock);
  const loading = useWorkoutsStore((state) => state.loading);
  const error = useWorkoutsStore((state) => state.error);
  const setLoading = useWorkoutsStore((state) => state.setLoading);
  const setError = useWorkoutsStore((state) => state.setError);
  const setTrainingBlock = useWorkoutsStore(
    (state) => state.setTrainingBlock,
  );
  const setLoaded = useWorkoutsStore((state) => state.setLoaded);
  const upsertWorkout = useWorkoutsStore((state) => state.upsertWorkout);
  const [form, setForm] = useState({
    performed_at: toLocalDateTime(),
    notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    setLoading();
    const requests = isEditing
      ? Promise.all([
          getTrainingBlock(trainingBlockId),
          getWorkout(trainingBlockId, workoutId),
        ])
      : Promise.all([getTrainingBlock(trainingBlockId)]);
    requests
      .then(([loadedBlock, workout]) => {
        if (!active) return;
        setTrainingBlock(loadedBlock);
        if (workout) {
          upsertWorkout(workout);
          setLoaded();
          setForm({
            performed_at: toLocalDateTime(workout.performed_at),
            notes: workout.notes ?? "",
          });
        } else {
          setLoaded();
        }
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      });
    return () => {
      active = false;
    };
  }, [
    isEditing,
    setError,
    setLoading,
    setLoaded,
    setTrainingBlock,
    trainingBlockId,
    upsertWorkout,
    workoutId,
  ]);

  async function handleSubmit(event) {
    event.preventDefault();
    setActionError("");
    const performedAt = new Date(form.performed_at);
    if (Number.isNaN(performedAt.getTime())) {
      setActionError("Enter a valid workout date and time.");
      return;
    }

    setSaving(true);
    const payload = {
      performed_at: performedAt.toISOString(),
      notes: form.notes.trim() || null,
    };
    try {
      const workout = isEditing
        ? await updateWorkout(trainingBlockId, workoutId, payload)
        : await createWorkout(trainingBlockId, payload);
      upsertWorkout(workout);
      navigate(
        `/app/training-blocks/${trainingBlockId}/workouts/${workout.id}`,
      );
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  }

  const backLink = `/app/training-blocks/${trainingBlockId}/workouts`;

  if (loading) {
    return (
      <main className="workouts-page">
        <p role="status">Loading workout...</p>
      </main>
    );
  }

  return (
    <main className="workouts-page">
      <header className="workouts-header">
        <div>
          <Link to={backLink}>Back to workouts</Link>
          <h1>{isEditing ? "Edit workout" : "Log a workout"}</h1>
          <p>{block?.name ?? "Training block"}</p>
        </div>
      </header>
      {error ? (
        <section className="workout-panel">
          <p role="alert">{error}</p>
          <Link to="/app/training-blocks">Return to training blocks</Link>
        </section>
      ) : (
        <section className="workout-panel">
          <form className="workout-form" onSubmit={handleSubmit}>
            <label>
              Performed at
              <input
                onChange={(event) =>
                  setForm({ ...form, performed_at: event.target.value })
                }
                required
                type="datetime-local"
                value={form.performed_at}
              />
            </label>
            <label>
              Post-workout notes
              <textarea
                onChange={(event) =>
                  setForm({ ...form, notes: event.target.value })
                }
                placeholder="How did the session go?"
                rows={5}
                value={form.notes}
              />
            </label>
            {actionError && <p role="alert">{actionError}</p>}
            <div className="workout-actions">
              <button disabled={saving} type="submit">
                {saving
                  ? "Saving..."
                  : isEditing
                    ? "Save changes"
                    : "Create workout"}
              </button>
              <Link to={backLink}>Cancel</Link>
            </div>
          </form>
        </section>
      )}
    </main>
  );
}
