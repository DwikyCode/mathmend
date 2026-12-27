"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { teacherAccess } from "@/lib/auth";
import { cleanSheet, originalSheet } from "@/lib/bridge";
import { getBridge, getMap, getQuestions, GRADES_READY, pickQuestionIds, readySkillIds } from "@/lib/content";
import { isId, listAttempts, listBridgeAttempts, listBridgeEdits, listStudents, ownClass, requireQuiz } from "@/lib/data";
import { photoAnswers } from "@/lib/features";
import { demoPractice } from "@/lib/demo";
import { isExample } from "@/lib/demo-guide";
import { openDemoClass } from "@/lib/demo-open";
import { demoStore, newDemo } from "@/lib/demo-store";
import { ensureTeacherHash, newQuizCode } from "@/lib/device";
import { cleanPaper } from "@/lib/paper";
import { keepAnswers, recordAnswers, scoreAnswers } from "@/lib/scoring";
import { MAX_STUDENTS, parseNames } from "@/lib/names";
import { db, must } from "@/lib/supabase";

/** Kode masalah; kalimatnya ada di messages/site.*.json bagian "errors". */
export type Problem = "name" | "grade" | "students" | "tooMany" | "duplicate" | "chapter" | "skills" | "sheet" | "paper" | "paperLink" | "photoLink" | "gone" | "signin" | "server";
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
    const found = await teacherAccess();
    if (!found) return { problem: "signin" };
    const { me, via } = found;
    const row = must(await via.from("classes").insert({ name, grade: input.grade, owner_id: me.user_id }).select("id").single()) as { id: string };
    const { error } = await via.from("students").insert(names.map((n, position) => ({ class_id: row.id, name: n, position })));
    if (error) {
      await via.from("classes").delete().eq("id", row.id);
      throw new Error(error.message);
    }
    id = row.id;
    return {};
  });
  if (result.problem) return result;
  // Kelas baru belum punya kuis, jadi guru langsung memilih bab.
  redirect(`/classes/${id}/new-quiz`);
}

/**
 * Membuka kelas contoh. Setiap pengunjung mendapat salinannya sendiri, jadi perubahannya
 * tidak terlihat oleh pengunjung lain. Demo yang belum selesai dilanjutkan; yang sudah selesai,
 * atau isian `fresh`, mengganti salinan lama dengan yang baru.
 */
export async function openDemo(_: Result, form: FormData): Promise<Result> {
  let path = "";
  const result = await attempt(async () => {
    path = await openDemoClass({ store: demoStore, owner: await ensureTeacherHash(), fresh: form.get("fresh") === "1", make: newDemo, later: after });
    return {};
  });
  if (result.problem) return result;
  revalidatePath("/classes");
  redirect(path);
}

export async function deleteClass(classId: string): Promise<Result> {
  let sample = false;
  const result = await attempt(async () => {
    const owned = await ownClass(classId);
    if (!owned) return { problem: "gone" };
    sample = owned.is_sample;
    must(await owned.via.from("classes").delete().eq("id", owned.id));
    return {};
  });
  if (result.problem) return result;
  revalidatePath("/classes");
  // Pengunjung demo belum tentu punya akun, jadi tidak dibawa ke Kelas saya.
  redirect(sample ? "/" : "/classes");
}

export async function addStudents(classId: string, raw: string): Promise<Result> {
  return attempt(async () => {
    const owned = await ownClass(classId);
    if (!owned) return { problem: "gone" };
    const current = await listStudents(owned.id, owned.via);
    const names = typeof raw === "string" ? parseNames(raw, current.map((s) => s.name)) : [];
    if (!names.length) return { problem: "students" };
    if (current.length + names.length > MAX_STUDENTS) return { problem: "tooMany" };
    must(await owned.via.from("students").insert(names.map((n, i) => ({ class_id: owned.id, name: n, position: 1000 + current.length + i }))));
    refreshClass(owned.id);
    return {};
  });
}

