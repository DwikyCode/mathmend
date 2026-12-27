// Status pengerjaan langsung: ringkasannya, dan sidik keadaan kuis untuk mengetahui apakah ada yang berubah.
import { createHash } from "node:crypto";

type Quiz = { student_id: string; total_correct: number | null; submitted_at: string | null };
type Practice = { student_id: string; skill_id: string; submitted_at: string | null };

/** Berubah setiap kali ada siswa yang mulai, selesai, atau diulang. Tidak memuat nama, nilai, atau id siswa. */
export function stampOf(attempts: Quiz[], opened: Practice[]): string {
  const lines = [
    ...attempts.map((a) => `q ${a.student_id} ${a.submitted_at ?? ""} ${a.total_correct ?? ""}`),
    ...opened.map((o) => `p ${o.student_id} ${o.skill_id} ${o.submitted_at ?? ""}`),
  ];
  return createHash("sha256").update(lines.sort().join("\n")).digest("hex").slice(0, 16);
}
