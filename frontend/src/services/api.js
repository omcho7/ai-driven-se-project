const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = "GET", body } = {}) {
  const options = { method, credentials: "include" };
  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_URL}${path}`, options);
  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    if (response.headers.get("content-type")?.includes("application/json")) {
      const error = await response.json();
      if (typeof error.detail === "string") {
        message = error.detail;
      } else if (Array.isArray(error.detail)) {
        message = error.detail
          .map((item) => item.msg)
          .filter(Boolean)
          .join(" ");
      }
    }
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return null;
  }
  return response.json();
}

export function healthCheck() {
  return request("/health");
}

export function register(credentials) {
  return request("/auth/register", { method: "POST", body: credentials });
}

export function login(credentials) {
  return request("/auth/login", { method: "POST", body: credentials });
}

export function logout() {
  return request("/auth/logout", { method: "POST" });
}

export function getCurrentUser() {
  return request("/auth/me");
}

export function listTrainingBlocks() {
  return request("/training-blocks");
}

export function getTrainingBlock(id) {
  return request(`/training-blocks/${id}`);
}

export function createTrainingBlock(trainingBlock) {
  return request("/training-blocks", {
    method: "POST",
    body: trainingBlock,
  });
}

export function updateTrainingBlock(id, trainingBlock) {
  return request(`/training-blocks/${id}`, {
    method: "PUT",
    body: trainingBlock,
  });
}

export function deleteTrainingBlock(id) {
  return request(`/training-blocks/${id}`, { method: "DELETE" });
}

export function listWorkouts(trainingBlockId) {
  return request(`/training-blocks/${trainingBlockId}/workouts`);
}

export function getWorkout(trainingBlockId, workoutId) {
  return request(
    `/training-blocks/${trainingBlockId}/workouts/${workoutId}`,
  );
}

export function createWorkout(trainingBlockId, workout) {
  return request(`/training-blocks/${trainingBlockId}/workouts`, {
    method: "POST",
    body: workout,
  });
}

export function updateWorkout(trainingBlockId, workoutId, workout) {
  return request(
    `/training-blocks/${trainingBlockId}/workouts/${workoutId}`,
    { method: "PUT", body: workout },
  );
}

export function deleteWorkout(trainingBlockId, workoutId) {
  return request(
    `/training-blocks/${trainingBlockId}/workouts/${workoutId}`,
    { method: "DELETE" },
  );
}

export function listExercises() {
  return request("/exercises");
}

export function createExercise(exercise) {
  return request("/exercises", { method: "POST", body: exercise });
}

export function createWorkoutSet(trainingBlockId, workoutId, workoutSet) {
  return request(
    `/training-blocks/${trainingBlockId}/workouts/${workoutId}/sets`,
    { method: "POST", body: workoutSet },
  );
}

export function updateWorkoutSet(trainingBlockId, workoutId, setId, workoutSet) {
  return request(
    `/training-blocks/${trainingBlockId}/workouts/${workoutId}/sets/${setId}`,
    { method: "PUT", body: workoutSet },
  );
}

export function deleteWorkoutSet(trainingBlockId, workoutId, setId) {
  return request(
    `/training-blocks/${trainingBlockId}/workouts/${workoutId}/sets/${setId}`,
    { method: "DELETE" },
  );
}

export function listTags() {
  return request("/tags");
}

export function replaceWorkoutTags(trainingBlockId, workoutId, tagIds) {
  return request(
    `/training-blocks/${trainingBlockId}/workouts/${workoutId}/tags`,
    { method: "PUT", body: { tag_ids: tagIds } },
  );
}
