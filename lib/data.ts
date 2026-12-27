import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { gate, readAccount, requireAdmin, teacherAccess } from "@/lib/auth";
import { saidNotMine, teacherHash } from "@/lib/device";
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
  /** paper: guru mengetik nilainya dari kertas. */
  source: "link" | "paper";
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
const ATTEMPT = "id, source, student_id, device_key_hash, answers, correct_by_skill, total_correct, blank_count, left_page_count, started_at, submitted_at";
const BRIDGE = "id, student_id, skill_id, device_key_hash, answers, correct, question_count, started_at, submitted_at";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isId = (id: unknown): id is string => typeof id === "string" && UUID.test(id);

type Count = { count: number }[];

type LatestQuiz = Pick<QuizRow, "id" | "is_open" | "bridge_open" | "chapter_id" | "custom_chapter" | "skill_ids"> & { finished: number };

/** Semua kelas guru ini beserta kuis terbarunya, supaya tindakan berikutnya bisa dilakukan langsung dari daftar kelas. */
export async function listClasses(): Promise<(ClassRow & { students: number; latest: LatestQuiz | null })[]> {
  const found = await teacherAccess();
  if (!found) return [];
  const rows = must(
    await found.via.from("classes")
      .select(`${CLASS}, students(count), quizzes(id, is_open, bridge_open, chapter_id, custom_chapter, skill_ids, quiz_attempts(submitted_at))`)
      .order("created_at", { ascending: false })
      .order("created_at", { referencedTable: "quizzes", ascending: false }).limit(1, { referencedTable: "quizzes" }),
  ) as unknown as (ClassRow & { students: Count; quizzes: (Omit<LatestQuiz, "finished"> & { quiz_attempts: { submitted_at: string | null }[] })[] })[];
  return rows.map(({ quizzes: [quiz], ...r }) => {
    if (!quiz) return { ...r, students: r.students[0]?.count ?? 0, latest: null };
    const { quiz_attempts, ...latest } = quiz;
    return { ...r, students: r.students[0]?.count ?? 0, latest: { ...latest, finished: quiz_attempts.filter((a) => a.submitted_at).length } };
  });
}

/**
 * Kelas yang boleh dibuka pengunjung ini, atau null. Semua akses guru harus lewat sini.
 * `via` adalah koneksi untuk isinya: izin guru sendiri untuk kelas sungguhan, server untuk kelas demo.
 */
export const ownClass = cache(async (id: string): Promise<(ClassRow & { via: SupabaseClient }) | null> => {
  if (!isId(id)) return null;
  const [found, device] = await Promise.all([teacherAccess(), teacherHash()]);
  const [mine, demo] = await Promise.all([
    found && found.via.from("classes").select(CLASS).eq("id", id).maybeSingle(),
    // Tanpa akun, cookie browser hanya membuka kelas demo.
    device && db().from("classes").select(CLASS).eq("id", id).eq("device_key_hash", device).eq("is_sample", true).maybeSingle(),
  ]);
  const own = mine && (must(mine) as ClassRow | null);
  if (own) return { ...own, via: found!.via };
  const sample = demo && (must(demo) as ClassRow | null);
  return sample ? { ...sample, via: db() } : null;
});

export async function findClass(id: string): Promise<ClassRow | null> {
  const own = await ownClass(id);
  if (!own) return null;
  const { via: _, ...room } = own;
  return room;
}

async function need(id: string) {
  const own = await ownClass(id);
  if (own) return own;
  // Yang belum masuk dibawa ke Masuk, lalu kembali ke kelas ini.
  if (isId(id) && !(await readAccount())?.active) redirect(gate("/sign-in", `/classes/${id}`));
  return notFound();
}

export async function requireClass(id: string): Promise<ClassRow> {
  const { via: _, ...room } = await need(id);
  return room;
}

/** Koneksi untuk membaca isi satu kelas di halaman guru. */
export const classDb = async (id: string) => (await need(id)).via;

export type OldClassRow = { id: string; name: string; created_at: string; students: number };

/** Kelas yang dibuat di browser ini sebelum ada akun. */
export async function listOldClasses(): Promise<OldClassRow[]> {
  const device = await teacherHash();
  if (!device) return [];
  const rows = must(
    await db().from("classes").select("id, name, created_at, students(count)")
      .eq("device_key_hash", device).is("owner_id", null).eq("is_sample", false).order("created_at"),
  ) as unknown as (Omit<OldClassRow, "students"> & { students: Count })[];
  return rows.map((r) => ({ ...r, students: r.students[0]?.count ?? 0 }));
}

/** Kelas lama yang masih ditawarkan ke akun ini. Kosong setelah guru menekan "Bukan milik saya". */
export const offeredClasses = async (userId: string) => ((await saidNotMine(userId)) ? [] : listOldClasses());

/** Memindahkan kelas ke akun guru. Kunci browsernya dikosongkan, jadi browser lama tidak bisa membukanya lagi tanpa masuk. */
export async function takeOldClasses(owner: string, ids: string[]): Promise<number> {
  const device = await teacherHash();
  if (!device) return 0;
  const moved = must(
    await db().from("classes").update({ owner_id: owner, device_key_hash: null })
      .in("id", ids).eq("device_key_hash", device).is("owner_id", null).eq("is_sample", false).select("id"),
  ) as { id: string }[];
  return moved.length;
}

