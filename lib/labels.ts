import { getChapter, getSkill } from "@/lib/content";
import type { Skill } from "@/lib/types";

/** Judul bab, sebutan pendeknya untuk di tengah kalimat, dan nama dasar sebuah kuis dalam dua bahasa. */
export function quizLabels(q: { chapter_id: string | null; custom_chapter: string | null; skill_ids: string[] }) {
  const c = getChapter(q.chapter_id);
  const custom = q.custom_chapter ?? "";
  // Spasi tetap, supaya nomor babnya tidak pindah ke baris berikutnya sendirian.
  return {
    title_en: c ? `Chapter\u00a0${c.number}: ${c.title_en}` : custom,
    title_id: c ? `Bab\u00a0${c.number}: ${c.title_id}` : custom,
    short_en: c ? `Chapter\u00a0${c.number}` : custom,
    short_id: c ? `Bab\u00a0${c.number}` : custom,
    skills: q.skill_ids.map(getSkill).filter((s): s is Skill => s !== undefined),
  };
}

/** Kuis seperti yang ditampilkan di daftar kelas dan di pilihan bab. */
export function quizCard(q: { id: string; is_open: boolean; bridge_open: boolean; finished: number } & Parameters<typeof quizLabels>[0]) {
  const { skills: _, ...titles } = quizLabels(q);
  return { id: q.id, isOpen: q.is_open, shared: q.bridge_open, finished: q.finished, ...titles };
}
export type QuizCard = ReturnType<typeof quizCard>;
