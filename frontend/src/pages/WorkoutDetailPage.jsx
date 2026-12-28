import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  createExercise,
  createWorkoutSet,
  deleteWorkoutSet,
  getTrainingBlock,
  getWorkout,
  listExercises,
  listTags,
  replaceWorkoutTags,
  updateWorkoutSet,
} from "../services/api";
import { useWorkoutsStore } from "../workoutsStore";

function getErrorMessage(error) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

function ExerciseSetForm({
  exercises,
  initialSet,
  onCancel,
  onSubmit,
  saving,
}) {
  const [form, setForm] = useState({
    exercise_id: initialSet?.exercise_id?.toString() ?? "",
    set_number: initialSet?.set_number?.toString() ?? "1",
    reps: initialSet?.reps?.toString() ?? "",
    weight: initialSet?.weight?.toString() ?? "0",
  });
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    const payload = {
      exercise_id: Number(form.exercise_id),
      set_number: Number(form.set_number),
      reps: Number(form.reps),
      weight: Number(form.weight),
    };
    if (!payload.exercise_id) {
      setError("Select an exercise.");
      return;
    }
    if (!Number.isInteger(payload.set_number) || payload.set_number < 1) {
      setError("Set number must be a positive whole number.");
      return;
    }
    if (!Number.isInteger(payload.reps) || payload.reps < 1) {
      setError("Reps must be a positive whole number.");
      return;
    }
    if (!Number.isFinite(payload.weight) || payload.weight < 0) {
      setError("Weight must be zero or greater.");
      return;
    }
    try {
      await onSubmit(payload);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  return (
    <form className="set-form" onSubmit={handleSubmit}>
      <label>
        Exercise
        <select
          onChange={(event) =>
            setForm({ ...form, exercise_id: event.target.value })
          }
          required
          value={form.exercise_id}
        >
          <option value="">Select an exercise</option>
          {exercises.map((exercise) => (
            <option key={exercise.id} value={exercise.id}>
              {exercise.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Set number
        <input
          min="1"
          onChange={(event) =>
            setForm({ ...form, set_number: event.target.value })
          }
          required
          step="1"
          type="number"
          value={form.set_number}
        />
      </label>
      <label>
        Reps
        <input
          min="1"
          onChange={(event) => setForm({ ...form, reps: event.target.value })}
          required
          step="1"
          type="number"
          value={form.reps}
        />
      </label>
      <label>
        Weight
        <input
          min="0"
          onChange={(event) => setForm({ ...form, weight: event.target.value })}
          required
          step="0.01"
          type="number"
          value={form.weight}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="workout-actions">
        <button disabled={saving || exercises.length === 0} type="submit">
          {saving ? "Saving..." : initialSet ? "Save set" : "Add set"}
        </button>
        {onCancel && (
          <button onClick={onCancel} type="button">
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default function WorkoutDetailPage() {
  const { trainingBlockId, workoutId } = useParams();
  const block = useWorkoutsStore((state) => state.trainingBlock);
  const workout = useWorkoutsStore((state) => state.workout);
  const exercises = useWorkoutsStore((state) => state.exercises);
  const tags = useWorkoutsStore((state) => state.tags);
  const loading = useWorkoutsStore((state) => state.loading);
  const error = useWorkoutsStore((state) => state.error);
  const setLoading = useWorkoutsStore((state) => state.setLoading);
  const setError = useWorkoutsStore((state) => state.setError);
  const setTrainingBlock = useWorkoutsStore(
    (state) => state.setTrainingBlock,
  );
  const setWorkout = useWorkoutsStore((state) => state.setWorkout);
  const setExercises = useWorkoutsStore((state) => state.setExercises);
  const setTags = useWorkoutsStore((state) => state.setTags);
  const upsertExercise = useWorkoutsStore((state) => state.upsertExercise);
  const [selectedTagIds, setSelectedTagIds] = useState([]);
  const [tagError, setTagError] = useState("");
  const [savingTags, setSavingTags] = useState(false);
  const [exerciseName, setExerciseName] = useState("");
  const [exerciseError, setExerciseError] = useState("");
  const [creatingExercise, setCreatingExercise] = useState(false);
  const [editingSetId, setEditingSetId] = useState(null);
  const [savingSet, setSavingSet] = useState(false);
  const [setActionError, setSetActionError] = useState("");
  const [deletingSetId, setDeletingSetId] = useState(null);

  async function refreshWorkout() {
    const updated = await getWorkout(trainingBlockId, workoutId);
    setWorkout(updated);
    return updated;
  }

  useEffect(() => {
    let active = true;
    setLoading();
    Promise.all([
      getTrainingBlock(trainingBlockId),
      getWorkout(trainingBlockId, workoutId),
      listExercises(),
      listTags(),
    ])
      .then(([loadedBlock, loadedWorkout, loadedExercises, loadedTags]) => {
        if (!active) return;
        setTrainingBlock(loadedBlock);
        setWorkout(loadedWorkout);
        setExercises(loadedExercises);
        setTags(loadedTags);
        setSelectedTagIds(loadedWorkout.tags.map((tag) => tag.id));
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      });
    return () => {
      active = false;
    };
  }, [
    setError,
    setExercises,
    setLoading,
    setTags,
    setTrainingBlock,
    setWorkout,
    trainingBlockId,
    workoutId,
  ]);

  async function handleAddExercise(event) {
    event.preventDefault();
    setExerciseError("");
    setCreatingExercise(true);
    try {
      const exercise = await createExercise({ name: exerciseName.trim() });
      upsertExercise(exercise);
      setExerciseName("");
    } catch (requestError) {
      setExerciseError(getErrorMessage(requestError));
    } finally {
      setCreatingExercise(false);
    }
  }

  async function handleSubmitSet(payload) {
    setSavingSet(true);
    setSetActionError("");
    try {
      if (editingSetId === null) {
        await createWorkoutSet(trainingBlockId, workoutId, payload);
      } else {
        await updateWorkoutSet(
          trainingBlockId,
          workoutId,
          editingSetId,
          payload,
        );
      }
      await refreshWorkout();
      setEditingSetId(null);
    } catch (requestError) {
      throw requestError;
    } finally {
      setSavingSet(false);
    }
  }

  async function handleDeleteSet(setId) {
    setSetActionError("");
    setDeletingSetId(setId);
    try {
      await deleteWorkoutSet(trainingBlockId, workoutId, setId);
      await refreshWorkout();
    } catch (requestError) {
      setSetActionError(getErrorMessage(requestError));
    } finally {
      setDeletingSetId(null);
    }
  }

  async function handleSaveTags(event) {
    event.preventDefault();
    setTagError("");
    setSavingTags(true);
    try {
      const updated = await replaceWorkoutTags(
        trainingBlockId,
        workoutId,
        selectedTagIds,
      );
      setWorkout(updated);
      setSelectedTagIds(updated.tags.map((tag) => tag.id));
    } catch (requestError) {
      setTagError(getErrorMessage(requestError));
    } finally {
      setSavingTags(false);
    }
  }

  if (loading) {
    return (
      <main className="workouts-page">
        <p role="status">Loading workout details...</p>
      </main>
    );
  }

  return (
    <main className="workouts-page">
      <header className="workouts-header">
        <div>
          <Link to={`/app/training-blocks/${trainingBlockId}/workouts`}>
            {block?.name ?? "Workouts"}
          </Link>
          <h1>Workout details</h1>
          {workout && <p>{new Date(workout.performed_at).toLocaleString()}</p>}
        </div>
        {workout && (
          <Link
            className="workout-primary-link"
            to={`/app/training-blocks/${trainingBlockId}/workouts/${workout.id}/edit`}
          >
            Edit workout
          </Link>
        )}
      </header>

      {error ? (
        <section className="workout-panel">
          <p role="alert">{error}</p>
          <Link to={`/app/training-blocks/${trainingBlockId}/workouts`}>
            Return to workouts
          </Link>
        </section>
      ) : (
        <>
          <section className="workout-panel" aria-labelledby="workout-notes">
            <h2 id="workout-notes">Post-workout notes</h2>
            <p>{workout?.notes || "No notes for this workout."}</p>
          </section>

          <section className="workout-panel" aria-labelledby="sets-title">
            <h2 id="sets-title">Exercises and sets</h2>
            {setActionError && <p role="alert">{setActionError}</p>}
            {workout?.sets.length === 0 ? (
              <p>No sets logged yet. Add an exercise and record your first set.</p>
            ) : (
              <ul className="workout-list">
                {workout?.sets.map((set) => {
                  const exercise = exercises.find(
                    (item) => item.id === set.exercise_id,
                  );
                  return (
                    <li className="workout-card" key={set.id}>
                      {editingSetId === set.id ? (
                        <ExerciseSetForm
                          exercises={exercises}
                          initialSet={set}
                          onCancel={() => setEditingSetId(null)}
                          onSubmit={handleSubmitSet}
                          saving={savingSet}
                        />
                      ) : (
                        <>
                          <div>
                            <h3>{exercise?.name ?? `Exercise ${set.exercise_id}`}</h3>
                            <p>
                              Set {set.set_number}: {set.reps} reps at{" "}
                              {set.weight}
                            </p>
                          </div>
                          <div className="workout-actions">
                            <button
                              onClick={() => setEditingSetId(set.id)}
                              type="button"
                            >
                              Edit set
                            </button>
                            <button
                              className="danger-button"
                              disabled={deletingSetId === set.id}
                              onClick={() => handleDeleteSet(set.id)}
                              type="button"
                            >
                              {deletingSetId === set.id
                                ? "Removing..."
                                : "Remove set"}
                            </button>
                          </div>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <h3>Add an exercise to the catalog</h3>
            <form className="inline-exercise-form" onSubmit={handleAddExercise}>
              <label>
                New exercise name
                <input
                  maxLength="200"
                  onChange={(event) => setExerciseName(event.target.value)}
                  required
                  value={exerciseName}
                />
              </label>
              <button disabled={creatingExercise} type="submit">
                {creatingExercise ? "Adding..." : "Add exercise"}
              </button>
            </form>
            {exerciseError && <p role="alert">{exerciseError}</p>}
            {exercises.length === 0 ? (
              <p>No exercises yet. Add one to start logging sets.</p>
            ) : (
              <ExerciseSetForm
                exercises={exercises}
                onSubmit={handleSubmitSet}
                saving={savingSet}
              />
            )}
          </section>

          <section className="workout-panel" aria-labelledby="tags-title">
            <h2 id="tags-title">Session tags</h2>
            {tags.length === 0 ? (
              <p>No workout tags are available.</p>
            ) : (
              <form className="workout-tag-form" onSubmit={handleSaveTags}>
                <div className="workout-tag-list">
                  {tags.map((tag) => (
                    <label className="workout-tag" key={tag.id}>
                      <input
                        checked={selectedTagIds.includes(tag.id)}
                        onChange={(event) =>
                          setSelectedTagIds((current) =>
                            event.target.checked
                              ? [...current, tag.id]
                              : current.filter((id) => id !== tag.id),
                          )
                        }
                        type="checkbox"
                      />
                      {tag.name}
                    </label>
                  ))}
                </div>
                {tagError && <p role="alert">{tagError}</p>}
                <div className="workout-actions">
                  <button disabled={savingTags} type="submit">
                    {savingTags ? "Saving tags..." : "Save tags"}
                  </button>
                  <button
                    disabled={savingTags || selectedTagIds.length === 0}
                    onClick={() => setSelectedTagIds([])}
                    type="button"
                  >
                    Clear selection
                  </button>
                </div>
              </form>
            )}
          </section>
        </>
      )}
    </main>
  );
}
