import { redirect } from "next/navigation";
import { classDb, listQuizzes, listStudents, requireClass } from "@/lib/data";
import { quizCard } from "@/lib/labels";
import { nextAction, stepPath } from "@/lib/next-action";

/** Membuka kelas berarti langsung ke hal yang perlu dikerjakan sekarang. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const room = await requireClass((await params).id);
  const via = await classDb(room.id);
  const [[latest], students] = await Promise.all([listQuizzes(room.id, via), listStudents(room.id, via)]);
  const next = nextAction(students.length, latest ? quizCard(latest) : null);
  redirect(typeof next === "number" ? stepPath(room.id, latest.id, next) : `/classes/${room.id}/${next === "quiz" ? "new-quiz" : "students"}`);
}
