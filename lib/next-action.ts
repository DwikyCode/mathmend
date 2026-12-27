// Tiga langkah kelas: 1. Bagikan kuis, 2. Lihat hasil, 3. Bagikan latihan.
import { enoughFinished } from "./support.ts";

export type StepNo = 1 | 2 | 3;
/** Kemajuan satu kuis. `shared`: latihannya sudah dibagikan. */
export type Progress = { finished: number; isOpen: boolean; shared: boolean };

/** Langkah 1 selesai setelah setengah kelas mengerjakan kuis, atau setelah guru menutup kuis yang sudah ada hasilnya. */
const quizDone = (students: number, { finished, isOpen }: Progress) => enoughFinished(finished, students) || (finished > 0 && !isOpen);

/** Yang perlu dikerjakan guru sekarang: tambah siswa, buat kuis, atau nomor langkahnya. Setelah latihan dibagikan, guru kembali melihat hasil. */
export function nextAction(students: number, quiz: Progress | null): "students" | "quiz" | StepNo {
  if (students === 0) return "students";
  if (!quiz) return "quiz";
  return quizDone(students, quiz) || (quiz.finished > 0 && quiz.shared) ? 2 : 1;
}

/** Langkah yang diberi centang. Melihat hasil dianggap selesai begitu guru berada di langkah 3. */
export function stepsDone(students: number, quiz: Progress, at: StepNo | null): StepNo[] {
  const done: StepNo[] = [];
  if (quizDone(students, quiz)) done.push(1);
  if (quiz.shared || (at === 3 && done.length > 0)) done.push(2);
  if (quiz.shared) done.push(3);
  return done;
}

/** Langkah yang diberi tanda "Berikutnya": yang pertama belum selesai setelah langkah ini. Latihan baru menyusul setelah ada siswa yang selesai kuis. */
export function stepNext(students: number, quiz: Progress | null, at: StepNo | null): StepNo | undefined {
  const done = quiz ? stepsDone(students, quiz, at) : [];
  return ([1, 2, 3] as const).find((n) => n > (at ?? 0) && !done.includes(n) && (n < 3 || Boolean(quiz?.finished)));
}

/** Alamat setiap langkah di dalam satu kuis. */
export const stepPath = (classId: string, quizId: string, step: StepNo) => `/classes/${classId}/quizzes/${quizId}${{ 1: "/share", 2: "", 3: "/bridges" }[step]}`;
