import { Results } from "@/components/Results";
import { listAttempts, listBridgeAttempts, listStudents, requireClass, requireQuiz } from "@/lib/data";
import { quizLabels } from "@/lib/labels";
import { classResult } from "@/lib/results";

export const metadata = { title: "Results" };

export default async function Page({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  const { id, quizId } = await params;
  const quiz = await requireQuiz(id, quizId);
  const [room, students, attempts, opened] = await Promise.all([requireClass(id), listStudents(id), listAttempts(quiz.id), listBridgeAttempts(quiz.id)]);
  return <Results classId={room.id} className={room.name} quizId={quiz.id} labels={quizLabels(quiz)} result={classResult(quiz, students, attempts, opened)} />;
}
