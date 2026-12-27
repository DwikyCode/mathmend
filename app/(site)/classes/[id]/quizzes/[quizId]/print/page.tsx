import { ClassHead } from "@/components/ClassHead";
import { PrintQuiz } from "@/components/PrintQuiz";
import { forStudent, getQuestions } from "@/lib/content";
import { requireQuiz } from "@/lib/data";
import { quizLabels } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("print.title");

export default async function Page({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  const { id, quizId } = await params;
  const quiz = await requireQuiz(id, quizId);
  const { title_en, title_id } = quizLabels(quiz);
  return (
    <>
      <ClassHead classId={id} quizId={quiz.id} at={1} />
      {/* question_ids berisi versi A, dan forStudent membuang kuncinya. */}
      <main className="panel"><PrintQuiz classId={id} quizId={quiz.id} code={quiz.code} title={{ title_en, title_id }} questions={getQuestions(quiz.question_ids).map(forStudent)} /></main>
    </>
  );
}