export async function renameStudent(classId: string, studentId: string, newName: string): Promise<Result> {
  return attempt(async () => {
    const owned = await ownClass(classId);
    const name = text(newName, 60);
    if (!owned || !isId(studentId)) return { problem: "gone" };
    if (!name) return { problem: "name" };
    const others = (await listStudents(owned.id, owned.via)).filter((s) => s.id !== studentId);
    if (others.some((s) => s.name.toLocaleLowerCase("id") === name.toLocaleLowerCase("id"))) return { problem: "duplicate" };
    must(await owned.via.from("students").update({ name }).eq("id", studentId).eq("class_id", owned.id));
    refreshClass(owned.id);
    return {};
  });
}

export async function removeStudent(classId: string, studentId: string): Promise<Result> {
  return attempt(async () => {
    const owned = await ownClass(classId);
    if (!owned || !isId(studentId)) return { problem: "gone" };
    must(await owned.via.from("students").delete().eq("id", studentId).eq("class_id", owned.id));
    refreshClass(owned.id);
    return {};
  });
}

export async function createQuiz(input: { classId: string; chapterId: string | null; customChapter: string; skillIds: string[] }): Promise<Result> {
  let path = "";
  const result = await attempt(async () => {
    const owned = await ownClass(input.classId);
    if (!owned) return { problem: "gone" };
    const custom = text(input.customChapter, 120);
    const chapter = getMap(owned.grade)?.chapters.find((c) => c.id === input.chapterId);
    if (input.chapterId ? !chapter : !custom) return { problem: "chapter" };
    const ready = readySkillIds(owned.grade);
    const skills = Array.isArray(input.skillIds) ? [...new Set(input.skillIds)] : [];
    if (skills.length < 1 || skills.length > 4 || skills.some((s) => !ready.includes(s))) return { problem: "skills" };
    const row = must(
      await owned.via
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
    const owned = await ownClass(classId);
    if (!owned || !isId(quizId)) return { problem: "gone" };
    must(await owned.via.from("quizzes").update({ is_open: isOpen === true }).eq("id", quizId).eq("class_id", owned.id));
    refreshClass(owned.id);
    return {};
  });
}

/** Titik mulai pilihan guru, untuk dasar yang hasilnya berdekatan. */
export async function setStartSkill(classId: string, quizId: string, skill: string): Promise<Result> {
  return attempt(async () => {
    const owned = await ownClass(classId);
    if (!owned || !isId(quizId)) return { problem: "gone" };
    const quiz = must(await owned.via.from("quizzes").select("skill_ids").eq("id", quizId).eq("class_id", owned.id).maybeSingle()) as { skill_ids: string[] } | null;
    if (!quiz) return { problem: "gone" };
    if (!quiz.skill_ids.includes(skill)) return { problem: "skills" };
    must(await owned.via.from("quizzes").update({ start_skill: skill }).eq("id", quizId));
    refreshClass(owned.id);
    return {};
  });
}

export async function deleteQuiz(classId: string, quizId: string): Promise<Result> {
  const result = await attempt(async () => {
    const owned = await ownClass(classId);
    if (!owned || !isId(quizId)) return { problem: "gone" };
    must(await owned.via.from("quizzes").delete().eq("id", quizId).eq("class_id", owned.id));
    refreshClass(owned.id);
    return {};
  });
  if (result.problem) return result;
  redirect(`/classes/${classId}`);
}

/**
 * Nilai dari kertas. Ditulis lewat server, karena di database guru sengaja tidak diberi izin menulis jawaban siswa.
 * Izinnya diperiksa dulu: kelas dan kuisnya dibaca dengan akses guru itu sendiri. Jawaban yang masuk lewat link tidak pernah ditimpa.
 */
export async function savePaper(classId: string, quizId: string, sent: unknown): Promise<Result> {
  const result = await attempt(async () => {
    const owned = await ownClass(classId);
    if (!owned || !isId(quizId)) return { problem: "gone" };
    const quiz = must(await owned.via.from("quizzes").select("skill_ids, question_ids").eq("id", quizId).eq("class_id", owned.id).maybeSingle()) as { skill_ids: string[]; question_ids: string[] } | null;
    if (!quiz) return { problem: "gone" };
    const [students, attempts] = await Promise.all([listStudents(owned.id, owned.via), listAttempts(quizId, undefined, owned.via)]);
    const rows = cleanPaper(sent, quiz.skill_ids, quiz.question_ids.length / quiz.skill_ids.length, students.map((s) => s.id));
    if (!rows?.length) return { problem: "paper" };

    const before = new Map(attempts.map((a) => [a.student_id, a]));
    const now = new Date().toISOString();
    const table = () => db().from("quiz_attempts");
    const fresh = rows.filter((r) => !before.has(r.student_id));
    const changed = rows.filter((r) => {
      const old = before.get(r.student_id);
      return old?.source === "paper" && quiz.skill_ids.some((s) => old.correct_by_skill?.[s] !== r.correct_by_skill[s]);
    });
    // Siswa yang baru saja mulai lewat link dilewati, bukan ditimpa.
    const added = fresh.length
      ? (must(await table().upsert(
          fresh.map((r) => ({ ...r, quiz_id: quizId, source: "paper", blank_count: 0, started_at: now, saved_at: now, submitted_at: now })),
          { onConflict: "quiz_id,student_id", ignoreDuplicates: true },
        ).select("student_id")) as unknown[])
      : [];
    const updates = await Promise.all(changed.map(({ student_id, ...score }) =>
      // Jumlah yang diketik menggantikan jawaban dari foto, supaya keduanya tidak bertentangan.
      table().update({ ...score, answers: {}, blank_count: 0, saved_at: now }).eq("quiz_id", quizId).eq("student_id", student_id).eq("source", "paper")));
    updates.forEach(must);
    refreshClass(owned.id);
    const viaLink = rows.some((r) => before.get(r.student_id)?.source === "link");
    return viaLink || added.length < fresh.length ? { problem: "paperLink" } : {};
  });
  if (result.problem) return result;
  redirect(`/classes/${classId}/quizzes/${quizId}`);
}

/**
 * Jawaban satu siswa yang dibaca dari foto dan sudah dicek guru: huruf untuk setiap nomor, "" kalau kosong.
 * Fotonya tidak pernah sampai ke sini. Dinilai di server dengan kunci versi A, karena kertasnya selalu versi A.
 */
export async function savePhoto(classId: string, quizId: string, studentId: string, letters: string[]): Promise<Result & { correct?: number }> {
  let correct = 0;
  const result = await attempt(async () => {
    if (!photoAnswers()) return { problem: "gone" };
    const owned = await ownClass(classId);
    if (!owned || !isId(quizId) || !isId(studentId)) return { problem: "gone" };
    const quiz = must(await owned.via.from("quizzes").select("question_ids").eq("id", quizId).eq("class_id", owned.id).maybeSingle()) as { question_ids: string[] } | null;
    const [students, [before]] = await Promise.all([listStudents(owned.id, owned.via), listAttempts(quizId, studentId, owned.via)]);
    if (!quiz || !students.some((s) => s.id === studentId)) return { problem: "gone" };
    const questions = getQuestions(quiz.question_ids);
    if (!Array.isArray(letters) || questions.length !== quiz.question_ids.length || letters.length !== questions.length || letters.some((l) => !["", "a", "b", "c", "d"].includes(l))) return { problem: "paper" };
    if (before?.source === "link") return { problem: "photoLink" };
    const answers = keepAnswers(questions, Object.fromEntries(questions.map((q, i) => [q.id, letters[i]])));
    const score = scoreAnswers(questions, answers);
    const now = new Date().toISOString();
    const row = { answers: recordAnswers(questions, answers), correct_by_skill: score.correctBySkill, total_correct: score.total, blank_count: score.blank, saved_at: now };
    const table = () => db().from("quiz_attempts");
    // Siswa yang baru saja mulai lewat link tidak ditimpa.
    const saved = must(before
      ? await table().update(row).eq("id", before.id).eq("source", "paper").select("id")
      : await table().upsert({ ...row, quiz_id: quizId, student_id: studentId, source: "paper", started_at: now, submitted_at: now }, { onConflict: "quiz_id,student_id", ignoreDuplicates: true }).select("id")) as unknown[];
    if (!saved.length) return { problem: "photoLink" };
    correct = score.total;
    refreshClass(owned.id);
    return {};
  });
  return result.problem ? result : { correct };
}

/** Siswa contoh langsung mengerjakan latihannya, sekali saja, saat pengunjung demo membagikannya. */
async function fillDemoPractice(classId: string, quizId: string) {
  const [quiz, students, attempts, opened] = await Promise.all([requireQuiz(classId, quizId), listStudents(classId), listAttempts(quizId), listBridgeAttempts(quizId)]);
  // Kuis yang dibuat pengunjung sendiri tidak diisi jawaban karangan.
  if (opened.length || !isExample(attempts)) return;
  const rows = demoPractice(quiz, students, attempts, new Date());
  if (rows.length) must(await db().from("bridge_attempts").insert(rows.map((b) => ({ ...b, quiz_id: quizId }))));
}

/** Siswa baru bisa membuka lembar jembatan setelah guru membagikannya. */
export async function setBridgeOpen(classId: string, quizId: string, isOpen: boolean): Promise<Result> {
  return attempt(async () => {
    const owned = await ownClass(classId);
    if (!owned || !isId(quizId)) return { problem: "gone" };
    if (owned.is_sample && isOpen === true) await fillDemoPractice(owned.id, quizId);
    must(await owned.via.from("quizzes").update({ bridge_open: isOpen === true }).eq("id", quizId).eq("class_id", owned.id));
    refreshClass(owned.id);
    return {};
  });
}

/** Menyimpan lembar jembatan yang diubah guru; null untuk kembali ke isi asli. */
export async function saveSheet(classId: string, quizId: string, skill: string, draft: unknown): Promise<Result> {
  return attempt(async () => {
    const owned = await ownClass(classId);
    if (!owned || !isId(quizId)) return { problem: "gone" };
    const quiz = must(await owned.via.from("quizzes").select("chapter_id, skill_ids").eq("id", quizId).eq("class_id", owned.id).maybeSingle()) as
      | { chapter_id: string | null; skill_ids: string[] }
      | null;
    const item = quiz?.skill_ids.includes(skill) ? getBridge(skill, quiz.chapter_id) : undefined;
    if (!item) return { problem: "gone" };
    if (draft === null) must(await owned.via.from("bridge_edits").delete().eq("quiz_id", quizId).eq("skill_id", skill));
    else {
      const edit = (await listBridgeEdits(quizId, owned.via)).find((e) => e.skill_id === skill);
      const content = cleanSheet(draft, edit?.content ?? originalSheet(item));
      if (!content) return { problem: "sheet" };
      must(
        await owned.via.from("bridge_edits").upsert({ quiz_id: quizId, skill_id: skill, content, updated_at: new Date().toISOString() }, { onConflict: "quiz_id,skill_id" }),
      );
    }
    refreshClass(owned.id);
    return {};
  });
}

/** Menghapus pengerjaan lembar jembatan terakhir satu siswa agar bisa dibuka lagi. */
export async function resetSheet(classId: string, quizId: string, studentId: string): Promise<Result> {
  return attempt(async () => {
    const owned = await ownClass(classId);
    if (!owned || !isId(quizId) || !isId(studentId)) return { problem: "gone" };
    const quiz = must(await owned.via.from("quizzes").select("id").eq("id", quizId).eq("class_id", owned.id).maybeSingle());
    const last = quiz ? (await listBridgeAttempts(quizId, studentId, owned.via)).at(-1) : undefined;
    if (!last) return { problem: "gone" };
    must(await owned.via.from("bridge_attempts").delete().eq("id", last.id));
    refreshClass(owned.id);
    return {};
  });
}

/** Menghapus kuis dan jembatan satu siswa agar bisa memilih namanya dan mengerjakan lagi. */
export async function resetAttempt(classId: string, quizId: string, studentId: string): Promise<Result> {
  return attempt(async () => {
    const owned = await ownClass(classId);
    if (!owned || !isId(quizId) || !isId(studentId)) return { problem: "gone" };
    const quiz = must(await owned.via.from("quizzes").select("id").eq("id", quizId).eq("class_id", owned.id).maybeSingle());
    if (!quiz) return { problem: "gone" };
    // Lembar jembatannya ikut dihapus karena titik mulainya bisa berubah.
    must(await owned.via.from("bridge_attempts").delete().eq("quiz_id", quizId).eq("student_id", studentId));
    must(await owned.via.from("quiz_attempts").delete().eq("quiz_id", quizId).eq("student_id", studentId));
    refreshClass(owned.id);
    return {};
  });
}
