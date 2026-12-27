import { describe, expect, it } from "vitest";
import { stampOf } from "@/lib/live";
import { classResult, progressOf } from "@/lib/results";

const quiz = { skill_ids: ["a", "b", "c"], question_ids: Array.from({ length: 9 }, (_, i) => `q${i}`), start_skill: null };
const students = ["Ayu", "Bima", "Citra", "Dewi"].map((name) => ({ id: name, name }));
const at = "2026-01-05T01:00:00Z";
const took = (student_id: string, each: number | null) => ({
  student_id, correct_by_skill: each === null ? null : { a: each, b: each, c: each }, total_correct: each === null ? null : each * 3,
  blank_count: 0, left_page_count: 0, started_at: at, submitted_at: each === null ? null : at,
});
const practice = (student_id: string, correct: number | null) => ({ student_id, skill_id: "a", correct, question_count: 2, submitted_at: correct === null ? null : at });

describe("ringkasan pengerjaan", () => {
  it("menghitung kuis yang selesai, sedang dikerjakan, dan belum dibuka", () => {
    const { rows } = classResult(quiz, students, [took("Ayu", 1), took("Bima", null)]);
    expect(progressOf(rows, false)).toEqual({ quiz: { finished: 1, working: 1, none: 2 }, practice: null });
  });
  it("latihan hanya menghitung siswa yang mendapat latihan, setelah dibagikan", () => {
    const attempts = [took("Ayu", 1), took("Bima", 1), took("Citra", 1), took("Dewi", 3)];
    const { rows } = classResult(quiz, students, attempts, [practice("Ayu", 2), practice("Bima", null)]);
    expect(progressOf(rows, true)).toEqual({ quiz: null, practice: { finished: 1, working: 1, none: 1 } });
    expect(progressOf(rows, false).practice).toBeNull();
  });
  it("tidak tampil lagi setelah semua selesai", () => {
    const { rows } = classResult(quiz, students, students.map((s) => took(s.id, 1)), students.map((s) => practice(s.id, 2)));
    expect(progressOf(rows, true)).toEqual({ quiz: null, practice: null });
  });
});

describe("sidik keadaan", () => {
  const before = stampOf([took("Ayu", null)], []);
  it("sama walaupun urutan barisnya berbeda", () => {
    expect(stampOf([took("Ayu", 1), took("Bima", 2)], [])).toBe(stampOf([took("Bima", 2), took("Ayu", 1)], []));
  });
  it("berubah saat siswa mulai, selesai, membuka latihan, atau diulang", () => {
    const all = [before, stampOf([took("Ayu", 1)], []), stampOf([took("Ayu", null), took("Bima", null)], []), stampOf([took("Ayu", 1)], [practice("Ayu", null)]), stampOf([took("Ayu", 1)], [practice("Ayu", 2)]), stampOf([], [])];
    expect(new Set(all).size).toBe(all.length);
  });
  it("tidak memuat nama siswa", () => expect(before).toMatch(/^[0-9a-f]{16}$/));
});
