import { ClassHead } from "@/components/ClassHead";
import { QuizView } from "@/components/QuizView";
import { getVersions } from "@/lib/content";
import { classDb, listAttempts, listBridgeAttempts, listStudents, requireQuiz } from "@/lib/data";
import { quizLabels } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";
import { stampOf } from "@/lib/live";
import { classResult } from "@/lib/results";

export const generateMetadata = pageTitle("home.step1");

export default async function Page({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  const { id, quizId } = await params;
  const quiz = await requireQuiz(id, quizId);
  const via = await classDb(id);
  const [students, attempts, opened] = await Promise.all([listStudents(id, via), listAttempts(quiz.id, undefined, via), listBridgeAttempts(quiz.id, undefined, via)]);
  const { counts, enough } = classResult(quiz, students, attempts);
  return (
    <>
      <ClassHead classId={id} quizId={quiz.id} at={1} />
      <main className="panel">
        <QuizView
          classId={id} quizId={quiz.id} code={quiz.code} isOpen={quiz.is_open} finished={counts.finished} total={students.length} enough={enough}
          counts={counts} stamp={stampOf(attempts, opened)} labels={quizLabels(quiz)} numbers={getVersions(quiz.question_ids)}
        />
      </main>
    </>
  );
}
