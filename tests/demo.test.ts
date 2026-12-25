import { describe, expect, it } from "vitest";
import { getChecks, getVersions } from "@/lib/content";
import { buildDemo, demoPractice } from "@/lib/demo";
import { canOpenSheet, canTakeQuiz, classResult, demoTask } from "@/lib/results";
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

  it("setiap nama menunjukkan apa yang akan terbuka", () => {
    const tasks = (rows: typeof result.rows, shared: boolean) => Object.fromEntries(rows.map((r) => [r.name, demoTask(r, shared).task]));
    const before = tasks(start.rows, false);
    expect([before.Yuni, before.Zaki, before.Wahyu, before.Nanda, before.Vina]).toEqual(["quiz", "quiz", "busy", "done", "done"]);
    const after = tasks(result.rows, true);
    expect([after.Yuni, after.Nanda, after.Hadi, after.Maya, after.Bima, after.Vina]).toEqual(["quiz", "practice", "practice", "busy", "done", "done"]);
    // Materi yang disebut sama dengan yang ditentukan aturan.
    for (const r of result.rows.filter((x) => demoTask(x, true).task === "practice")) expect(demoTask(r, true).skill).toBe(r.sheet);
  });

  it("masih ada siswa yang bisa dicoba untuk kuis dan jembatan", () => {
    const names = (ok: typeof canTakeQuiz) => result.rows.filter(ok).map((r) => r.name).sort();
    expect(names(canTakeQuiz)).toEqual(["Yuni", "Zaki"]);
    // Yang belum selesai kuis mengerjakan kuisnya dulu.
    expect(names(canOpenSheet)).toEqual(["Hadi", "Nanda", "Putri"]);
  });
});
