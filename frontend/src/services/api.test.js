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
    expect(fetch).toHaveBeenCalledWith("http://localhost:8000/health");
  });

  it("reports unsuccessful HTTP responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 503 }),
    );

    await expect(healthCheck()).rejects.toThrow(
      "Health check failed with status 503",
    );
  });
});
