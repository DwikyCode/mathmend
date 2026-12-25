import type { Answers, Item } from "./types.ts";

export type Score = { correctBySkill: Record<string, number>; total: number; blank: number };

/** Hanya menyimpan pilihan yang benar-benar ada di soal; sisanya dianggap kosong. */
export function keepAnswers(questions: Pick<Item, "id" | "options">[], given: unknown): Answers {
  const sent = typeof given === "object" && given !== null ? (given as Record<string, unknown>) : {};
  const answers: Answers = {};
  for (const q of questions) {
    const picked = sent[q.id];
    if (q.options?.some((o) => o.id === picked)) answers[q.id] = picked as string;
  }
  return answers;
}

/** Yang disimpan: semua soal yang didapat siswa, supaya versi setiap nomornya tercatat. Soal kosong berisi "". */
export const recordAnswers = (questions: Pick<Item, "id">[], answers: Answers): Answers => Object.fromEntries(questions.map((q) => [q.id, answers[q.id] ?? ""]));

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
