import { ClassHead } from "@/components/ClassHead";
import { Paper } from "@/components/Paper";
import { classDb, listAttempts, listStudents, requireQuiz } from "@/lib/data";
import { photoAnswers } from "@/lib/features";
import { quizLabels } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("paper.title");

export default async function Page({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  const { id, quizId } = await params;
  const quiz = await requireQuiz(id, quizId);
  const via = await classDb(id);
  const [students, attempts] = await Promise.all([listStudents(id, via), listAttempts(quiz.id, undefined, via)]);
  const rows = students.map((s) => {
    const a = attempts.find((x) => x.student_id === s.id);
    return { ...s, scores: a?.source === "paper" ? a.correct_by_skill : null, link: a?.source === "link" ? (a.submitted_at ? "done" as const : "now" as const) : null };
  });
  return (
    <>
      <ClassHead classId={id} quizId={quiz.id} at={1} />
      <main className="panel"><Paper classId={id} quizId={quiz.id} skills={quizLabels(quiz).skills} most={quiz.question_ids.length / quiz.skill_ids.length} students={rows} photo={photoAnswers()} /></main>
    </>
  );
}
