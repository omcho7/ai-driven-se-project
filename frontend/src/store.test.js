import { beforeEach, describe, expect, it } from "vitest";
import { useAuthStore } from "./store";

describe("authentication state", () => {
  beforeEach(() => {
    useAuthStore.setState({ status: "loading", user: null, error: null });
  });

  it("stores and clears the authenticated user", () => {
    const user = { id: 1, email: "auth-test@example.com" };

    useAuthStore.getState().setAuthenticated(user);
    expect(useAuthStore.getState()).toMatchObject({
      status: "authenticated",
      user,
      error: null,
    });

    useAuthStore.getState().setUnauthenticated();
    expect(useAuthStore.getState()).toMatchObject({
      status: "unauthenticated",
      user: null,
      error: null,
    });
  });
});
