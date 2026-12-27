import { create } from "zustand";

export const useAuthStore = create((set) => ({
  status: "loading",
  user: null,
  error: null,
  setAuthenticated: (user) => set({ status: "authenticated", user, error: null }),
  setUnauthenticated: () =>
    set({ status: "unauthenticated", user: null, error: null }),
  setAuthError: (error) => set({ status: "error", user: null, error }),
}));
