import { notFound } from "next/navigation";
import { StudentQuiz } from "@/components/StudentQuiz";
import { forStudent, getQuestions } from "@/lib/content";
import { listStudents, quizByCode } from "@/lib/data";
import { quizLabels } from "@/lib/labels";
import "../../student.css";

export const metadata = { title: "Quiz", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const quiz = (await quizByCode((await params).code)) ?? notFound();
  const { title_en, title_id } = quizLabels(quiz);
  const students = await listStudents(quiz.class_id);
  return (
    <StudentQuiz
      code={quiz.code} isOpen={quiz.is_open} title={{ title_en, title_id }}
      students={students.map(({ id, name }) => ({ id, name }))}
      questions={getQuestions(quiz.question_ids).map(forStudent)}
    />
  );
}
