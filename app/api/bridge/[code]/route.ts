// Membuka lembar jembatan untuk siswa dan menyimpan jawaban soal ceknya. Lembarnya ditentukan server dari hasil kuis.
// Dengan `peek`, hanya memberi tahu apa yang menunggu siswa ini, tanpa membuka apa pun.
import { getChecks } from "@/lib/content";
import { listAttempts, listBridgeAttempts, listStudents, quizByCode } from "@/lib/data";
import { hashKey } from "@/lib/device";
import { studentNote } from "@/lib/note";
import { classResult } from "@/lib/results";
import { keepAnswers, scoreAnswers } from "@/lib/scoring";
import { studentSheets } from "@/lib/sheets";
import { openingFor } from "@/lib/stage";
import { readStudent, reply } from "@/lib/student-request";
import { db, must } from "@/lib/supabase";

type Context = { params: Promise<{ code: string }> };

/** HP siswa menanyakan sesekali apakah lembar latihan sudah dibagikan. Tidak menerima atau mengirim nama siswa. */
export async function GET(_request: Request, { params }: Context) {
  try {
    const quiz = await quizByCode((await params).code);
    if (quiz?.paused) return Response.json({ sheets: null, paused: true }, { headers: { "Cache-Control": "no-store" } });
    const sheets = quiz && (await studentSheets(quiz));
    return Response.json({ sheets }, { status: quiz ? 200 : 404, headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error(e);
    return Response.json({ sheets: null }, { status: 500 });
  }
}

export async function POST(request: Request, { params }: Context) {
  try {
    const sent = await readStudent(request);
    if (!sent) return reply({ ok: false, reason: "invalid" }, 400);
    const { studentId, key, body } = sent;
    const quiz = await quizByCode((await params).code);
    if (!quiz) return reply({ ok: false, reason: "gone" }, 404);
    // Akun gurunya nonaktif: tidak ada yang disimpan atau diubah. HP siswa menyimpan jawabannya dan mencoba lagi.
    if (quiz.paused) return reply({ ok: false, reason: "paused" }, 403);

    const owner = hashKey(key);
    // Lembar yang disebut HP siswa, atau yang belum selesai.
    const find = async () => {
      const mine = await listBridgeAttempts(quiz.id, studentId);
      return { mine, row: mine.find((a) => a.skill_id === body.skill) ?? mine.find((a) => !a.submitted_at) };
    };
    let { mine, row } = await find();
    const peek = body.peek === true;
    /** Lembarnya baru dibuat sekarang. Kalau HP siswa sudah menyebut lembar ini, guru baru saja menghapus pengerjaan lamanya. */
    let created = false;
    if (peek && row && !row.submitted_at) return reply({ ok: true, finished: false, skill: row.skill_id }, 200);
    if (!row) {
      if (!quiz.bridge_open && !peek) return reply({ ok: false, reason: "closed" }, 403);
      const [students, attempts] = await Promise.all([listStudents(quiz.class_id), listAttempts(quiz.id)]);
      const me = classResult(quiz, students, attempts, mine).rows.find((r) => r.id === studentId);
      if (!me) return reply({ ok: false, reason: "gone" }, 404);
      const last = mine.at(-1);
      const next = openingFor(me, quiz.is_open, last?.device_key_hash === owner);
      if ("stop" in next) {
        if (next.stop === "finished") return reply({ ok: true, finished: true, skill: last!.skill_id }, 200);
        return reply({ ok: false, reason: next.stop }, next.stop === "none" ? 404 : 409);
      }
      if (!quiz.bridge_open) return reply({ ok: false, reason: "closed" }, 403);
      if (peek) return reply({ ok: true, finished: false, skill: next.open }, 200);
      const { error } = await db().from("bridge_attempts").insert({ quiz_id: quiz.id, student_id: studentId, skill_id: next.open, device_key_hash: owner });
      // 23505: perangkat lain memilih nama yang sama pada saat bersamaan.
      if (error && error.code !== "23505") throw new Error(error.message);
      created = !error;
      ({ row } = await find());
    }
    if (!row) return reply({ ok: false, reason: "gone" }, 404);
    if (row.device_key_hash !== owner) return reply({ ok: false, reason: "taken" }, 409);
    if (row.submitted_at) return reply({ ok: true, finished: true, skill: row.skill_id }, 200);

    const questions = getChecks(row.skill_id, quiz.chapter_id);
    const answers = created ? {} : keepAnswers(questions, body.answers);
    // Selesai hanya berlaku untuk lembar yang sedang terbuka di HP siswa.
    const finish = !created && body.finish === true && body.skill === row.skill_id && questions.length > 0;
    const now = new Date().toISOString();
    must(
      await db()
        .from("bridge_attempts")
        .update({
          answers, saved_at: now,
          ...(finish && { submitted_at: now, correct: scoreAnswers(questions, answers).total, question_count: questions.length }),
        })
        .eq("id", row.id)
        .is("submitted_at", null),
    );
    // Lembarnya baru dibuka di HP ini: sertakan penjelasan dari jawaban siswa ini sendiri. HP menyimpannya, jadi cukup dikirim sekali.
    const opening = created || body.skill !== row.skill_id;
    const [paper] = opening ? await listAttempts(quiz.id, studentId) : [];
    const note = paper?.submitted_at ? studentNote(quiz, paper.answers, row.skill_id) : null;
    return reply({ ok: true, finished: finish, skill: row.skill_id, ...(opening && { note, created }) }, 200);
  } catch (e) {
    console.error(e);
    return reply({ ok: false, reason: "server" }, 500);
  }
}
