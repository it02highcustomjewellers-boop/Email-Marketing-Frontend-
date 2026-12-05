import { beforeEach, expect, test, vi } from "vitest";
import { request } from "./client";

beforeEach(() => {
  vi.restoreAllMocks();
});

test("emits the backend error message for global feedback", async () => {
  const handler = vi.fn();
  window.addEventListener("high-custom:api-error", handler);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: false,
    json: async () => ({ message: "Lead already exists." }),
  }));

  await expect(request("/leads", { method: "POST" })).rejects.toThrow("Lead already exists.");
  expect(handler).toHaveBeenCalledWith(expect.objectContaining({
    detail: { message: "Lead already exists." },
  }));
  window.removeEventListener("high-custom:api-error", handler);
});
