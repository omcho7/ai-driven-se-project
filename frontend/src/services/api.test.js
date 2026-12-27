import { afterEach, describe, expect, it, vi } from "vitest";
import { healthCheck } from "./api";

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
});
