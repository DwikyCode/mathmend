// Satu link siswa punya tiga tahap: kuis, menunggu, lalu lembar latihan.
import type { ResultRow } from "./results.ts";

type Kept = { studentId: string | null; done: boolean } | null;

/** Siswa di HP ini yang kuisnya sudah selesai; null berarti tahapnya masih kuis. */
export function readerOf(quiz: Kept, bridge: Kept): string | null {
  if (quiz?.studentId) return quiz.done ? quiz.studentId : null;
  // Lembar latihan yang dibuka tanpa kuis di HP ini, misalnya lewat link lama.
  return bridge?.studentId ?? null;
}

/** Lembar latihan mulai dari layar pertama kalau materinya berganti, atau kalau guru menghapus pengerjaan lamanya. */
export const startsOver = (reply: { skill?: string; created?: boolean }, skill: string | null) => Boolean(reply.skill && (reply.created || reply.skill !== skill));

/**
 * Layar yang tampil saat latihan yang belum selesai dibuka lagi. Siswa yang berhenti di soal terakhir tanpa menjawab apa pun
 * mulai dari penjelasannya lagi, supaya ia tidak hanya melihat soal. `parts`: jumlah layar sebelum soal terakhir.
 */
export const reopenAt = (saved: { index: number; answers: Record<string, string> }, parts: number) =>
  saved.index >= parts && Object.keys(saved.answers).length === 0 ? 0 : saved.index;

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
