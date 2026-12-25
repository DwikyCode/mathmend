import { ClassHead } from "@/components/ClassHead";
import { Results } from "@/components/Results";
import { listAttempts, listBridgeAttempts, listStudents, requireClass, requireQuiz } from "@/lib/data";
import { quizLabels } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";
import { classResult } from "@/lib/results";

export const generateMetadata = pageTitle("home.step2");

export default async function Page({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  const { id, quizId } = await params;
  const quiz = await requireQuiz(id, quizId);
  const [room, students, attempts, opened] = await Promise.all([requireClass(id), listStudents(id), listAttempts(quiz.id), listBridgeAttempts(quiz.id)]);
  return (
    <>
      <ClassHead classId={id} quizId={quiz.id} at={2} />
      <main className="panel">
        <Results
          classId={id} quizId={quiz.id} code={quiz.code} isOpen={quiz.is_open} shared={quiz.bridge_open} isSample={room.is_sample} labels={quizLabels(quiz)} result={classResult(quiz, students, attempts, opened)}
          mine={room.is_sample ? opened.filter((o) => o.device_key_hash).map((o) => o.student_id) : []}
        />
      </main>
    </>
  );
}
