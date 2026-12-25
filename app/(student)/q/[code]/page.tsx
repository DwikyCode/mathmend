import { notFound } from "next/navigation";
import { StudentPage } from "@/components/StudentPage";
import { forStudent, getVersions } from "@/lib/content";
import { listAttempts, listBridgeAttempts, listStudents, quizByCode } from "@/lib/data";
import { quizLabels } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";
import { canOpenSheet, canTakeQuiz, classResult } from "@/lib/results";
import { studentSheets } from "@/lib/sheets";
import "../../student.css";

export const generateMetadata = pageTitle("tab.quiz", { robots: { index: false } });

/** Satu link untuk siswa: kuis, lalu lembar latihan setelah guru membagikannya. */
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const quiz = (await quizByCode((await params).code)) ?? notFound();
  const { title_en, title_id } = quizLabels(quiz);
  const isSample = quiz.classes.is_sample;
  const [everyone, sheets] = await Promise.all([listStudents(quiz.class_id), studentSheets(quiz)]);
  let students = everyone;
  if (isSample) {
    const [attempts, opened] = await Promise.all([listAttempts(quiz.id), listBridgeAttempts(quiz.id)]);
    const free = classResult(quiz, everyone, attempts, opened).rows.filter((r) => canTakeQuiz(r) || (sheets && canOpenSheet(r))).map((r) => r.id);
    students = everyone.filter((s) => free.includes(s.id));
  }
  return (
    <StudentPage
      code={quiz.code} isOpen={quiz.is_open} isSample={isSample} title={{ title_en, title_id }}
      students={students.map(({ id, name }) => ({ id, name }))}
      numbers={getVersions(quiz.question_ids).map((versions) => versions.map(forStudent))} sheets={sheets}
    />
  );
}
