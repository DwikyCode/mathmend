/** Satu tindakan berikutnya untuk sebuah kelas: tambah siswa, buat kuis, salin link kuis, atau lihat hasil. */
export type NextAction = "students" | "quiz" | "copy" | "results";

export function nextAction(students: number, quiz: { finished: number; isOpen: boolean } | null): NextAction {
  if (students === 0) return "students";
  if (!quiz) return "quiz";
  // Selama belum ada yang selesai, yang dibutuhkan kelas adalah link-nya. Kuis yang ditutup tidak perlu dibagikan.
  return quiz.finished === 0 && quiz.isOpen ? "copy" : "results";
}
