import { notFound } from "next/navigation";
import { StudentBridge } from "@/components/StudentBridge";
import { forStudent } from "@/lib/content";
import { listAttempts, listBridgeAttempts, listStudents, quizByCode } from "@/lib/data";
import { quizLabels } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";
import { canOpenSheet, classResult } from "@/lib/results";
import { quizSheets } from "@/lib/sheets";
import "../../student.css";

export const generateMetadata = pageTitle("tab.bridge", { robots: { index: false } });

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const quiz = (await quizByCode((await params).code)) ?? notFound();
  const { title_en, title_id } = quizLabels(quiz);
  const isSample = quiz.classes.is_sample;
  const [everyone, sheets] = await Promise.all([listStudents(quiz.class_id), quizSheets(quiz)]);
  let students = everyone;
  if (isSample) {
    const [attempts, opened] = await Promise.all([listAttempts(quiz.id), listBridgeAttempts(quiz.id)]);
    const free = classResult(quiz, everyone, attempts, opened).rows.filter(canOpenSheet).map((r) => r.id);
    students = everyone.filter((s) => free.includes(s.id));
  }
  return (
    <StudentBridge
      code={quiz.code} isOpen={quiz.bridge_open} isSample={isSample} title={{ title_en, title_id }}
      students={students.map(({ id, name }) => ({ id, name }))}
      // Semua lembar ikut dimuat supaya tetap bisa dibaca saat koneksi putus.
      sheets={quiz.bridge_open ? sheets.map(({ skill, sheet, checks }) => ({ skill, sheet, checks: checks.map(forStudent) })) : []}
    />
  );
}
