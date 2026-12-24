import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { cookies } from "next/headers";

// Sebelum ada akun guru (Chat 3), browser guru memegang kunci acak dan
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

/** Kode link tanpa huruf yang mudah tertukar (0/o, 1/l/i). */
export function newQuizCode(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 10 }, () => alphabet[randomInt(alphabet.length)]).join("");
}
