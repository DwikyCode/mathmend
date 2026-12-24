import { getChapter, getSkill } from "@/lib/content";
import type { Skill } from "@/lib/types";

/** Judul bab dan nama dasar sebuah kuis, siap ditampilkan dalam dua bahasa. */
export function quizLabels(q: { chapter_id: string | null; custom_chapter: string | null; skill_ids: string[] }) {
  const c = getChapter(q.chapter_id);
  const custom = q.custom_chapter ?? "";
  return {
    title_en: c ? `Chapter ${c.number}: ${c.title_en}` : custom,
    title_id: c ? `Bab ${c.number}: ${c.title_id}` : custom,
    skills: q.skill_ids.map(getSkill).filter((s): s is Skill => s !== undefined),
  };
}
