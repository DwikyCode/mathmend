import { describe, expect, it } from "vitest";
import { getChecks, getVersions } from "@/lib/content";
import { buildDemo, demoPractice } from "@/lib/demo";
import { classInsight } from "@/lib/insight";
import { demoFinished, guideFor, isExample } from "@/lib/demo-guide";
import { canOpenSheet, canTakeQuiz, classResult, demoTask, doneWith, readersOf, stillWaiting } from "@/lib/results";
import { scoreAnswers } from "@/lib/scoring";
import { versionsFor } from "@/lib/versions";

let n = 0;
const now = new Date("2026-12-24T03:00:00Z");
/** Kelas demo setelah pengunjung membagikan latihannya. */
const build = (code: string) => {
  const made = buildDemo(() => `id-${n++}`, now, code);
  return { ...made, bridges: demoPractice(made.quiz, made.students, made.attempts, now) };
};
const demo = build("contoh01");
const start = classResult(demo.quiz, demo.students, demo.attempts);
const result = classResult(demo.quiz, demo.students, demo.attempts, demo.bridges);

describe("kelas contoh", () => {
  it("24 siswa dengan nama berbeda, memakai kuis Bab 4", () => {
    expect(demo.students).toHaveLength(24);
    expect(new Set(demo.students.map((s) => s.name)).size).toBe(24);
    expect(demo.quiz.chapter_id).toBe("g7-ch4");
    expect(demo.quiz.question_ids).toHaveLength(9);
  });

  it("hasilnya beragam: semua status, tingkat bantuan, tanda belum pasti, dan hasil cek ulang", () => {
    expect(result.counts).toEqual({ finished: 21, working: 1, none: 2 });
    expect(start.groups).toEqual({ help: 6, practice: 10, ready: 5, unfinished: 3 });
    expect(result.groups).toEqual({ help: 2, practice: 5, ready: 14, unfinished: 3 });
    expect(result.start).toEqual({ skill: "distributive-property", near: [] });
    expect(result.outcomes).toEqual({ ready: 9, other: 3, teacher: 2 });
    expect(new Set(result.rows.flatMap((r) => r.result?.doubts ?? []))).toEqual(new Set(["blank", "left", "slow"]));
    expect(new Set(result.rows.flatMap((r) => r.result?.start?.skill ?? []))).toEqual(new Set(demo.quiz.skill_ids));
    expect(result.rows.some((r) => r.sheets.some((s) => s.check === null))).toBe(true);
  });

  it("setelah dibagikan, siswa satu latihan terbagi menjadi yang sudah dan yang belum selesai, tanpa ada yang hilang", () => {
    const skill = "distributive-property";
    const names = (rows: typeof result.rows) => rows.map((r) => r.name).sort();
    const before = readersOf(start.rows, skill, true);
    expect([before.length, doneWith(start.rows, skill).length]).toEqual([13, 0]);
    const [done, left] = [doneWith(result.rows, skill), readersOf(result.rows, skill, true)];
    expect([done.length, names(left)]).toEqual([11, ["Maya", "Nanda"]]);
    expect(names([...done, ...left])).toEqual(names(before));
  });

  it("nilai yang tersimpan cocok dengan jawabannya", () => {
    for (const a of demo.attempts.filter((x) => x.submitted_at)) {
      const questions = versionsFor(demo.quiz.code, a.student_id, getVersions(demo.quiz.question_ids));
      expect(Object.keys(a.answers)).toEqual(expect.arrayContaining(questions.map((q) => q.id)));
      const score = scoreAnswers(questions, a.answers);
      expect([a.correct_by_skill, a.total_correct, a.blank_count]).toEqual([score.correctBySkill, score.total, score.blank]);
      expect(Date.parse(a.submitted_at!)).toBeGreaterThan(Date.parse(a.started_at));
    }
    for (const b of demo.bridges.filter((x) => x.submitted_at)) {
      const checks = getChecks(b.skill_id, demo.quiz.chapter_id);
      expect([b.correct, b.question_count]).toEqual([scoreAnswers(checks, b.answers).total, 2]);
    }
  });

  it("siswa contoh memakai kedua versi soal, dan hasil kelasnya tidak bergantung pada versinya", () => {
    const used = demo.attempts.flatMap((a) => Object.keys(a.answers));
    expect([used.some((id) => id.endsWith("b")), used.some((id) => !id.endsWith("b"))]).toEqual([true, true]);
    for (const code of ["contoh02", "contoh03"]) {
      const again = build(code);
      const { rows: _, ...same } = classResult(again.quiz, again.students, again.attempts, again.bridges);
      expect(same).toEqual({ ...result, rows: undefined });
    }
  });

  it("pola kelas langsung terlihat, dan setelah latihan sebagian jawaban masih cocok", () => {
    for (const code of ["contoh01", "contoh02", "contoh03"]) {
      const d = build(code);
      const ids = d.students.map((s) => s.id);
      const at = (bridges: typeof d.bridges) => {
        const r = classResult(d.quiz, d.students, d.attempts, bridges);
        return classInsight(d.quiz, ids, d.attempts, bridges, r.start.skill, r.enough);
      };
      const [before, after] = [at([]), at(d.bridges)];
      expect(before.patterns.map((p) => [p.teacher_id, p.students, p.after])).toEqual([["hanya mengalikan bilangan pertama di dalam kurung", 9, null], ["menghitung dari kiri ke kanan", 6, null]]);
      expect(after.patterns[0].after).toEqual({ done: 7, still: 2 });
      // Siswa yang ditunjuk panduan termasuk pola itu, jadi jawabannya terlihat di rinciannya.
      const guide = guideFor(classResult(d.quiz, d.students, d.attempts).rows, false, {}, []);
      const student = guide?.step === "look" ? guide.student.id : "";
      expect(before.wrong[student].filter((w) => w.main).map((w) => w.answer.text_id)).toEqual(["5 × 20 + 3"]);
    }
  });

  it("satu siswa tidak punya lembar yang sama dua kali", () => {
    const keys = demo.bridges.map((b) => `${b.student_id} ${b.skill_id}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("latihan contoh melewati siswa yang dihapus, diganti namanya, atau kuisnya diulang pengunjung", () => {
    const [ayu, bima, citra] = ["Ayu", "Bima", "Citra"].map((name) => demo.students.find((s) => s.name === name)!.id);
    const students = demo.students.filter((s) => s.id !== ayu).map((s) => (s.id === bima ? { ...s, name: "Budi" } : s));
    const made = demoPractice(demo.quiz, students, demo.attempts.filter((a) => a.student_id !== citra), now);
    expect(made.length).toBeGreaterThan(0);
    for (const id of [ayu, bima, citra]) expect(made.some((b) => b.student_id === id)).toBe(false);
    for (const b of made.filter((x) => x.submitted_at)) expect(Date.parse(b.submitted_at!)).toBeLessThan(now.getTime());
  });

  it("layar pilih nama hanya berisi yang bisa dicoba, ditambah yang baru diselesaikan pengunjung", () => {
    const tasks = (rows: typeof result.rows, shared: boolean, mine: string[] = []) =>
      Object.fromEntries(rows.flatMap((r) => { const one = demoTask(r, shared, mine.includes(r.name)); return one ? [[r.name, one.task]] : []; }));
    expect(tasks(start.rows, false)).toEqual({ Yuni: "quiz", Zaki: "quiz" });
    expect(tasks(result.rows, true)).toEqual({ Yuni: "quiz", Zaki: "quiz", Nanda: "practice", Hadi: "next", Putri: "next" });
    // Selesai oleh pengunjung: tampil redup. Yang masih di tengah latihan tidak tampil.
    expect(tasks(result.rows, true, ["Bima", "Maya"])).toMatchObject({ Bima: "done" });
    expect(tasks(result.rows, true, ["Bima", "Maya"])).not.toHaveProperty("Maya");
    // Materi yang disebut sama dengan yang ditentukan aturan.
    for (const r of result.rows) { const one = demoTask(r, true, false); if (one?.skill !== undefined) expect(one.skill).toBe(r.sheet); }
  });

  it("panduan: satu ajakan dalam satu waktu, dan yang berikutnya muncul setelah yang ini selesai", () => {
    expect(guideFor(start.rows, false, {}, [])).toMatchObject({ step: "look", student: { name: "Bima" } });
    expect(guideFor([], false, {}, [])).toBeNull();
    expect(guideFor(start.rows, false, { looked: true }, [])).toEqual({ step: "share" });
    const nanda = result.rows.find((r) => r.name === "Nanda")!;
    expect(guideFor(result.rows, true, { looked: true }, [])).toEqual({ step: "try", student: nanda });
    // Sudah dibuka tetapi belum selesai: ajakannya tetap siswa yang sama.
    const opened = result.rows.map((r) => (r === nanda ? { ...r, sheets: [{ skill: "x", check: null }] } : r));
    expect(guideFor(opened, true, {}, [nanda.id])).toMatchObject({ step: "try", student: { name: "Nanda" } });
    const finished = result.rows.map((r) => (r === nanda ? { ...r, sheets: [{ skill: "x", check: { correct: 2, of: 2 } }] } : r));
    expect(guideFor(finished, true, {}, [nanda.id])).toMatchObject({ step: "end", student: { name: "Nanda" } });
    // Siswa yang dipilih sendiri dari daftar nama juga dihitung, walaupun sesudahnya ada siswa lain yang baru dibuka.
    const zaki = result.rows.find((r) => r.name === "Zaki")!;
    expect(guideFor(finished, true, {}, [nanda.id, zaki.id].reverse())).toMatchObject({ step: "end" });
    expect(guideFor([], true, {}, [])).toBeNull();
  });

  it("demo dianggap selesai tepat saat panduannya sampai di penutup", () => {
    const nanda = demo.students.find((s) => s.name === "Nanda")!.id;
    const karangan = demo.bridges.map((b) => ({ ...b, device_key_hash: null }));
    const opened = (submitted_at: string | null) => [...karangan, { student_id: nanda, skill_id: "distributive-property", answers: {}, correct: submitted_at ? 2 : null, question_count: submitted_at ? 2 : null, started_at: now.toISOString(), submitted_at, device_key_hash: "hp" }];
    for (const [shared, list, done] of [[false, [], false], [true, karangan, false], [true, opened(null), false], [true, opened(now.toISOString()), true]] as const) {
      expect(demoFinished(shared, [...list])).toBe(done);
      const mine = list.filter((o) => o.device_key_hash).map((o) => o.student_id);
      expect(guideFor(classResult(demo.quiz, demo.students, demo.attempts, [...list]).rows, shared, {}, mine)?.step === "end").toBe(done);
    }
  });

  it("panduan hanya untuk kuis contoh, bukan kuis yang dibuat pengunjung", () => {
    expect(isExample(demo.attempts.map(() => ({ device_key_hash: null })))).toBe(true);
    expect(isExample([{ device_key_hash: "hp" }])).toBe(false);
    expect(isExample([])).toBe(false);
  });

  it("hasil bisa dimuat ulang hanya selama masih ada yang ditunggu", () => {
    const done = start.rows.filter((r) => r.status === "finished");
    expect(stillWaiting(start.rows, false)).toBe(true);
    expect(stillWaiting(done, false)).toBe(false);
    expect(stillWaiting(done, true)).toBe(true);
    expect(stillWaiting(done.filter((r) => r.group === "ready"), true)).toBe(false);
  });

  it("masih ada siswa yang bisa dicoba untuk kuis dan jembatan", () => {
    const names = (ok: typeof canTakeQuiz) => result.rows.filter(ok).map((r) => r.name).sort();
    expect(names(canTakeQuiz)).toEqual(["Yuni", "Zaki"]);
    // Yang belum selesai kuis mengerjakan kuisnya dulu.
    expect(names(canOpenSheet)).toEqual(["Hadi", "Nanda", "Putri"]);
  });
});
