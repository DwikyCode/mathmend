import { isIP } from "node:net";

// Dipakai proxy.ts dan server. Token hanya ada di cookie httpOnly, jadi kode di browser tidak bisa membacanya.
export const ACCESS = "mm_access";
export const REFRESH = "mm_refresh";

export type Tokens = { access_token: string; refresh_token: string };

export const cookieOptions = {
  httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30,
} as const;

/** Isi token tanpa memeriksa tanda tangannya. Hanya untuk waktu habis dan tampilan; izin selalu diperiksa database. */
export function readToken(token: string): Record<string, unknown> {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
  } catch {
    return {};
  }
}

/** Diperbarui 10 menit sebelum habis, supaya gangguan sebentar tidak mengeluarkan guru. */
export const needsRefresh = (token: string | undefined, now = Date.now()) =>
  !token || Number(readToken(token).exp ?? 0) * 1000 - now < 10 * 60_000;

/**
 * Alamat jaringan pengunjung. Di Vercel header ini ditulis Vercel sendiri. Di luar Vercel, header dari
 * pengunjung bisa dipalsukan, jadi hanya dipercaya saat npm run dev untuk menguji dua jaringan.
 */
export function visitorIp(headers: Headers): string {
  const trusted = process.env.VERCEL ? (headers.get("x-vercel-forwarded-for") ?? headers.get("x-forwarded-for"))
    : process.env.NODE_ENV === "development" ? headers.get("x-forwarded-for") : null;
  const ip = trusted?.split(",")[0].trim() ?? "";
  return isIP(ip) ? ip : "";
}

/** Supabase menghitung batasnya per pengunjung, bukan per server MathMend. */
export const forwarded = (ip: string): Record<string, string> => (ip ? { "sb-forwarded-for": ip } : {});
