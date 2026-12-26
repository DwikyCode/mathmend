import { classDb, listQuizzes, listStudents, requireClass } from "@/lib/data";
import { quizCard } from "@/lib/labels";
import type { StepNo } from "@/lib/next-action";
import { ClassBar } from "./ClassBar";
import { Steps } from "./Steps";

type Props = { classId: string; /** Kosong: halaman di luar kuis, memakai kuis terbaru. */ quizId?: string; at: StepNo | "students" | "new" };

/** Kepala setiap halaman kelas: nama kelas dan bab satu kali saja, lalu tiga langkahnya. */
export async function ClassHead({ classId, quizId, at }: Props) {
  const via = await classDb(classId);
  const [room, students, all] = await Promise.all([requireClass(classId), listStudents(classId, via), listQuizzes(classId, via)]);
  const quizzes = all.map(quizCard);
  // Kuis baru belum punya hasil, jadi langkahnya mulai dari awal lagi.
  const quiz = at === "new" ? null : (quizzes.find((q) => q.id === quizId) ?? quizzes[0] ?? null);
  return (
    <>
      <ClassBar room={{ id: room.id, name: room.name, isSample: room.is_sample }} total={students.length} quizzes={quizzes} quiz={quiz} at={at} />
      <Steps classId={room.id} total={students.length} quiz={quiz} at={at === "students" ? null : at === "new" ? 1 : at} />
    </>
  );
}
