import { Results } from "@/components/Results";
import { SampleGuide } from "@/components/Sample";
import { listAttempts, listBridgeAttempts, listStudents, requireClass, requireQuiz } from "@/lib/data";
import { quizLabels } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";
import { classResult } from "@/lib/results";

export const generateMetadata = pageTitle("tab.results");

export default async function Page({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  const { id, quizId } = await params;
  const quiz = await requireQuiz(id, quizId);
  const [room, students, attempts, opened] = await Promise.all([requireClass(id), listStudents(id), listAttempts(quiz.id), listBridgeAttempts(quiz.id)]);
  const result = classResult(quiz, students, attempts, opened);
  return (
    <>
      {room.is_sample && result.counts.finished > 0 && (
        <SampleGuide base={`/classes/${room.id}/quizzes/${quiz.id}`} code={quiz.code} bridgeOpen={quiz.bridge_open} result={result} />
      )}
      <Results classId={room.id} className={room.name} quizId={quiz.id} code={quiz.code} isOpen={quiz.is_open} labels={quizLabels(quiz)} result={result} />
    </>
  );
}
