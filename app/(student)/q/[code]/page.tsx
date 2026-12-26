import { notFound } from "next/navigation";
import { StudentPaused } from "@/components/StudentPaused";
import { StudentPage } from "@/components/StudentPage";
import { forStudent, getVersions } from "@/lib/content";
import { findClass, listAttempts, listBridgeAttempts, listStudents, quizByCode } from "@/lib/data";
import { quizLabels } from "@/lib/labels";
import { pageTitle } from "@/lib/lang";
import { stepPath } from "@/lib/next-action";
import { demoTask, classResult } from "@/lib/results";
import { studentSheets } from "@/lib/sheets";
import type { StudentName } from "@/components/StudentParts";
import "../../student.css";

export const generateMetadata = pageTitle("tab.quiz", { robots: { index: false } });

/** Satu link untuk siswa: kuis, lalu latihan soal setelah guru membagikannya. */
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const quiz = (await quizByCode((await params).code)) ?? notFound();
  if (quiz.paused) return <StudentPaused />;
  const { skills, ...title } = quizLabels(quiz);
  const isSample = quiz.classes.is_sample;
  const [everyone, sheets] = await Promise.all([listStudents(quiz.class_id), studentSheets(quiz)]);
  let students: StudentName[] = everyone.map(({ id, name }) => ({ id, name }));
  let demo = null;
  if (isSample) {
    // Di demo, setiap nama menunjukkan apa yang akan terbuka. Data karangan tidak punya kunci HP, jadi yang punya adalah milik pengunjung.
    const [attempts, opened, mine] = await Promise.all([listAttempts(quiz.id), listBridgeAttempts(quiz.id), findClass(quiz.class_id)]);
    const { rows } = classResult(quiz, everyone, attempts, opened);
    const tried = new Set([...attempts, ...opened].filter((a) => a.device_key_hash).map((a) => a.student_id));
    const named: StudentName[] = students.map((s) => ({ ...s, ...demoTask(rows.find((r) => r.id === s.id)!, sheets !== null, tried.has(s.id)) }));
    students = [...named.filter((s) => s.task !== "done"), ...named.filter((s) => s.task === "done")];
    demo = { teacher: mine ? stepPath(quiz.class_id, quiz.id, 2) : undefined };
  }
  return (
    <StudentPage
      code={quiz.code} isOpen={quiz.is_open} demo={demo} title={title} students={students}
      topics={skills.map(({ id, short_en, short_id }) => ({ id, short_en, short_id }))}
      numbers={getVersions(quiz.question_ids).map((versions) => versions.map(forStudent))} sheets={sheets}
    />
  );
}
