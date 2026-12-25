// Cara berpikir di balik jawaban salah: kapan sebuah pola boleh tampil. Hanya menghitung jawaban; tidak mengubah tingkat bantuan atau titik mulai.
import type { Answers, Item, Option } from "./types.ts";

/** Sebuah pola tampil kalau minimal 5 siswa memilih kesalahan yang sama di satu nomor... */
export const MIN_STUDENTS = 5;
/** ...dan mereka minimal 60% dari semua jawaban salah di nomor itu. */
export const MIN_SHARE = 60;

/** Satu jawaban salah: nomor kuisnya (id versi A), soal yang didapat siswa, dan pilihannya. */
export type WrongPick = { number: string; question: Item; option: Option; mistake: string };
export type Paper = { student: string; answers: Answers };
export type Pattern = {
  number: string; mistake: string; skill: string;
  /** Siswa yang jawabannya cocok, dari versi A dan B. */
  students: string[];
  /** Semua jawaban salah di nomor ini. */
  wrong: number;
  /** Ada yang mendapat soal versi A, jadi contoh "4 + 3 × 5 dijawab 35" memang terjadi. */
  seenA: boolean;
};

/** Jawaban salah satu siswa, sesuai urutan nomor. Soal kosong bukan jawaban, jadi tidak ikut. */
export function wrongPicks(numbers: Item[][], answers: Answers): WrongPick[] {
  return numbers.flatMap((versions) => {
    const question = versions.find((q) => answers[q.id]);
    const option = question?.options?.find((o) => o.id === answers[question.id]);
    if (!question || !option?.mistake || option.id === question.answer) return [];
    return [{ number: versions[0].id, question, option, mistake: option.mistake }];
  });
}

/**
 * Pola yang boleh ditampilkan untuk satu kelas, yang utama di depan: materi "Ulangi dulu" (`start`) dulu,
 * lalu yang jumlah siswanya paling banyak. Kalau sama banyak, nomor yang lebih awal di kuis.
 */
export function classPatterns(numbers: Item[][], papers: Paper[], start: string | null): Pattern[] {
  const picks = papers.flatMap((p) => wrongPicks(numbers, p.answers).map((w) => ({ ...w, student: p.student })));
  const found = numbers.flatMap(([{ id: number, skill }]): Pattern[] => {
    const wrong = picks.filter((p) => p.number === number);
    return [...new Set(wrong.map((p) => p.mistake))].flatMap((mistake) => {
      const same = wrong.filter((p) => p.mistake === mistake);
      if (same.length < MIN_STUDENTS || same.length * 100 < wrong.length * MIN_SHARE) return [];
      return [{ number, mistake, skill, students: same.map((p) => p.student), wrong: wrong.length, seenA: same.some((p) => p.question.id === number) }];
    });
  });
  return found.sort((a, b) => Number(b.skill === start) - Number(a.skill === start) || b.students.length - a.students.length);
}

/** Satu latihan yang sudah dikirim, beserta jawaban dua soal terakhirnya. */
export type Practice = Paper & { skill: string };

/** Apakah kesalahan ini bisa muncul lagi di dua soal terakhir latihan. Kalau tidak, jangan menulis apa pun setelah latihan. */
export const canRecheck = (checks: Item[], mistake: string) => checks.some((q) => q.options?.some((o) => o.mistake === mistake));

/** Benar kalau jawaban di soal terakhir latihan cocok dengan kesalahan yang sama. */
export const picksAgain = (checks: Item[], answers: Answers, mistake: string) =>
  checks.some((q) => q.options?.some((o) => o.mistake === mistake && o.id === answers[q.id]));

/** Dari siswa di pola ini: berapa yang sudah selesai latihannya, dan berapa yang jawabannya masih cocok. null: belum ada siswa yang latihan, atau kesalahannya tidak bisa dicek lagi. */
export function afterPractice(pattern: Pattern, checks: Item[], practices: Practice[]): { done: number; still: number } | null {
  const done = practices.filter((p) => p.skill === pattern.skill && pattern.students.includes(p.student));
  if (!practices.length || !canRecheck(checks, pattern.mistake)) return null;
  return { done: done.length, still: done.filter((p) => picksAgain(checks, p.answers, pattern.mistake)).length };
}
