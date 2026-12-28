// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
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

vi.mock("./services/api", () => api);

import App from "./App";
import { useAuthStore } from "./store";

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({ status: "loading", user: null, error: null });
  window.history.replaceState({}, "", "/");
});

describe("authentication pages", () => {
  it("shows the registration form", async () => {
    window.history.replaceState({}, "", "/register");
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Create your IronLog account" }),
    ).toBeTruthy();
  });

  it("redirects unauthenticated visitors from the protected page", async () => {
    api.getCurrentUser.mockRejectedValue(
      new api.ApiError(401, "Authentication required."),
    );
    window.history.replaceState({}, "", "/app/training-blocks");
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Sign in to IronLog" }),
    ).toBeTruthy();
  });

  it("opens the protected page after login and returns to login on logout", async () => {
    const user = { id: 1, email: "auth-test@example.com" };
    api.login.mockResolvedValue(user);
    api.getCurrentUser.mockResolvedValue(user);
    window.history.replaceState({}, "", "/login");
    render(<App />);

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: user.email },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: `test-${Date.now()}` },
    });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText(`Signed in as ${user.email}`)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));

    expect(
      await screen.findByRole("heading", { name: "Sign in to IronLog" }),
    ).toBeTruthy();
  });
});
