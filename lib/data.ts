import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { teacherHash } from "@/lib/device";
import { db, must } from "@/lib/supabase";
import type { Answers, Sheet } from "@/lib/types";

export type ClassRow = { id: string; name: string; grade: number; is_sample: boolean; created_at: string };
export type StudentRow = { id: string; name: string };
export type QuizRow = {
  id: string;
  class_id: string;
  code: string;
  chapter_id: string | null;
  custom_chapter: string | null;
  skill_ids: string[];
  question_ids: string[];
  start_skill: string | null;
  bridge_open: boolean;
  is_open: boolean;
  created_at: string;
};
export type AttemptRow = {
  id: string;
  student_id: string;
  device_key_hash: string | null;
  answers: Answers;
  correct_by_skill: Record<string, number> | null;
  total_correct: number | null;
  blank_count: number | null;
  left_page_count: number;
  started_at: string;
  submitted_at: string | null;
};

export type BridgeAttemptRow = {
  id: string;
  student_id: string;
  skill_id: string;
  device_key_hash: string | null;
  answers: Answers;
  correct: number | null;
  question_count: number | null;
  started_at: string;
  submitted_at: string | null;
};

const CLASS = "id, name, grade, is_sample, created_at";
const QUIZ = "id, class_id, code, chapter_id, custom_chapter, skill_ids, question_ids, start_skill, bridge_open, is_open, created_at";
const ATTEMPT = "id, student_id, device_key_hash, answers, correct_by_skill, total_correct, blank_count, left_page_count, started_at, submitted_at";
const BRIDGE = "id, student_id, skill_id, device_key_hash, answers, correct, question_count, started_at, submitted_at";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isId = (id: unknown): id is string => typeof id === "string" && UUID.test(id);

type Count = { count: number }[];

type LatestQuiz = Pick<QuizRow, "id" | "is_open" | "bridge_open" | "chapter_id" | "custom_chapter" | "skill_ids"> & { finished: number };

/** Semua kelas guru ini beserta kuis terbarunya, supaya tindakan berikutnya bisa dilakukan langsung dari daftar kelas. */
export async function listClasses(): Promise<(ClassRow & { students: number; latest: LatestQuiz | null })[]> {
  const owner = await teacherHash();
  if (!owner) return [];
  const rows = must(
    await db().from("classes")
      .select(`${CLASS}, students(count), quizzes(id, is_open, bridge_open, chapter_id, custom_chapter, skill_ids, quiz_attempts(submitted_at))`)
      .eq("device_key_hash", owner).order("created_at", { ascending: false })
      .order("created_at", { referencedTable: "quizzes", ascending: false }).limit(1, { referencedTable: "quizzes" }),
  ) as unknown as (ClassRow & { students: Count; quizzes: (Omit<LatestQuiz, "finished"> & { quiz_attempts: { submitted_at: string | null }[] })[] })[];
  return rows.map(({ quizzes: [quiz], ...r }) => {
    if (!quiz) return { ...r, students: r.students[0]?.count ?? 0, latest: null };
    const { quiz_attempts, ...latest } = quiz;
    return { ...r, students: r.students[0]?.count ?? 0, latest: { ...latest, finished: quiz_attempts.filter((a) => a.submitted_at).length } };
  });
}

/** Kelas milik guru ini, atau null. Semua akses guru harus lewat sini. */
export const findClass = cache(async (id: string): Promise<ClassRow | null> => {
  const owner = await teacherHash();
  if (!owner || !isId(id)) return null;
  return must(await db().from("classes").select(CLASS).eq("id", id).eq("device_key_hash", owner).maybeSingle()) as ClassRow | null;
});

export async function requireClass(id: string): Promise<ClassRow> {
  return (await findClass(id)) ?? notFound();
}

export const listStudents = cache(async (classId: string): Promise<StudentRow[]> => {
  return must(await db().from("students").select("id, name").eq("class_id", classId).order("position").order("name")) as StudentRow[];
});

/** Semua kuis satu kelas, yang terbaru di depan. */
export const listQuizzes = cache(async (classId: string): Promise<(QuizRow & { finished: number })[]> => {
  const rows = must(
    await db().from("quizzes").select(`${QUIZ}, quiz_attempts(submitted_at)`).eq("class_id", classId).order("created_at", { ascending: false }),
  ) as unknown as (QuizRow & { quiz_attempts: { submitted_at: string | null }[] })[];
  return rows.map(({ quiz_attempts, ...q }) => ({ ...q, finished: quiz_attempts.filter((a) => a.submitted_at).length }));
});

export async function requireQuiz(classId: string, quizId: string): Promise<QuizRow> {
  await requireClass(classId);
  if (!isId(quizId)) notFound();
  const quiz = must(await db().from("quizzes").select(QUIZ).eq("id", quizId).eq("class_id", classId).maybeSingle()) as QuizRow | null;
  return quiz ?? notFound();
}

/** Pengerjaan kuis; bisa dibatasi untuk satu siswa. */
export async function listAttempts(quizId: string, studentId?: string): Promise<AttemptRow[]> {
  const all = db().from("quiz_attempts").select(ATTEMPT).eq("quiz_id", quizId);
  return must(await (studentId ? all.eq("student_id", studentId) : all)) as AttemptRow[];
}

/** Lembar jembatan yang sudah dibuka siswa; bisa dibatasi untuk satu siswa. */
export async function listBridgeAttempts(quizId: string, studentId?: string): Promise<BridgeAttemptRow[]> {
  const all = db().from("bridge_attempts").select(BRIDGE).eq("quiz_id", quizId);
  return must(await (studentId ? all.eq("student_id", studentId) : all).order("started_at")) as BridgeAttemptRow[];
}

export async function listBridgeEdits(quizId: string): Promise<{ skill_id: string; content: Sheet }[]> {
  return must(await db().from("bridge_edits").select("skill_id, content").eq("quiz_id", quizId)) as { skill_id: string; content: Sheet }[];
}

export async function quizByCode(code: string): Promise<(QuizRow & { classes: { is_sample: boolean } }) | null> {
  if (!/^[a-z0-9]{8,16}$/.test(code)) return null;
  return must(await db().from("quizzes").select(`${QUIZ}, classes(is_sample)`).eq("code", code).maybeSingle()) as unknown as
    | (QuizRow & { classes: { is_sample: boolean } })
    | null;
}
