/** Kode masalah akun; kalimatnya ada di messages/site.*.json bagian "account". */
export type AccountProblem = "name" | "email" | "password" | "short" | "wrong" | "taken" | "wrongNow" | "same" | "expired" | "pick" | "wait" | "off" | "offline";
/**
 * `wait` adalah lama menunggu dalam detik sebelum boleh mencoba lagi. `contact` adalah email pengelola,
 * hanya dikirim bersama `off` dan hanya kalau ADMIN_CONTACT_EMAIL sudah diisi.
 */
export type AccountResult = { problem?: AccountProblem; wait?: number; contact?: string };

export const MIN_PASSWORD = 8;
/** Batas Supabase Auth: huruf sesudahnya tidak ikut diperiksa. */
export const MAX_PASSWORD = 72;

/** Hanya menangkap salah ketik yang jelas, misalnya tanpa @ atau tanpa titik. */
export const looksLikeEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(email);

/** Sisa waktu untuk tulisan di tombol, misalnya 0:58. */
export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** Tanggal pendek waktu Indonesia, sama di server dan di browser. */
export const day = (iso: string, lang: "en" | "id") =>
  new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(iso));
