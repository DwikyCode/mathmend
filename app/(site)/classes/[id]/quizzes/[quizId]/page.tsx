import { ClassHead } from "@/components/ClassHead";
import { Results } from "@/components/Results";
import { SampleGuide } from "@/components/Sample";
import { listAttempts, listBridgeAttempts, listStudents, requireClass, requireQuiz } from "@/lib/data";
import { quizLabels } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";
import { classResult } from "@/lib/results";

export const generateMetadata = pageTitle("home.step2");

export default async function Page({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  const { id, quizId } = await params;
  const quiz = await requireQuiz(id, quizId);
  const [room, students, attempts, opened] = await Promise.all([requireClass(id), listStudents(id), listAttempts(quiz.id), listBridgeAttempts(quiz.id)]);
  const result = classResult(quiz, students, attempts, opened);
  return (
    <>
      <ClassHead classId={id} quizId={quiz.id} at={2} />
      <main className="panel">
        <Results
          classId={id} quizId={quiz.id} code={quiz.code} isOpen={quiz.is_open} shared={quiz.bridge_open} isSample={room.is_sample} labels={quizLabels(quiz)} result={result}
          guide={room.is_sample && quiz.bridge_open && <SampleGuide code={quiz.code} result={result} />}
        />
      </main>
    </>
  );
}
