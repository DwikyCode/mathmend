import { Bridges } from "@/components/Bridges";
import { listAttempts, listBridgeAttempts, listStudents, requireClass, requireQuiz } from "@/lib/data";
import { quizLabels } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";
import { classResult } from "@/lib/results";
import { quizSheets } from "@/lib/sheets";

export const generateMetadata = pageTitle("tab.bridge");

export default async function Page({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  const { id, quizId } = await params;
  const quiz = await requireQuiz(id, quizId);
  const [room, students, attempts, opened, sheets] = await Promise.all([
    requireClass(id), listStudents(id), listAttempts(quiz.id), listBridgeAttempts(quiz.id), quizSheets(quiz),
  ]);
  return (
    <Bridges
      classId={room.id} className={room.name} quizId={quiz.id} code={quiz.code} isOpen={quiz.bridge_open} quizOpen={quiz.is_open}
      labels={quizLabels(quiz)} result={classResult(quiz, students, attempts, opened)} sheets={sheets}
    />
  );
}
