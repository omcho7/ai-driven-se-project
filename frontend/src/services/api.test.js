import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getCurrentUser,
  healthCheck,
  login,
  logout,
  register,
} from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("healthCheck", () => {
  it("returns the health response from the API", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: vi.fn().mockResolvedValue({ status: "ok" }),
      }),
    );

    await expect(healthCheck()).resolves.toEqual({ status: "ok" });
    expect(fetch).toHaveBeenCalledWith("http://localhost:8000/health", {
      method: "GET",
      credentials: "include",
    });
  });

  it("reports unsuccessful HTTP responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        headers: { get: () => "text/plain" },
      }),
    );

    await expect(healthCheck()).rejects.toThrow(
      "Request failed with status 503",
    );
  });

  it("sends cookie-enabled registration and authentication requests", async () => {
    const user = { id: 1, email: "auth-test@example.com" };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: vi.fn().mockResolvedValue(user),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: vi.fn().mockResolvedValue(user),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: vi.fn().mockResolvedValue(user),
      })
      .mockResolvedValueOnce({ ok: true, status: 204 });
    vi.stubGlobal("fetch", fetchMock);
    const credentials = {
      email: user.email,
      password: `test-${Date.now()}`,
    };

    await register(credentials);
    await login(credentials);
    await getCurrentUser();
    await expect(logout()).resolves.toBeNull();

    expect(fetchMock.mock.calls.map(([url, options]) => [url, options.method]))
      .toEqual([
        ["http://localhost:8000/auth/register", "POST"],
        ["http://localhost:8000/auth/login", "POST"],
        ["http://localhost:8000/auth/me", "GET"],
        ["http://localhost:8000/auth/logout", "POST"],
      ]);
    for (const [, options] of fetchMock.mock.calls) {
      expect(options.credentials).toBe("include");
    }
    expect(fetchMock.mock.calls[0][1].body).toBe(JSON.stringify(credentials));
  });
});
