import { notFound } from "next/navigation";
import { ClassHead } from "@/components/ClassHead";
import { PhotoAnswers } from "@/components/PhotoAnswers";
import { classDb, listAttempts, listStudents, requireQuiz } from "@/lib/data";
import { photoAnswers } from "@/lib/features";
import { quizLabels } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";

export const generateMetadata = pageTitle("photo.title");

export default async function Page({ params }: { params: Promise<{ id: string; quizId: string }> }) {
  if (!photoAnswers()) notFound();
  const { id, quizId } = await params;
  const quiz = await requireQuiz(id, quizId);
  const via = await classDb(id);
  const [students, attempts] = await Promise.all([listStudents(id, via), listAttempts(quiz.id, undefined, via)]);
  const source = new Map(attempts.map((a) => [a.student_id, a.source]));
  const { title_en, title_id } = quizLabels(quiz);
  return (
    <>
      <ClassHead classId={id} quizId={quiz.id} at={1} />
      {/* Hanya jumlah soalnya yang dikirim ke browser, bukan soal atau kuncinya. */}
      <main className="panel">
        <PhotoAnswers
          classId={id} quizId={quiz.id} code={quiz.code} title={{ title_en, title_id }} total={quiz.question_ids.length}
          students={students.filter((s) => source.get(s.id) !== "link").map((s) => ({ ...s, scored: source.get(s.id) === "paper" }))}
        />
      </main>
    </>
  );
}
