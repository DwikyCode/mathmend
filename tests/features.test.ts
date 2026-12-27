import { afterEach, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { photoAnswers } = await import("@/lib/features");
afterEach(() => vi.unstubAllEnvs());

it("Foto jawaban hanya tampil kalau pengaturannya diisi \"on\"", () => {
  for (const [value, shown] of [["", false], ["off", false], ["1", false], ["on", true]] as const) {
    vi.stubEnv("PHOTO_ANSWERS", value);
    expect(photoAnswers(), value).toBe(shown);
  }
});
