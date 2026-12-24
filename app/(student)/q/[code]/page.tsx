import { notFound } from "next/navigation";
import { StudentQuiz } from "@/components/StudentQuiz";
import { forStudent, getQuestions } from "@/lib/content";
import { listAttempts, listStudents, quizByCode } from "@/lib/data";
import { quizLabels } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";
import { canTakeQuiz, classResult } from "@/lib/results";
import "../../student.css";

export const generateMetadata = pageTitle("tab.quiz", { robots: { index: false } });

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const quiz = (await quizByCode((await params).code)) ?? notFound();
  const { title_en, title_id } = quizLabels(quiz);
  const isSample = quiz.classes.is_sample;
  let students = await listStudents(quiz.class_id);
  if (isSample) {
    const free = classResult(quiz, students, await listAttempts(quiz.id)).rows.filter(canTakeQuiz).map((r) => r.id);
    students = students.filter((s) => free.includes(s.id));
  }
  return (
    <StudentQuiz
      code={quiz.code} isOpen={quiz.is_open} isSample={isSample} title={{ title_en, title_id }}
      students={students.map(({ id, name }) => ({ id, name }))}
      questions={getQuestions(quiz.question_ids).map(forStudent)}
    />
  );
}
