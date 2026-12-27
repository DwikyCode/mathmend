import { ClassHead } from "@/components/ClassHead";
import { Results } from "@/components/Results";
import { classDb, listAttempts, listBridgeAttempts, listStudents, requireClass, requireQuiz } from "@/lib/data";
import { isExample } from "@/lib/demo-guide";
import { classInsight } from "@/lib/insight";
import { quizLabels } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";
import { stampOf } from "@/lib/live";
import { classResult } from "@/lib/results";

export const generateMetadata = pageTitle("home.step2");

export default async function Page({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  const { id, quizId } = await params;
  const quiz = await requireQuiz(id, quizId);
  const via = await classDb(id);
  const [room, students, attempts, opened] = await Promise.all([requireClass(id), listStudents(id, via), listAttempts(quiz.id, undefined, via), listBridgeAttempts(quiz.id, undefined, via)]);
  const result = classResult(quiz, students, attempts, opened);
  const insight = classInsight(quiz, students.map((s) => s.id), attempts, opened, result.start.skill, result.enough);
  return (
    <>
      <ClassHead classId={id} quizId={quiz.id} at={2} />
      <main className="panel">
        <Results
          classId={id} quizId={quiz.id} code={quiz.code} isOpen={quiz.is_open} shared={quiz.bridge_open} isDemo={room.is_sample} isSample={room.is_sample && isExample(attempts)} stamp={stampOf(attempts, opened)} labels={quizLabels(quiz)} result={result} insight={insight}
          mine={room.is_sample ? opened.filter((o) => o.device_key_hash).map((o) => o.student_id) : []}
        />
      </main>
    </>
  );
}
