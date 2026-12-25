// Isi lembar jembatan: versi bawaan dan versi yang diubah guru.
import { columnText } from "./steps.ts";
import type { Block, Item, Sheet } from "./types.ts";

const MAX = { goal: 300, heading: 120, text: 1500, answer: 500 };
export const MAX_BLOCKS = 20;

export function originalSheet(item: Item): Sheet {
  return {
    text_en: item.text_en,
    text_id: item.text_id,
    // calc hanya untuk cek otomatis, tidak perlu dikirim ke browser.
    blocks: (item.blocks ?? []).map(({ calc: _, ...block }) => block),
  };
}

type Fields = Record<string, unknown>;
const isFields = (v: unknown): v is Fields => typeof v === "object" && v !== null && !Array.isArray(v);

/** Teks dua bahasa. Kalau guru hanya mengisi satu bahasa, bahasa lain memakai teks yang sama. */
function pair(from: Fields, key: string, max: number): { en: string; id: string } | null {
  const read = (lang: string) => {
    const v = from[`${key}_${lang}`];
    return typeof v === "string" ? v.replace(/\r\n?/g, "\n").trim().slice(0, max) : "";
  };
  const [en, id] = [read("en"), read("id")];
  return en || id ? { en: en || id, id: id || en } : null;
}

const shows = (text: { en: string; id: string } | null, sum: string) => Boolean(text?.en.includes(sum) && text.id.includes(sum));

/**
 * Merapikan lembar yang dikirim guru. `from` menunjuk bagian di lembar yang sedang dipakai;
 * jenis dan gambarnya selalu diambil dari sana, jadi tidak bisa diganti dari browser.
 * Bagian tanpa isi dibuang. Hasilnya null jika tujuan atau semua bagiannya kosong.
 */
export function cleanSheet(input: unknown, current: Sheet): Sheet | null {
  if (!isFields(input) || !Array.isArray(input.blocks) || input.blocks.length > MAX_BLOCKS) return null;
  const goal = pair(input, "text", MAX.goal);
  const blocks = input.blocks.flatMap((b: unknown): Block[] => {
    if (!isFields(b)) return [];
    const text = pair(b, "text", MAX.text);
    if (!text) return [];
    const old = Number.isInteger(b.from) ? current.blocks[b.from as number] : undefined;
    const kind = old?.kind ?? "explain";
    const heading = kind === "try" ? null : pair(b, "heading", MAX.heading);
    const answer = kind === "try" ? pair(b, "answer", MAX.answer) : null;
    return [{
      kind,
      ...(heading && { heading_en: heading.en, heading_id: heading.id }),
      text_en: text.en,
      text_id: text.id,
      ...(answer && { answer_en: answer.en, answer_id: answer.id }),
      // Susunan ke bawah ikut dibuang kalau guru mengganti soalnya, supaya tidak menampilkan hitungan soal lama.
      ...(old?.figure && (old.figure.type !== "columns" || shows(heading, columnText(old.figure))) && { figure: old.figure }),
      ...(old?.answer_figure && shows(text, columnText(old.answer_figure)) && { answer_figure: old.answer_figure }),
    }];
  });
  return goal && blocks.length ? { text_en: goal.en, text_id: goal.id, blocks } : null;
}
