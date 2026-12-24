// Satu link siswa punya tiga tahap: kuis, menunggu, lalu lembar latihan.
import type { ResultRow } from "./results.ts";

type Kept = { studentId: string | null; done: boolean } | null;

/** Siswa di HP ini yang kuisnya sudah selesai; null berarti tahapnya masih kuis. */
export function readerOf(quiz: Kept, bridge: Kept): string | null {
  if (quiz?.studentId) return quiz.done ? quiz.studentId : null;
  // Lembar latihan yang dibuka tanpa kuis di HP ini, misalnya lewat link lama.
  return bridge?.studentId ?? null;
}

export type Opening = { open: string } | { stop: "quiz" | "none" | "taken" | "finished" };

/**
 * Lembar latihan mana yang dibuka untuk siswa yang belum punya lembar yang sedang dikerjakan.
 * Selama kuisnya masih dibuka, siswa yang belum selesai kuis mengerjakan kuis dulu.
 * `sameDevice`: lembar terakhirnya dikerjakan di HP ini.
 */
export function openingFor(me: Pick<ResultRow, "status" | "step" | "sheets">, quizOpen: boolean, sameDevice: boolean): Opening {
  if (me.status !== "finished" && quizOpen) return { stop: "quiz" };
  if (me.step.sheet) return { open: me.step.sheet };
  if (me.sheets.length === 0) return { stop: "none" };
  return { stop: sameDevice ? "finished" : "taken" };
}
