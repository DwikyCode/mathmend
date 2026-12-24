import { QuizList } from "@/components/QuizList";
import { quizLabels } from "@/lib/labels";
import { listQuizzes, listStudents, requireClass } from "@/lib/data";

export const metadata = { title: "Quizzes" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const room = await requireClass((await params).id);
  const [quizzes, students] = await Promise.all([listQuizzes(room.id), listStudents(room.id)]);
  const rows = quizzes.map((q) => ({ id: q.id, isOpen: q.is_open, createdAt: q.created_at, finished: q.finished, ...quizLabels(q) }));
  return <QuizList room={room} total={students.length} quizzes={rows} />;
}
