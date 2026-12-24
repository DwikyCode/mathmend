"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cleanSheet, originalSheet } from "@/lib/bridge";
import { getBridge, getMap, GRADES_READY, pickQuestionIds, readySkillIds } from "@/lib/content";
import { findClass, isId, listBridgeAttempts, listBridgeEdits, listStudents } from "@/lib/data";
import { ensureTeacherHash, newQuizCode } from "@/lib/device";
import { MAX_STUDENTS, parseNames } from "@/lib/names";
import { db, must } from "@/lib/supabase";

/** Kode masalah; kalimatnya ada di messages/site.*.json bagian "errors". */
export type Problem = "name" | "grade" | "students" | "tooMany" | "duplicate" | "chapter" | "skills" | "sheet" | "gone" | "server";
export type Result = { problem: Problem } | { problem?: undefined };

const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const refreshClass = (id: string) => revalidatePath(`/classes/${id}`, "layout");

async function attempt(work: () => Promise<Result>): Promise<Result> {
  try {
    return await work();
  } catch (e) {
    console.error(e);
    return { problem: "server" };
  }
}

export async function createClass(input: { name: string; grade: number; names: string }): Promise<Result> {
  const name = text(input.name, 80);
  const names = typeof input.names === "string" ? parseNames(input.names) : [];
  if (!name) return { problem: "name" };
  if (!GRADES_READY.includes(input.grade)) return { problem: "grade" };
  if (!names.length) return { problem: "students" };
  if (names.length > MAX_STUDENTS) return { problem: "tooMany" };

  let id = "";
  const result = await attempt(async () => {
    const owner = await ensureTeacherHash();
    const row = must(await db().from("classes").insert({ name, grade: input.grade, device_key_hash: owner }).select("id").single()) as { id: string };
    const { error } = await db().from("students").insert(names.map((n, position) => ({ class_id: row.id, name: n, position })));
    if (error) {
      await db().from("classes").delete().eq("id", row.id);
      throw new Error(error.message);
    }
    id = row.id;
    return {};
  });
  if (result.problem) return result;
  redirect(`/classes/${id}`);
}

export async function deleteClass(classId: string): Promise<Result> {
  const result = await attempt(async () => {
    const owned = await findClass(classId);
    if (!owned) return { problem: "gone" };
    must(await db().from("classes").delete().eq("id", owned.id));
    return {};
  });
  if (result.problem) return result;
  revalidatePath("/classes");
  redirect("/classes");
}

export async function addStudents(classId: string, raw: string): Promise<Result> {
  return attempt(async () => {
    const owned = await findClass(classId);
    if (!owned) return { problem: "gone" };
    const current = await listStudents(owned.id);
    const names = typeof raw === "string" ? parseNames(raw, current.map((s) => s.name)) : [];
    if (!names.length) return { problem: "students" };
    if (current.length + names.length > MAX_STUDENTS) return { problem: "tooMany" };
    must(await db().from("students").insert(names.map((n, i) => ({ class_id: owned.id, name: n, position: 1000 + current.length + i }))));
    refreshClass(owned.id);
    return {};
  });
}

export async function renameStudent(classId: string, studentId: string, newName: string): Promise<Result> {
  return attempt(async () => {
    const owned = await findClass(classId);
    const name = text(newName, 60);
    if (!owned || !isId(studentId)) return { problem: "gone" };
    if (!name) return { problem: "name" };
    const others = (await listStudents(owned.id)).filter((s) => s.id !== studentId);
    if (others.some((s) => s.name.toLocaleLowerCase("id") === name.toLocaleLowerCase("id"))) return { problem: "duplicate" };
    must(await db().from("students").update({ name }).eq("id", studentId).eq("class_id", owned.id));
    refreshClass(owned.id);
    return {};
  });
}

export async function removeStudent(classId: string, studentId: string): Promise<Result> {
  return attempt(async () => {
    const owned = await findClass(classId);
    if (!owned || !isId(studentId)) return { problem: "gone" };
    must(await db().from("students").delete().eq("id", studentId).eq("class_id", owned.id));
    refreshClass(owned.id);
    return {};
  });
}

export async function createQuiz(input: { classId: string; chapterId: string | null; customChapter: string; skillIds: string[] }): Promise<Result> {
  let path = "";
  const result = await attempt(async () => {
    const owned = await findClass(input.classId);
    if (!owned) return { problem: "gone" };
    const custom = text(input.customChapter, 120);
    const chapter = getMap(owned.grade)?.chapters.find((c) => c.id === input.chapterId);
    if (input.chapterId ? !chapter : !custom) return { problem: "chapter" };
    const ready = readySkillIds(owned.grade);
    const skills = Array.isArray(input.skillIds) ? [...new Set(input.skillIds)] : [];
    if (skills.length < 1 || skills.length > 4 || skills.some((s) => !ready.includes(s))) return { problem: "skills" };
    const row = must(
      await db()
        .from("quizzes")
        .insert({
          class_id: owned.id,
          code: newQuizCode(),
          chapter_id: chapter?.id ?? null,
          custom_chapter: chapter ? null : custom,
          skill_ids: skills,
          question_ids: pickQuestionIds(skills),
        })
        .select("id")
        .single(),
    ) as { id: string };
    refreshClass(owned.id);
    path = `/classes/${owned.id}/quizzes/${row.id}/share`;
    return {};
  });
  if (result.problem) return result;
  redirect(path);
}

