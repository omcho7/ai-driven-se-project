// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => {
  class ApiError extends Error {
    constructor(status, message) {
      super(message);
      this.status = status;
    }
  }

  return {
    ApiError,
    getCurrentUser: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    register: vi.fn(),
    createTrainingBlock: vi.fn(),
    deleteTrainingBlock: vi.fn(),
    getTrainingBlock: vi.fn(),
    listTrainingBlocks: vi.fn(),
    updateTrainingBlock: vi.fn(),
    createExercise: vi.fn(),
    createWorkout: vi.fn(),
    createWorkoutSet: vi.fn(),
    deleteWorkout: vi.fn(),
    deleteWorkoutSet: vi.fn(),
    getWorkout: vi.fn(),
    listExercises: vi.fn(),
    listTags: vi.fn(),
    listWorkouts: vi.fn(),
    replaceWorkoutTags: vi.fn(),
    updateWorkout: vi.fn(),
    updateWorkoutSet: vi.fn(),
  };
});

vi.mock("../services/api", () => api);

import App from "../App";
import { useAuthStore } from "../store";
import { useWorkoutsStore } from "../workoutsStore";

afterEach(cleanup);

const trainingBlock = {
  id: 5,
  name: "Strength block",
  start_date: null,
  end_date: null,
};

const workout = {
  id: 9,
  training_block_id: 5,
  performed_at: "2026-12-28T18:00:00Z",
  notes: null,
  sets: [],
  tags: [],
};

const canonicalTags = [
  { id: 11, name: "Good Energy" },
  { id: 12, name: "Fatigued" },
  { id: 13, name: "PR Hit" },
  { id: 14, name: "Joint Tightness" },
  { id: 15, name: "Rushed" },
  { id: 16, name: "Sore" },
];

beforeEach(() => {
  vi.resetAllMocks();
  useAuthStore.setState({ status: "loading", user: null, error: null });
  useWorkoutsStore.setState({
    trainingBlock: null,
    workouts: [],
    workout: null,
    exercises: [],
    tags: [],
    loading: false,
    error: null,
  });
  api.getCurrentUser.mockResolvedValue({
    id: 1,
    email: "workout-test@example.com",
  });
  api.getTrainingBlock.mockResolvedValue(trainingBlock);
  api.listWorkouts.mockResolvedValue([]);
  api.getWorkout.mockResolvedValue(workout);
  api.listExercises.mockResolvedValue([]);
  api.listTags.mockResolvedValue(canonicalTags);
  api.createWorkout.mockResolvedValue(workout);
  api.updateWorkout.mockResolvedValue(workout);
  api.deleteWorkout.mockResolvedValue(null);
  api.createExercise.mockResolvedValue({ id: 21, name: "Deadlift" });
  api.createWorkoutSet.mockResolvedValue(null);
  api.updateWorkoutSet.mockResolvedValue(null);
  api.deleteWorkoutSet.mockResolvedValue(null);
  api.replaceWorkoutTags.mockResolvedValue(workout);
});

function renderAt(path) {
  window.history.replaceState({}, "", path);
  return render(<App />);
}

function renderWorkoutDetail() {
  return renderAt("/app/training-blocks/5/workouts/9");
}

