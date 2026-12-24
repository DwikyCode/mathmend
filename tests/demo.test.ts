import { describe, expect, it } from "vitest";
import { getChecks, getQuestions } from "@/lib/content";
import { buildDemo } from "@/lib/demo";
import { canOpenSheet, canTakeQuiz, classResult } from "@/lib/results";
import { scoreAnswers } from "@/lib/scoring";

let n = 0;
const demo = buildDemo(() => `id-${n++}`, new Date("2026-12-24T03:00:00Z"));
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
    expect(result.levels).toEqual({ help: 6, monitor: 10, ready: 5 });
    expect(result.start).toEqual({ skill: "distributive-property", near: [] });
    expect(result.outcomes).toEqual({ ready: 9, other: 3, teacher: 2 });
    expect(new Set(result.rows.flatMap((r) => r.result?.doubts ?? []))).toEqual(new Set(["blank", "left", "slow"]));
    expect(new Set(result.rows.flatMap((r) => r.result?.start?.skill ?? []))).toEqual(new Set(demo.quiz.skill_ids));
    expect(result.rows.some((r) => r.sheets.some((s) => s.check === null))).toBe(true);
  });

  it("nilai yang tersimpan cocok dengan jawabannya", () => {
    const questions = getQuestions(demo.quiz.question_ids);
    for (const a of demo.attempts.filter((x) => x.submitted_at)) {
      const score = scoreAnswers(questions, a.answers);
      expect([a.correct_by_skill, a.total_correct, a.blank_count]).toEqual([score.correctBySkill, score.total, score.blank]);
      expect(Date.parse(a.submitted_at!)).toBeGreaterThan(Date.parse(a.started_at));
    }
    for (const b of demo.bridges.filter((x) => x.submitted_at)) {
      const checks = getChecks(b.skill_id, demo.quiz.chapter_id);
      expect([b.correct, b.question_count]).toEqual([scoreAnswers(checks, b.answers).total, 2]);
    }
  });

  it("satu siswa tidak punya lembar yang sama dua kali", () => {
    const keys = demo.bridges.map((b) => `${b.student_id} ${b.skill_id}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("masih ada siswa yang bisa dicoba untuk kuis dan jembatan", () => {
    const names = (ok: typeof canTakeQuiz) => result.rows.filter(ok).map((r) => r.name).sort();
    expect(names(canTakeQuiz)).toEqual(["Yuni", "Zaki"]);
    // Yang belum selesai kuis mengerjakan kuisnya dulu.
    expect(names(canOpenSheet)).toEqual(["Hadi", "Nanda", "Putri"]);
  });
});
