import { QuizView } from "@/components/QuizView";
import { getQuestions } from "@/lib/content";
import { requireClass, requireQuiz } from "@/lib/data";
import { quizLabels } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("tab.quiz");

export default async function Page({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  const { id, quizId } = await params;
  const [room, quiz] = await Promise.all([requireClass(id), requireQuiz(id, quizId)]);
  return (
    <QuizView
      classId={room.id} className={room.name} quizId={quiz.id} code={quiz.code} isOpen={quiz.is_open}
      labels={quizLabels(quiz)} questions={getQuestions(quiz.question_ids)}
    />
  );
}
