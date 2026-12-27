import { describe, expect, it } from "vitest";
import { isExample } from "@/lib/demo-guide";
import { classInsight } from "@/lib/insight";
import { cleanPaper, draftState, readDigit, type Draft } from "@/lib/paper";
import { classResult } from "@/lib/results";

const skills = ["a", "b", "c"];
const clean = (sent: unknown) => cleanPaper(sent, skills, 3, ["ayu", "bima"]);

describe("nilai dari kertas", () => {
  it("menjumlahkan nilai per materi, termasuk 0", () => {
    expect(clean({ ayu: { a: 0, b: 3, c: 2 } })).toEqual([{ student_id: "ayu", correct_by_skill: { a: 0, b: 3, c: 2 }, total_correct: 5 }]);
  });
  it("menolak angka, siswa, atau bentuk yang salah", () => {
    for (const bad of [null, [], "x", { eko: { a: 1, b: 1, c: 1 } }, { ayu: null }, { ayu: { a: 1, b: 1 } }, { ayu: { a: 4, b: 1, c: 1 } }, { ayu: { a: -1, b: 1, c: 1 } }, { ayu: { a: 1.5, b: 1, c: 1 } }, { ayu: { a: "1", b: 1, c: 1 } }]) expect(clean(bad), JSON.stringify(bad)).toBeNull();
  });
  it("materi yang tidak ada di kuis dibuang", () => expect(clean({ ayu: { a: 1, b: 1, c: 1, z: 3 } })![0].correct_by_skill).toEqual({ a: 1, b: 1, c: 1 }));
  it("isian: kosong, sebagian, atau lengkap; 0 dihitung terisi", () => {
    expect(([undefined, { a: "" }, { a: "0" }, { a: "0", b: "1", c: "3" }] as (Draft | undefined)[]).map((d) => draftState(d, skills))).toEqual(["empty", "empty", "part", "full"]);
  });
  it("mengetik di kotak yang sudah terisi mengganti angkanya", () => {
    expect([readDigit("2", 3), readDigit("12", 3), readDigit("4", 3), readDigit("x", 3)]).toEqual(["2", "2", null, null]);
  });
});

describe("hasil kelas dengan nilai kertas", () => {
  const quiz = { skill_ids: skills, question_ids: Array.from({ length: 9 }, (_, i) => `q${i}`), start_skill: null, chapter_id: null };
  const at = "2026-01-05T01:00:00Z";
  const paper = (id: string, a: number, b: number, c: number) => ({
    student_id: id, source: "paper" as const, device_key_hash: null, answers: {}, correct_by_skill: { a, b, c }, total_correct: a + b + c, blank_count: 0, left_page_count: 0, started_at: at, submitted_at: at,
  });
  const link = (id: string, minutes: number) => ({ ...paper(id, 3, 3, 3), source: "link" as const, device_key_hash: "hp", submitted_at: new Date(Date.parse(at) + minutes * 60_000).toISOString() });
  const names = (list: { student_id: string }[]) => list.map((a) => ({ id: a.student_id, name: a.student_id }));

  it("aturannya sama dengan kuis lewat link", () => {
    const all = [paper("ayu", 0, 2, 2), paper("bima", 1, 2, 2), paper("citra", 2, 3, 3)];
    const r = classResult(quiz, names(all), all);
    expect(r.rows.map((x) => [x.id, x.result?.level, x.result?.paper])).toEqual([["ayu", "help", true], ["bima", "monitor", true], ["citra", "ready", true]]);
    expect(r.start.skill).toBe("a");
  });
  it("tidak menandai siswa lain terlalu lama, karena kertas tidak punya waktu", () => {
    const all = [...["1", "2", "3", "4", "5"].map((id) => paper(id, 1, 1, 1)), link("ayu", 12)];
    expect(classResult(quiz, names(all), all).rows.find((r) => r.id === "ayu")!.result!.doubts).toEqual([]);
  });
  it("tidak menghasilkan pola atau jawaban salah", () => {
    const all = [paper("ayu", 0, 0, 0), paper("bima", 0, 0, 0)];
    expect(classInsight(quiz, ["ayu", "bima"], all, [], "a", true)).toEqual({ patterns: [], wrong: { ayu: [], bima: [] } });
  });
  it("kuis buatan pengunjung demo tidak dianggap kuis contoh", () => expect(isExample([paper("ayu", 1, 1, 1)])).toBe(false));
});
