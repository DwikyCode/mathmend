// Menandai hasil audit langsung di teks file isi, supaya susunan filenya tetap mudah dibaca.
import { createHash } from "node:crypto";
import type { Item } from "./types.ts";

export type Mark = "human_reviewed" | "needs_fix" | "auto_passed";

/** Sidik isi satu butir. Kalau isinya diubah setelah diperiksa, sidiknya berbeda dan tandanya tidak berlaku lagi. */
export function fingerprint(item: Item): string {
  const { status: _s, source: _o, review_note: _n, review_hash: _h, ...content } = item;
  return createHash("sha256").update(JSON.stringify(content)).digest("hex").slice(0, 12);
}

export const stillReviewed = (item: Item) => item.status === "human_reviewed" && item.review_hash === fingerprint(item);
/** Ditandai manusia, bukan oleh cek otomatis. */
export const flaggedByPerson = (item: Item) => item.status === "needs_fix" && Boolean(item.review_note);

const STATUS = /"status": "\w+"(?:, "review_(?:note|hash)": "(?:[^"\\]|\\.)*")*/;

/** Mengganti status satu butir. Catatan wajib untuk needs_fix, sidik wajib untuk human_reviewed. */
export function markItem(text: string, id: string, mark: Mark, extra: { note?: string; hash?: string } = {}): string {
  const at = text.indexOf(`"id": ${JSON.stringify(id)}`);
  if (at < 0 || !STATUS.test(text.slice(at))) throw new Error(`item ${id} not found`);
  const parts = [`"status": "${mark}"`];
  if (mark === "needs_fix" && extra.note) parts.push(`"review_note": ${JSON.stringify(extra.note)}`);
  if (mark === "human_reviewed" && extra.hash) parts.push(`"review_hash": "${extra.hash}"`);
  return text.slice(0, at) + text.slice(at).replace(STATUS, () => parts.join(", "));
}

/** Menyetujui daftar dasar satu bab di map.json, atau mengembalikannya ke draf. */
export function markMap(text: string, chapterId: string, status: "approved" | "draft"): string {
  const at = text.indexOf(`"id": ${JSON.stringify(chapterId)}`);
  const found = /"map_status": "\w+"/;
  if (at < 0 || !found.test(text.slice(at))) throw new Error(`chapter ${chapterId} not found`);
  return text.slice(0, at) + text.slice(at).replace(found, `"map_status": "${status}"`);
}
