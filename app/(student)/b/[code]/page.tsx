import { notFound } from "next/navigation";
import { StudentBridge } from "@/components/StudentBridge";
import { forStudent } from "@/lib/content";
import { listStudents, quizByCode } from "@/lib/data";
import { quizLabels } from "@/lib/labels";
import { quizSheets } from "@/lib/sheets";
import "../../student.css";

export const metadata = { title: "Bridge sheet", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const quiz = (await quizByCode((await params).code)) ?? notFound();
  const { title_en, title_id } = quizLabels(quiz);
  const [students, sheets] = await Promise.all([listStudents(quiz.class_id), quizSheets(quiz)]);
  return (
    <StudentBridge
      code={quiz.code} isOpen={quiz.bridge_open} title={{ title_en, title_id }}
      students={students.map(({ id, name }) => ({ id, name }))}
      // Semua lembar ikut dimuat supaya tetap bisa dibaca saat koneksi putus.
      sheets={quiz.bridge_open ? sheets.map(({ skill, sheet, checks }) => ({ skill, sheet, checks: checks.map(forStudent) })) : []}
    />
  );
}
