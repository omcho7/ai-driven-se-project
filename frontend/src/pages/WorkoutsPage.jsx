import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  deleteWorkout,
  getTrainingBlock,
  listWorkouts,
} from "../services/api";
import { useWorkoutsStore } from "../workoutsStore";

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

export default function WorkoutsPage() {
  const { trainingBlockId } = useParams();
  const block = useWorkoutsStore((state) => state.trainingBlock);
  const workouts = useWorkoutsStore((state) => state.workouts);
  const loading = useWorkoutsStore((state) => state.loading);
  const error = useWorkoutsStore((state) => state.error);
  const setLoading = useWorkoutsStore((state) => state.setLoading);
  const setError = useWorkoutsStore((state) => state.setError);
  const setTrainingBlock = useWorkoutsStore(
    (state) => state.setTrainingBlock,
  );
  const setWorkouts = useWorkoutsStore((state) => state.setWorkouts);
  const removeWorkout = useWorkoutsStore((state) => state.removeWorkout);
  const [actionError, setActionError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const loadWorkouts = useCallback(async () => {
    setLoading();
    try {
      const [loadedBlock, loadedWorkouts] = await Promise.all([
        getTrainingBlock(trainingBlockId),
        listWorkouts(trainingBlockId),
      ]);
      setTrainingBlock(loadedBlock);
      setWorkouts(loadedWorkouts);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }, [setError, setLoading, setTrainingBlock, setWorkouts, trainingBlockId]);

  useEffect(() => {
    loadWorkouts();
  }, [loadWorkouts]);

  async function handleDelete(workout) {
    setActionError("");
    setDeletingId(workout.id);
    try {
      await deleteWorkout(trainingBlockId, workout.id);
      removeWorkout(workout.id);
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="workouts-page">
      <header className="workouts-header">
        <div>
          <Link to="/app/training-blocks">Training blocks</Link>
          <h1>{block ? `${block.name} workouts` : "Workouts"}</h1>
          <p>Log and review training sessions in this block.</p>
        </div>
        <Link
          className="workout-primary-link"
          to={`/app/training-blocks/${trainingBlockId}/workouts/new`}
        >
          Log a workout
        </Link>
      </header>

      {error && (
        <section className="workout-panel" aria-label="Loading error">
          <p role="alert">{error}</p>
          <button onClick={loadWorkouts} type="button">
            Retry
          </button>
        </section>
      )}
      {actionError && <p role="alert">{actionError}</p>}

      <section className="workout-panel" aria-labelledby="workouts-list">
        <h2 id="workouts-list">Workouts</h2>
        {loading ? (
          <p role="status">Loading workouts...</p>
        ) : workouts.length === 0 ? (
          <p>No workouts yet. Log your first session to get started.</p>
        ) : (
          <ul className="workout-list">
            {workouts.map((workout) => (
              <li className="workout-card" key={workout.id}>
                <div>
                  <h3>
                    <Link
                      to={`/app/training-blocks/${trainingBlockId}/workouts/${workout.id}`}
                    >
                      {formatDate(workout.performed_at)}
                    </Link>
                  </h3>
                  <p>
                    {workout.sets.length}{" "}
                    {workout.sets.length === 1 ? "set" : "sets"}
                    {workout.tags.length > 0 &&
                      ` · ${workout.tags.map((tag) => tag.name).join(", ")}`}
                  </p>
                  {workout.notes && <p>{workout.notes}</p>}
                </div>
                <div className="workout-actions">
                  <Link
                    to={`/app/training-blocks/${trainingBlockId}/workouts/${workout.id}`}
                  >
                    View
                  </Link>
                  <Link
                    to={`/app/training-blocks/${trainingBlockId}/workouts/${workout.id}/edit`}
                  >
                    Edit
                  </Link>
                  <button
                    className="danger-button"
                    disabled={deletingId === workout.id}
                    onClick={() => handleDelete(workout)}
                    type="button"
                  >
                    {deletingId === workout.id ? "Deleting..." : "Delete"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