export const listStudents = cache(async (classId: string, via: SupabaseClient = db()): Promise<StudentRow[]> => {
  return must(await via.from("students").select("id, name").eq("class_id", classId).order("position").order("name")) as StudentRow[];
});

/** Semua kuis satu kelas, yang terbaru di depan. */
export const listQuizzes = cache(async (classId: string, via: SupabaseClient = db()): Promise<(QuizRow & { finished: number })[]> => {
  const rows = must(
    await via.from("quizzes").select(`${QUIZ}, quiz_attempts(submitted_at)`).eq("class_id", classId).order("created_at", { ascending: false }),
  ) as unknown as (QuizRow & { quiz_attempts: { submitted_at: string | null }[] })[];
  return rows.map(({ quiz_attempts, ...q }) => ({ ...q, finished: quiz_attempts.filter((a) => a.submitted_at).length }));
});

export async function requireQuiz(classId: string, quizId: string): Promise<QuizRow> {
  const { via } = await need(classId);
  if (!isId(quizId)) notFound();
  const quiz = must(await via.from("quizzes").select(QUIZ).eq("id", quizId).eq("class_id", classId).maybeSingle()) as QuizRow | null;
  return quiz ?? notFound();
}

/** Pengerjaan kuis; bisa dibatasi untuk satu siswa. */
export async function listAttempts(quizId: string, studentId?: string, via: SupabaseClient = db()): Promise<AttemptRow[]> {
  const all = via.from("quiz_attempts").select(ATTEMPT).eq("quiz_id", quizId);
  return must(await (studentId ? all.eq("student_id", studentId) : all)) as AttemptRow[];
}

/** Lembar jembatan yang sudah dibuka siswa; bisa dibatasi untuk satu siswa. */
export async function listBridgeAttempts(quizId: string, studentId?: string, via: SupabaseClient = db()): Promise<BridgeAttemptRow[]> {
  const all = via.from("bridge_attempts").select(BRIDGE).eq("quiz_id", quizId);
  return must(await (studentId ? all.eq("student_id", studentId) : all).order("started_at")) as BridgeAttemptRow[];
}

export async function listBridgeEdits(quizId: string, via: SupabaseClient = db()): Promise<{ skill_id: string; content: Sheet }[]> {
  return must(await via.from("bridge_edits").select("skill_id, content").eq("quiz_id", quizId)) as { skill_id: string; content: Sheet }[];
}

export type StudentQuizRow = QuizRow & { classes: { is_sample: boolean }; /** Akun gurunya sedang nonaktif: link siswa ditutup sementara. */ paused: boolean };

/** Kuis dari link siswa. Dibaca server, karena siswa tidak punya akun. */
export async function quizByCode(code: string): Promise<StudentQuizRow | null> {
  if (!/^[a-z0-9]{8,16}$/.test(code)) return null;
  const quiz = must(await db().from("quizzes").select(`${QUIZ}, classes(is_sample, owner_id)`).eq("code", code).maybeSingle()) as unknown as
    | (QuizRow & { classes: { is_sample: boolean; owner_id: string | null } })
    | null;
  if (!quiz) return null;
  const { is_sample, owner_id } = quiz.classes;
  const owner = owner_id && (must(await db().from("profiles").select("active").eq("user_id", owner_id).maybeSingle()) as { active: boolean } | null);
  return { ...quiz, classes: { is_sample }, paused: owner_id !== null && !(owner && owner.active) };
}

/** Yang hilang kalau guru menghapus akunnya. Dibaca dengan izin guru itu, jadi hanya menghitung miliknya. */
export async function countLoss(via: SupabaseClient): Promise<{ classes: string[]; students: number; quizzes: number }> {
  const [classes, students, quizzes] = await Promise.all([
    via.from("classes").select("name").order("created_at"),
    via.from("students").select("id", { count: "exact", head: true }),
    via.from("quizzes").select("id", { count: "exact", head: true }),
  ]);
  if (students.error || quizzes.error) throw new Error("Database error while counting");
  return { classes: (must(classes) as { name: string }[]).map((c) => c.name), students: students.count ?? 0, quizzes: quizzes.count ?? 0 };
}

export type TeacherRow = { id: string; name: string; email: string; active: boolean; created_at: string; classes: number };

/** Untuk admin: database hanya memberi jumlah kelas, tanpa nama kelas atau siswa. */
export async function listTeachers(next = "/admin"): Promise<TeacherRow[]> {
  const { via } = await requireAdmin(next);
  const rows = must(await via.rpc("admin_teachers")) as (Omit<TeacherRow, "id"> & { user_id: string })[];
  return rows.map(({ user_id, ...row }) => ({ ...row, id: user_id }));
}

export async function requireTeacherRow(id: string): Promise<TeacherRow> {
  return (await listTeachers(isId(id) ? `/admin/${id}` : "/admin")).find((t) => t.id === id) ?? notFound();
}
