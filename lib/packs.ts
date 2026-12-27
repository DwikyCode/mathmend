import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Pack } from "@/lib/ai/make";
import { addPack, hasPack } from "@/lib/content";
import { must } from "@/lib/supabase";

/** Baris isi soal AI di tabel lembar milik kuisnya, jadi ikut terhapus bersama kuis itu. Bukan id materi. */
export const PACK_ROW = "ai-content";
/** Pengganti awalan id selama isinya belum disimpan. */
export const DRAFT = "$";

/** JSON dengan urutan kunci tetap, karena database menyimpan urutannya sendiri. */
const canon = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(canon).join(",")}]`
    : v && typeof v === "object" ? `{${Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => `${JSON.stringify(k)}:${canon(x)}`).join(",")}}`
      : JSON.stringify(v);

/**
 * Awalan semua id di paket ini, dihitung dari isinya. Isi yang diubah punya awalan lain,
 * jadi isi kuis satu guru tidak pernah bisa menggantikan isi kuis guru lain.
 */
export const packPrefix = (packs: Pack[]) => `ai${createHash("sha256").update(canon(packs)).digest("hex").slice(0, 24)}`;

const named = (packs: Pack[], prefix: string) => JSON.parse(JSON.stringify(packs).replaceAll(`"${DRAFT}-`, `"${prefix}-`)) as Pack[];

/** Membuat isi soal AI sebuah kuis bisa dibaca seperti isi lainnya. Harus dipanggil sebelum memakai lib/content.ts untuk kuis itu. */
export async function loadPack(quiz: { id: string; skill_ids: string[] }, via: SupabaseClient): Promise<void> {
  const prefix = quiz.skill_ids[0]?.match(/^(ai[0-9a-f]{24})-/)?.[1];
  if (!prefix || hasPack(prefix)) return;
  const row = must(await via.from("bridge_edits").select("content").eq("quiz_id", quiz.id).eq("skill_id", PACK_ROW).maybeSingle()) as { content: { packs?: Pack[] } } | null;
  const packs = row?.content.packs;
  if (Array.isArray(packs) && packPrefix(packs) === prefix) addPack(prefix, named(packs, prefix));
}

const secret = () => {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Supabase settings are missing");
  return key;
};
const stamp = (body: string) => createHmac("sha256", secret()).update(`mathmend-ai:${body}`).digest();

/** Hasil AI dititipkan di browser guru sampai disetujui. Tandanya memastikan isinya tidak diubah di sana. */
export function seal(value: object): string {
  const body = Buffer.from(JSON.stringify({ ...value, at: Date.now() })).toString("base64url");
  return `${body}.${stamp(body).toString("base64url")}`;
}

/** null kalau isinya diubah, atau sudah lebih dari 3 jam. */
export function unseal<T>(token: unknown): T | null {
  if (typeof token !== "string") return null;
  const [body, mark] = token.split(".");
  const given = Buffer.from(mark ?? "", "base64url");
  const own = stamp(body);
  if (given.length !== own.length || !timingSafeEqual(given, own)) return null;
  const value = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T & { at: number };
  return Date.now() - value.at < 3 * 60 * 60 * 1000 ? value : null;
}
