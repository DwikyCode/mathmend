// Nilai dari kertas: guru mengetik jumlah benar per materi. Tidak ada pilihan jawaban, jadi tidak ikut dihitung sebagai pola.

/** Nilai satu siswa, menurut id materi. */
export type Scores = Record<string, number>;
/** Isian di layar; "" berarti belum diisi. */
export type Draft = Record<string, string>;

/** Semua kotak kosong (siswa tidak ikut), semuanya terisi, atau baru sebagian. */
export function draftState(draft: Draft | undefined, skills: string[]): "empty" | "part" | "full" {
  const n = skills.filter((s) => draft?.[s]).length;
  return n === 0 ? "empty" : n === skills.length ? "full" : "part";
}

/** Angka terakhir yang diketik, kalau masih di antara 0 dan jumlah soalnya. Selain itu null. */
export function readDigit(typed: string, most: number): string | null {
  const last = typed.trim().slice(-1);
  return /^\d$/.test(last) && Number(last) <= most ? last : null;
}

export type PaperRow = { student_id: string; correct_by_skill: Scores; total_correct: number };

/** Memeriksa kiriman dari browser. null kalau ada siswa atau angka yang tidak sesuai. */
export function cleanPaper(sent: unknown, skills: string[], perSkill: number, students: string[]): PaperRow[] | null {
  if (typeof sent !== "object" || sent === null || Array.isArray(sent)) return null;
  const rows: PaperRow[] = [];
  for (const [id, scores] of Object.entries(sent)) {
    if (!students.includes(id) || typeof scores !== "object" || scores === null) return null;
    const mine = skills.map((s) => [s, (scores as Record<string, unknown>)[s]] as const);
    if (mine.some(([, n]) => !Number.isInteger(n) || (n as number) < 0 || (n as number) > perSkill)) return null;
    const correct = Object.fromEntries(mine) as Scores;
    rows.push({ student_id: id, correct_by_skill: correct, total_correct: Object.values(correct).reduce((a, b) => a + b, 0) });
  }
  return rows;
}
