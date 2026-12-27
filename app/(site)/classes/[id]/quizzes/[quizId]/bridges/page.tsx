import { Bridges } from "@/components/Bridges";
import { ClassHead } from "@/components/ClassHead";
import { classDb, listAttempts, listBridgeAttempts, listStudents, requireClass, requireQuiz } from "@/lib/data";
import { isExample } from "@/lib/demo-guide";
import { quizLabels } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";
import { stampOf } from "@/lib/live";
import { classResult } from "@/lib/results";
import { quizSheets } from "@/lib/sheets";

export const generateMetadata = pageTitle("home.step3");

export default async function Page({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  const { id, quizId } = await params;
  const quiz = await requireQuiz(id, quizId);
  const via = await classDb(id);
  const [room, students, attempts, opened, sheets] = await Promise.all([
    requireClass(id), listStudents(id, via), listAttempts(quiz.id, undefined, via), listBridgeAttempts(quiz.id, undefined, via), quizSheets(quiz, via),
  ]);
  return (
    <>
      <ClassHead classId={id} quizId={quiz.id} at={3} />
      <main className="panel">
        <Bridges
          classId={id} quizId={quiz.id} code={quiz.code} isOpen={quiz.bridge_open} quizOpen={quiz.is_open} isSample={room.is_sample && isExample(attempts)}
          stamp={stampOf(attempts, opened)} labels={quizLabels(quiz)} result={classResult(quiz, students, attempts, opened)} sheets={sheets}
        />
      </main>
    </>
  );
}
