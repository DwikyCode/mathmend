import type { Answers, Item } from "./types.ts";

export type Score = { correctBySkill: Record<string, number>; total: number; blank: number };

/** Menghitung jawaban benar per dasar. Soal kosong dihitung salah dan jumlahnya dicatat. */
export function scoreAnswers(questions: Pick<Item, "id" | "skill" | "answer">[], answers: Answers): Score {
  const correctBySkill: Record<string, number> = {};
  let total = 0;
  let blank = 0;
  for (const q of questions) {
    correctBySkill[q.skill] ??= 0;
    const given = answers[q.id];
    if (!given) blank++;
    else if (given === q.answer) {
      correctBySkill[q.skill]++;
      total++;
    }
  }
  return { correctBySkill, total, blank };
}
