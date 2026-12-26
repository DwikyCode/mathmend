import { afterEach, describe, expect, it, vi } from "vitest";
import { forwarded, needsRefresh, visitorIp } from "@/lib/session";

const token = (exp: number) => `x.${Buffer.from(JSON.stringify({ exp })).toString("base64url")}.y`;
afterEach(() => vi.unstubAllEnvs());

describe("sesi", () => {
  it("diperpanjang 10 menit sebelum habis", () => {
    const now = 1_800_000_000_000;
    expect(needsRefresh(token(now / 1000 + 601), now)).toBe(false);
    expect(needsRefresh(token(now / 1000 + 599), now)).toBe(true);
    expect(needsRefresh(undefined, now)).toBe(true);
    expect(needsRefresh("rusak", now)).toBe(true);
  });
});

describe("alamat pengunjung", () => {
  const headers = new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1", "x-vercel-forwarded-for": "198.51.100.9" });
  it("di Vercel memakai header dari Vercel", () => {
    vi.stubEnv("VERCEL", "1");
    expect(visitorIp(headers)).toBe("198.51.100.9");
  });
  it("di luar Vercel, header dari pengunjung tidak dipercaya", () => {
    vi.stubEnv("VERCEL", "");
    vi.stubEnv("NODE_ENV", "production");
    expect(visitorIp(headers)).toBe("");
  });
  it("alamat yang tidak sah tidak diteruskan", () => {
    vi.stubEnv("VERCEL", "1");
    expect(visitorIp(new Headers({ "x-forwarded-for": "bukan-alamat" }))).toBe("");
    expect(forwarded("")).toEqual({});
  });
});
