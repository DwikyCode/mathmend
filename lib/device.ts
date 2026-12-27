import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { cookies } from "next/headers";

// Sebelum ada akun guru, browser guru memegang kunci acak dan
// database hanya menyimpan sidiknya (hash).
const COOKIE = "mm_teacher";
const YEAR = 60 * 60 * 24 * 365;

export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");

export async function teacherHash(): Promise<string | null> {
  const key = (await cookies()).get(COOKIE)?.value;
  return key ? hashKey(key) : null;
}

/** Hanya boleh dipanggil dari server action. */
export async function ensureTeacherHash(): Promise<string> {
  const jar = await cookies();
  const key = jar.get(COOKIE)?.value ?? randomBytes(32).toString("base64url");
  jar.set(COOKIE, key, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: YEAR });
  return hashKey(key);
}

// Akun yang menekan "Bukan milik saya" di browser ini. Yang disimpan hanya sidik pendek akunnya.
const NOT_MINE = "mm_not_mine";
const mark = (userId: string) => hashKey(userId).slice(0, 16);
const marks = async () => ((await cookies()).get(NOT_MINE)?.value ?? "").split(".").filter((m) => /^[0-9a-f]{16}$/.test(m));

export const saidNotMine = async (userId: string) => (await marks()).includes(mark(userId));

/** Hanya boleh dipanggil dari server action. */
export async function rememberNotMine(userId: string) {
  const all = [...new Set([mark(userId), ...(await marks())])].slice(0, 30);
  (await cookies()).set(NOT_MINE, all.join("."), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: YEAR });
}

/** Kode link tanpa huruf yang mudah tertukar (0/o, 1/l/i). */
export function newQuizCode(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 10 }, () => alphabet[randomInt(alphabet.length)]).join("");
}
