import { QuizView } from "@/components/QuizView";
import { getQuestions } from "@/lib/content";
import { listAttempts, listStudents, requireClass, requireQuiz } from "@/lib/data";
import { quizLabels } from "@/lib/labels";

export const metadata = { title: "Quiz" };

export default async function Page({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  const { id, quizId } = await params;
  const quiz = await requireQuiz(id, quizId);
  const [room, students, attempts] = await Promise.all([requireClass(id), listStudents(id), listAttempts(quiz.id)]);
  const rows = students.map((s) => {
    const a = attempts.find((x) => x.student_id === s.id);
    return {
      id: s.id,
      name: s.name,
      status: !a ? ("none" as const) : a.submitted_at ? ("finished" as const) : ("working" as const),
      correct: a?.total_correct ?? null,
      blank: a?.blank_count ?? null,
    };
  });
  return (
    <QuizView
      classId={room.id} className={room.name} quizId={quiz.id} code={quiz.code} isOpen={quiz.is_open}
      labels={quizLabels(quiz)} rows={rows} questions={getQuestions(quiz.question_ids)}
    />
  );
}
