// Menyimpan jawaban siswa. Permintaan yang sama boleh dikirim berulang (aman saat koneksi putus).
import { getQuestions } from "@/lib/content";
import { isId, quizByCode } from "@/lib/data";
import { hashKey } from "@/lib/device";
import { scoreAnswers } from "@/lib/scoring";
import { db, must } from "@/lib/supabase";
import type { Answers } from "@/lib/types";

export type SaveReply = { ok: true; finished: boolean } | { ok: false; reason: "gone" | "closed" | "taken" | "invalid" | "server" };

const reply = (body: SaveReply, status: number) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const raw = await request.text();
    if (raw.length > 10_000) return reply({ ok: false, reason: "invalid" }, 413);
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(raw) ?? {};
    } catch {
      return reply({ ok: false, reason: "invalid" }, 400);
    }
    const { studentId, key, left, finish } = body;
    if (!isId(studentId) || typeof key !== "string" || !/^[0-9a-f]{32}$/.test(key)) return reply({ ok: false, reason: "invalid" }, 400);

    const quiz = await quizByCode((await params).code);
    if (!quiz) return reply({ ok: false, reason: "gone" }, 404);

    const questions = getQuestions(quiz.question_ids);
    const given = (body.answers ?? {}) as Record<string, unknown>;
    const answers: Answers = {};
    for (const q of questions) {
      const picked = given[q.id];
      if (q.options?.some((o) => o.id === picked)) answers[q.id] = picked as string;
    }

    const owner = hashKey(key);
    const now = new Date().toISOString();
    const table = () => db().from("quiz_attempts");
    const find = async () =>
      must(await table().select("id, device_key_hash, submitted_at").eq("quiz_id", quiz.id).eq("student_id", studentId).maybeSingle()) as
        | { id: string; device_key_hash: string | null; submitted_at: string | null }
        | null;

    let row = await find();
    if (!row) {
      if (!quiz.is_open) return reply({ ok: false, reason: "closed" }, 403);
      const student = must(await db().from("students").select("id").eq("id", studentId).eq("class_id", quiz.class_id).maybeSingle());
      if (!student) return reply({ ok: false, reason: "gone" }, 404);
      const { error } = await table().insert({ quiz_id: quiz.id, student_id: studentId, device_key_hash: owner });
      // 23505: perangkat lain memilih nama yang sama pada saat bersamaan.
      if (error && error.code !== "23505") throw new Error(error.message);
      row = await find();
    }
    if (!row) return reply({ ok: false, reason: "gone" }, 404);
    if (row.device_key_hash !== owner) return reply({ ok: false, reason: "taken" }, 409);
    if (row.submitted_at) return reply({ ok: true, finished: true }, 200);

    const score = scoreAnswers(questions, answers);
    must(
      await table()
        .update({
          answers,
          left_page_count: Number.isInteger(left) ? Math.min(Math.max(left as number, 0), 999) : 0,
          saved_at: now,
          ...(finish === true && {
            submitted_at: now,
            correct_by_skill: score.correctBySkill,
            total_correct: score.total,
            blank_count: score.blank,
          }),
        })
        .eq("id", row.id)
        .is("submitted_at", null),
    );
    return reply({ ok: true, finished: finish === true }, 200);
  } catch (e) {
    console.error(e);
    return reply({ ok: false, reason: "server" }, 500);
  }
}
