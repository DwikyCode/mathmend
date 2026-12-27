import "server-only";
import { randomUUID } from "node:crypto";
import { buildDemo, DEMO_GRADE } from "@/lib/demo";
import { demoFinished } from "@/lib/demo-guide";
import { Unreachable, type DemoStore, type NewDemo } from "@/lib/demo-open";
import { newQuizCode } from "@/lib/device";
import { db, must } from "@/lib/supabase";

/** Salinan kelas contoh yang lebih lama dari ini dihapus otomatis. */
const SAMPLE_DAYS = 7;
/** Satu permintaan ke database paling lama selama ini. */
const limit = () => AbortSignal.timeout(12_000);

type Reply<T> = { data: T | null; error: { code?: string; message: string } | null; status: number };
/** Status 0 berarti tidak tersambung atau terlalu lama; 502 ke atas berarti layanannya sedang terganggu. */
function reached<T>(reply: Reply<T>): T {
  if (reply.error && (reply.status === 0 || reply.status >= 502)) throw new Unreachable(reply.error.message);
  return must(reply);
}

type Mine = { id: string; quizzes: { id: string; created_at: string; bridge_open: boolean; bridge_attempts: Parameters<typeof demoFinished>[1] }[] };

export const demoStore: DemoStore = {
  async find(owner) {
    const mine = reached(
      await db().from("classes").select("id, quizzes(id, created_at, bridge_open, bridge_attempts(student_id, device_key_hash, submitted_at))")
        .eq("is_sample", true).eq("device_key_hash", owner).order("created_at", { ascending: false }).limit(1).retry(false).abortSignal(limit()),
    ) as unknown as Mine[];
    // Kuis contoh adalah yang paling lama; pengunjung bisa saja sudah menambah kuis lain.
    const quiz = mine[0]?.quizzes.sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
    return quiz && !demoFinished(quiz.bridge_open, quiz.bridge_attempts) ? `/classes/${mine[0].id}/quizzes/${quiz.id}` : null;
  },
  async put(table, rows) {
    const onConflict = table === "quiz_attempts" ? "quiz_id,student_id" : "id";
    reached(await db().from(table).upsert(rows, { onConflict, ignoreDuplicates: true }).abortSignal(limit()));
  },
  async show(classId, owner) {
    reached(await db().from("classes").update({ device_key_hash: owner }).eq("id", classId).abortSignal(limit()));
  },
  async drop(classId, hidden) {
    reached(await db().from("classes").delete().eq("id", classId).eq("device_key_hash", hidden).abortSignal(limit()));
  },
  async clean(owner, before) {
    const old = () => db().from("classes").delete().eq("is_sample", true);
    // Yang lebih baru tidak disentuh, supaya dua tab yang membuka demo bersamaan tidak saling menghapus.
    reached(await old().eq("device_key_hash", owner).lt("created_at", before).abortSignal(limit()));
    reached(await old().lt("created_at", new Date(Date.now() - SAMPLE_DAYS * 86_400_000).toISOString()).abortSignal(limit()));
  },
};

export function newDemo(): NewDemo {
  const now = new Date();
  const demo = buildDemo(randomUUID, now, newQuizCode());
  const [classId, quizId, createdAt] = [randomUUID(), randomUUID(), now.toISOString()];
  return {
    classId, quizId, createdAt,
    room: { id: classId, name: "7A", grade: DEMO_GRADE, is_sample: true, created_at: createdAt },
    students: demo.students.map((s) => ({ ...s, class_id: classId })),
    quiz: { ...demo.quiz, id: quizId, class_id: classId },
    attempts: demo.attempts.map((a) => ({ ...a, quiz_id: quizId })),
  };
}
