import { create } from "zustand";

const emptyState = {
  trainingBlock: null,
  workouts: [],
  workout: null,
  exercises: [],
  tags: [],
  loading: false,
  error: null,
};

export const useWorkoutsStore = create((set) => ({
  ...emptyState,
  setLoading: () => set({ ...emptyState, loading: true }),
  setError: (error) => set({ loading: false, error }),
  setLoaded: () => set({ loading: false, error: null }),
  setTrainingBlock: (trainingBlock) => set({ trainingBlock }),
  setWorkouts: (workouts) => set({ workouts, loading: false, error: null }),
  setWorkout: (workout) => set({ workout, loading: false, error: null }),
  setExercises: (exercises) => set({ exercises }),
  setTags: (tags) => set({ tags }),
  upsertWorkout: (workout) =>
    set((state) => {
      const exists = state.workouts.some((item) => item.id === workout.id);
      return {
        workout,
        workouts: exists
          ? state.workouts.map((item) =>
              item.id === workout.id ? workout : item,
            )
          : [...state.workouts, workout],
      };
    }),
  removeWorkout: (id) =>
    set((state) => ({
      workout: state.workout?.id === id ? null : state.workout,
      workouts: state.workouts.filter((workout) => workout.id !== id),
    })),
  upsertExercise: (exercise) =>
    set((state) => ({
      exercises: state.exercises.some((item) => item.id === exercise.id)
        ? state.exercises
        : [...state.exercises, exercise].sort((left, right) =>
            left.name.localeCompare(right.name),
          ),
    })),
  clearWorkouts: () => set(emptyState),
}));
