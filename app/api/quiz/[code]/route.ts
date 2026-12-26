// Menyimpan jawaban siswa. Permintaan yang sama boleh dikirim berulang (aman saat koneksi putus).
import { getVersions } from "@/lib/content";
import { quizByCode } from "@/lib/data";
import { hashKey } from "@/lib/device";
import { keepAnswers, recordAnswers, scoreAnswers } from "@/lib/scoring";
import { readStudent, reply } from "@/lib/student-request";
import { db, must } from "@/lib/supabase";
import { versionsFor } from "@/lib/versions";

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  try {
    const sent = await readStudent(request);
    if (!sent) return reply({ ok: false, reason: "invalid" }, 400);
    const { studentId, key, body } = sent;
    const { left, finish } = body;

    const quiz = await quizByCode((await params).code);
    if (!quiz) return reply({ ok: false, reason: "gone" }, 404);
    // Akun gurunya nonaktif: tidak ada yang disimpan atau diubah. HP siswa menyimpan jawabannya dan mencoba lagi.
    if (quiz.paused) return reply({ ok: false, reason: "paused" }, 403);

    const questions = versionsFor(quiz.code, studentId, getVersions(quiz.question_ids));
    const answers = keepAnswers(questions, body.answers);

    const owner = hashKey(key);
    const now = new Date().toISOString();
    const table = () => db().from("quiz_attempts");
    const find = async () =>
      must(await table().select("id, device_key_hash, submitted_at").eq("quiz_id", quiz.id).eq("student_id", studentId).maybeSingle()) as
        | { id: string; device_key_hash: string | null; submitted_at: string | null }
        | null;

    let row = await find();
    if (!row) {
      // Kuis sudah ditutup tetapi lembar latihannya sudah dibagikan: siswa langsung ke lembar latihan.
      if (!quiz.is_open) return quiz.bridge_open ? reply({ ok: true, finished: true }, 200) : reply({ ok: false, reason: "closed" }, 403);
      const student = must(await db().from("students").select("id").eq("id", studentId).eq("class_id", quiz.class_id).maybeSingle());
      if (!student) return reply({ ok: false, reason: "gone" }, 404);
      const { error } = await table().insert({ quiz_id: quiz.id, student_id: studentId, device_key_hash: owner });
      // 23505: perangkat lain memilih nama yang sama pada saat bersamaan.
      if (error && error.code !== "23505") throw new Error(error.message);
      row = await find();
    }
    if (!row) return reply({ ok: false, reason: "gone" }, 404);
    if (row.device_key_hash !== owner) {
      // Kuisnya sudah selesai di HP lain: tidak perlu mengulang, dan latihannya bisa dilanjutkan di sini.
      return row.submitted_at ? reply({ ok: true, finished: true }, 200) : reply({ ok: false, reason: "taken" }, 409);
    }
    if (row.submitted_at) return reply({ ok: true, finished: true }, 200);

    const score = scoreAnswers(questions, answers);
    must(
      await table()
        .update({
          answers: recordAnswers(questions, answers),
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