export async function setQuizOpen(classId: string, quizId: string, isOpen: boolean): Promise<Result> {
  return attempt(async () => {
    const owned = await findClass(classId);
    if (!owned || !isId(quizId)) return { problem: "gone" };
    must(await db().from("quizzes").update({ is_open: isOpen === true }).eq("id", quizId).eq("class_id", owned.id));
    refreshClass(owned.id);
    return {};
  });
}

/** Titik mulai pilihan guru saat dua dasar berdekatan; null untuk memilih ulang. */
export async function setStartSkill(classId: string, quizId: string, skill: string | null): Promise<Result> {
  return attempt(async () => {
    const owned = await findClass(classId);
    if (!owned || !isId(quizId)) return { problem: "gone" };
    const quiz = must(await db().from("quizzes").select("skill_ids").eq("id", quizId).eq("class_id", owned.id).maybeSingle()) as { skill_ids: string[] } | null;
    if (!quiz) return { problem: "gone" };
    if (skill !== null && !quiz.skill_ids.includes(skill)) return { problem: "skills" };
    must(await db().from("quizzes").update({ start_skill: skill }).eq("id", quizId));
    refreshClass(owned.id);
    return {};
  });
}

export async function deleteQuiz(classId: string, quizId: string): Promise<Result> {
  const result = await attempt(async () => {
    const owned = await findClass(classId);
    if (!owned || !isId(quizId)) return { problem: "gone" };
    must(await db().from("quizzes").delete().eq("id", quizId).eq("class_id", owned.id));
    refreshClass(owned.id);
    return {};
  });
  if (result.problem) return result;
  redirect(`/classes/${classId}`);
}

/** Siswa baru bisa membuka lembar jembatan setelah guru membagikannya. */
export async function setBridgeOpen(classId: string, quizId: string, isOpen: boolean): Promise<Result> {
  return attempt(async () => {
    const owned = await findClass(classId);
    if (!owned || !isId(quizId)) return { problem: "gone" };
    must(await db().from("quizzes").update({ bridge_open: isOpen === true }).eq("id", quizId).eq("class_id", owned.id));
    refreshClass(owned.id);
    return {};
  });
}

/** Menyimpan lembar jembatan yang diubah guru; null untuk kembali ke isi asli. */
export async function saveSheet(classId: string, quizId: string, skill: string, draft: unknown): Promise<Result> {
  return attempt(async () => {
    const owned = await findClass(classId);
    if (!owned || !isId(quizId)) return { problem: "gone" };
    const quiz = must(await db().from("quizzes").select("chapter_id, skill_ids").eq("id", quizId).eq("class_id", owned.id).maybeSingle()) as
      | { chapter_id: string | null; skill_ids: string[] }
      | null;
    const item = quiz?.skill_ids.includes(skill) ? getBridge(skill, quiz.chapter_id) : undefined;
    if (!item) return { problem: "gone" };
    if (draft === null) must(await db().from("bridge_edits").delete().eq("quiz_id", quizId).eq("skill_id", skill));
    else {
      const edit = (await listBridgeEdits(quizId)).find((e) => e.skill_id === skill);
      const content = cleanSheet(draft, edit?.content ?? originalSheet(item));
      if (!content) return { problem: "sheet" };
      must(
        await db().from("bridge_edits").upsert({ quiz_id: quizId, skill_id: skill, content, updated_at: new Date().toISOString() }, { onConflict: "quiz_id,skill_id" }),
      );
    }
    refreshClass(owned.id);
    return {};
  });
}

/** Menghapus pengerjaan lembar jembatan terakhir satu siswa agar bisa dibuka lagi. */
export async function resetSheet(classId: string, quizId: string, studentId: string): Promise<Result> {
  return attempt(async () => {
    const owned = await findClass(classId);
    if (!owned || !isId(quizId) || !isId(studentId)) return { problem: "gone" };
    const quiz = must(await db().from("quizzes").select("id").eq("id", quizId).eq("class_id", owned.id).maybeSingle());
    const last = quiz ? (await listBridgeAttempts(quizId, studentId)).at(-1) : undefined;
    if (!last) return { problem: "gone" };
    must(await db().from("bridge_attempts").delete().eq("id", last.id));
    refreshClass(owned.id);
    return {};
  });
}

/** Menghapus kuis dan jembatan satu siswa agar bisa memilih namanya dan mengerjakan lagi. */
export async function resetAttempt(classId: string, quizId: string, studentId: string): Promise<Result> {
  return attempt(async () => {
    const owned = await findClass(classId);
    if (!owned || !isId(quizId) || !isId(studentId)) return { problem: "gone" };
    const quiz = must(await db().from("quizzes").select("id").eq("id", quizId).eq("class_id", owned.id).maybeSingle());
    if (!quiz) return { problem: "gone" };
    // Lembar jembatannya ikut dihapus karena titik mulainya bisa berubah.
    must(await db().from("bridge_attempts").delete().eq("quiz_id", quizId).eq("student_id", studentId));
    must(await db().from("quiz_attempts").delete().eq("quiz_id", quizId).eq("student_id", studentId));
    refreshClass(owned.id);
    return {};
  });
}
