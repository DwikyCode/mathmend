import { beforeEach, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined), set: (k: string, v: string) => void jar.set(k, v) }) }));
const { rememberNotMine, saidNotMine } = await import("@/lib/device");

beforeEach(() => jar.clear());

it("\"Bukan milik saya\" hanya berlaku untuk akun yang menekannya", async () => {
  await rememberNotMine("tuti");
  expect(await saidNotMine("tuti")).toBe(true);
  expect(await saidNotMine("ani")).toBe(false);
  await rememberNotMine("ani");
  expect([await saidNotMine("tuti"), await saidNotMine("ani")]).toEqual([true, true]);
});
it("id akunnya tidak ditulis ke cookie, dan isi yang rusak diabaikan", async () => {
  await rememberNotMine("tuti");
  expect([...jar.values()].join()).not.toContain("tuti");
  jar.set("mm_not_mine", "rusak.<x>");
  expect(await saidNotMine("tuti")).toBe(false);
});
