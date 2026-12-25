// Penjelasan di latihan soal, dipilih menurut jawaban siswa itu sendiri di kuis.
import { getBlueprint, getBridge, getMistake, getVersions } from "@/lib/content";
import { wrongPicks } from "@/lib/patterns";
import type { Answers, StudentNote } from "@/lib/types";

/**
 * Satu penjelasan untuk latihan materi `skill`: kesalahan yang paling sering dipilih siswa ini; kalau sama banyak, nomor yang lebih awal.
 * null kalau semua jawabannya di materi ini benar atau kosong. Kuncinya tidak ikut dikirim.
 */
export function studentNote(quiz: { question_ids: string[]; chapter_id: string | null }, answers: Answers, skill: string): StudentNote | null {
  const picks = wrongPicks(getVersions(quiz.question_ids), answers).filter((p) => p.question.skill === skill);
  const times = (mistake: string) => picks.filter((p) => p.mistake === mistake).length;
  const [first] = [...picks].sort((a, b) => times(b.mistake) - times(a.mistake));
  if (!first) return null;
  const { number, question, option, mistake } = first;
  const m = getMistake(mistake)!;
  const why = m.student_at?.[number] ?? m;
  const see = getBlueprint(number)!.mistakes.find((x) => x.mistake === mistake)!.see;
  const block = see ? getBridge(skill, quiz.chapter_id)?.blocks?.find((b) => b.heading_id === see) : undefined;
  return {
    text_en: question.text_en, text_id: question.text_id, figure: question.figure,
    answer_en: option.text_en, answer_id: option.text_id,
    // Fungsi, supaya tanda $ di jawaban tidak dibaca sebagai perintah replace.
    why_en: why.student_en.replace("{answer}", () => option.text_en), why_id: why.student_id.replace("{answer}", () => option.text_id),
    see_en: block?.heading_en, see_id: block?.heading_id,
  };
}