describe("protected nested workout logging flows", () => {
  it("redirects an unauthenticated visitor from a nested workout page", async () => {
    api.getCurrentUser.mockRejectedValue(
      new api.ApiError(401, "Authentication required."),
    );

    renderAt("/app/training-blocks/5/workouts/9");

    expect(
      await screen.findByRole("heading", { name: "Sign in to IronLog" }),
    ).toBeTruthy();
  });

  it("lists, creates, details, edits, and deletes a workout in its block", async () => {
    const created = {
      ...workout,
      performed_at: "2026-12-28T20:00:00Z",
    };
    const updated = {
      ...created,
      performed_at: "2026-12-28T21:00:00Z",
      notes: "Strong session.",
    };
    api.createWorkout.mockResolvedValue(created);
    api.getWorkout.mockResolvedValue(created);
    renderAt("/app/training-blocks/5/workouts");

    expect(
      await screen.findByText(
        "No workouts yet. Log your first session to get started.",
      ),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: "Log a workout" }));
    await screen.findByRole("heading", { name: "Log a workout" });
    fireEvent.change(screen.getByLabelText("Performed at"), {
      target: { value: "2026-12-28T20:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create workout" }));

    expect(await screen.findByText("No notes for this workout.")).toBeTruthy();
    expect(api.createWorkout).toHaveBeenCalledWith(
      "5",
      expect.objectContaining({
        performed_at: new Date("2026-12-28T20:00").toISOString(),
        notes: null,
      }),
    );

    api.updateWorkout.mockResolvedValue(updated);
    api.getWorkout.mockResolvedValue(updated);
    fireEvent.click(screen.getByRole("link", { name: "Edit workout" }));
    await screen.findByRole("heading", { name: "Edit workout" });
    fireEvent.change(screen.getByLabelText("Performed at"), {
      target: { value: "2026-12-28T21:00" },
    });
    fireEvent.change(screen.getByLabelText("Post-workout notes"), {
      target: { value: updated.notes },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await screen.findByRole("heading", { name: "Workout details" });
    expect(await screen.findByText(updated.notes)).toBeTruthy();
    expect(api.updateWorkout).toHaveBeenCalledWith(
      "5",
      "9",
      expect.objectContaining({
        performed_at: new Date("2026-12-28T21:00").toISOString(),
        notes: updated.notes,
      }),
    );

    api.listWorkouts.mockResolvedValue([updated]);
    fireEvent.click(screen.getByRole("link", { name: "Strength block" }));
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    await screen.findByText(
      "No workouts yet. Log your first session to get started.",
    );
    expect(api.deleteWorkout).toHaveBeenCalledWith("5", 9);
  });

  it("selects and creates shared exercises and shows duplicate-name conflicts", async () => {
    api.listExercises.mockResolvedValue([{ id: 20, name: "Squat" }]);
    api.createExercise
      .mockResolvedValueOnce({ id: 21, name: "Deadlift" })
      .mockRejectedValueOnce(
        new api.ApiError(409, "An exercise with this name already exists."),
      );
    renderWorkoutDetail();

    await screen.findByRole("heading", { name: "Workout details" });
    fireEvent.change(screen.getByLabelText("New exercise name"), {
      target: { value: "Deadlift" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add exercise" }));
    await waitFor(() =>
      expect(screen.getByRole("option", { name: "Deadlift" })).toBeTruthy(),
    );

    fireEvent.change(screen.getByLabelText("New exercise name"), {
      target: { value: "Deadlift" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add exercise" }));
    expect(
      await screen.findByText("An exercise with this name already exists."),
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Exercise"), {
      target: { value: "20" },
    });
    fireEvent.change(screen.getByLabelText("Reps"), {
      target: { value: "5" },
    });
    fireEvent.change(screen.getByLabelText("Weight"), {
      target: { value: "50" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add set" }));
    expect(api.createWorkoutSet).toHaveBeenCalledWith(
      "5",
      "9",
      expect.objectContaining({
        exercise_id: 20,
        set_number: 1,
        reps: 5,
        weight: 50,
      }),
    );
  });

  it("adds, edits, and removes sets and displays server validation and conflict errors", async () => {
    const loggedSet = {
      id: 31,
      workout_id: 9,
      exercise_id: 20,
      set_number: 1,
      reps: 5,
      weight: 50,
    };
    const workoutWithSet = { ...workout, sets: [loggedSet] };
    const editedSet = { ...loggedSet, reps: 6 };
    api.listExercises.mockResolvedValue([{ id: 20, name: "Squat" }]);
    api.getWorkout
      .mockResolvedValueOnce(workout)
      .mockResolvedValueOnce(workoutWithSet)
      .mockResolvedValueOnce({ ...workout, sets: [editedSet] })
      .mockResolvedValueOnce(workout);
    api.createWorkoutSet
      .mockRejectedValueOnce(new api.ApiError(422, "Reps must be positive."))
      .mockRejectedValueOnce(
        new api.ApiError(409, "This set number already exists."),
      )
      .mockResolvedValueOnce(loggedSet);
    renderWorkoutDetail();

    await screen.findByRole("heading", { name: "Workout details" });
    fireEvent.change(screen.getByLabelText("Exercise"), {
      target: { value: "20" },
    });
    fireEvent.change(screen.getByLabelText("Reps"), {
      target: { value: "5" },
    });
    fireEvent.change(screen.getByLabelText("Weight"), {
      target: { value: "50" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add set" }));
    expect(await screen.findByText("Reps must be positive.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Add set" }));
    expect(
      await screen.findByText("This set number already exists."),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Add set" }));
    expect(await screen.findByText("Set 1: 5 reps at 50")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Edit set" }));
    const repsInputs = screen.getAllByLabelText("Reps");
    fireEvent.change(repsInputs[0], { target: { value: "6" } });
    fireEvent.click(screen.getByRole("button", { name: "Save set" }));
    expect(await screen.findByText("Set 1: 6 reps at 50")).toBeTruthy();
    expect(api.updateWorkoutSet).toHaveBeenCalledWith(
      "5",
      "9",
      31,
      expect.objectContaining({ reps: 6 }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Remove set" }));
    expect(
      await screen.findByText(
        "No sets logged yet. Add an exercise and record your first set.",
      ),
    ).toBeTruthy();
    expect(api.deleteWorkoutSet).toHaveBeenCalledWith("5", "9", 31);
  });

  it("assigns canonical workout tags and clears the selection", async () => {
    const workoutWithTag = { ...workout, tags: [canonicalTags[2]] };
    api.replaceWorkoutTags
      .mockResolvedValueOnce(workoutWithTag)
      .mockResolvedValueOnce(workout);
    renderWorkoutDetail();

    await screen.findByRole("heading", { name: "Workout details" });
    for (const tag of canonicalTags) {
      expect(screen.getByLabelText(tag.name)).toBeTruthy();
    }
    fireEvent.click(screen.getByLabelText("PR Hit"));
    fireEvent.click(screen.getByRole("button", { name: "Save tags" }));
    await waitFor(() =>
      expect(api.replaceWorkoutTags).toHaveBeenNthCalledWith(
        1,
        "5",
        "9",
        [13],
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Clear selection" }));
    fireEvent.click(screen.getByRole("button", { name: "Save tags" }));
    await waitFor(() =>
      expect(api.replaceWorkoutTags).toHaveBeenNthCalledWith(2, "5", "9", []),
    );
  });
});
