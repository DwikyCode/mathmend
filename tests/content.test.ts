import { describe, expect, it } from "vitest";
import ch1 from "@/content/grade-7/ch1-integers.json";
import map from "@/content/grade-7/map.json";
import { checkChapter, checkItem, checkMap, evaluate, numbersIn } from "@/lib/content-check";
import { forStudent, getQuestions, pickQuestionIds, readySkillIds } from "@/lib/content";
import type { ChapterFile, GradeMap, Item } from "@/lib/types";

const file = ch1 as unknown as ChapterFile;
const grade7 = map as unknown as GradeMap;
const copy = (id: string) => structuredClone(file.items.find((i) => i.id === id)) as Item;

describe("isi Bab 1", () => {
  it("peta dasar dan susunan bab lengkap", () => {
    expect(checkMap(grade7)).toEqual([]);
    expect(checkChapter(file, grade7)).toEqual([]);
  });
  it.each(file.items.map((i) => [i.id, i] as const))("%s lolos cek", (_, item) => {
    expect(checkItem(item, grade7)).toEqual([]);
    expect(["auto_passed", "human_reviewed"]).toContain(item.status);
  });
});

describe("pemeriksa menangkap kesalahan", () => {
  it("kunci salah", () => {
    expect(checkItem({ ...copy("g7-ch1-add-q1"), answer: "a" }, grade7).join()).toContain("answer differs");
  });
  it("langkah salah hitung", () => {
    const item = copy("g7-ch1-mul-q3");
    item.solution_steps![0].value = 73;
    expect(checkItem(item, grade7).join()).toContain("12 * 6 is 72");
  });
  it("angka di soal berubah tetapi langkahnya tidak", () => {
    const item = copy("g7-ch1-add-q1");
    item.text_en = "What is 269 + 157?";
    item.text_id = "Berapa hasil 269 + 157?";
    expect(checkItem(item, grade7).join()).toContain("268 is not in the question");
  });
  it("terjemahan hilang atau angkanya berbeda", () => {
    expect(checkItem({ ...copy("g7-ch1-mul-q1"), text_id: "" }, grade7).join()).toContain("text_id is missing");
    expect(checkItem({ ...copy("g7-ch1-mul-q1"), text_id: "Berapa hasil 7 × 9?" }, grade7).join()).toContain("numbers differ");
  });
  it("lebih dari satu dasar", () => {
    const item = { ...copy("g7-ch1-mul-q1"), skill: ["a", "b"] as unknown as string };
    expect(checkItem(item, grade7).join()).toContain("exactly one");
  });
  it("gambar tidak cocok dengan jawaban", () => {
    const item = copy("g7-ch1-cmp-q2");
    item.figure!.tick = 6;
    expect(checkItem(item, grade7).join()).toContain("figure does not show");
  });
});

describe("alat hitung", () => {
  it("mengikuti urutan operasi", () => {
    expect(evaluate("100 + 3 * 20")).toBe(160);
    expect(evaluate("(200 - 100) / 5")).toBe(20);
    expect(evaluate("4 * -3")).toBe(-12);
    expect(evaluate("sort(3, 1, 2)")).toEqual([1, 2, 3]);
    expect(() => evaluate("2 +")).toThrow();
    expect(() => evaluate("process(1)")).toThrow();
  });
  it("membaca angka gaya Inggris dan Indonesia", () => {
    expect(numbersIn("4,807 and 1.5", "en")).toEqual([4807, 1.5]);
    expect(numbersIn("4.807 dan 1,5", "id")).toEqual([4807, 1.5]);
  });
});

describe("kuis", () => {
  const ids = pickQuestionIds(readySkillIds(7));
  it("berisi 9 soal, 3 untuk setiap dasar", () => {
    const skills = getQuestions(ids).map((q) => q.skill);
    expect(ids).toHaveLength(9);
    expect(new Set(ids).size).toBe(9);
    for (const s of readySkillIds(7)) expect(skills.filter((x) => x === s)).toHaveLength(3);
  });
  it("tidak mengirim kunci, langkah, atau nama dasar ke siswa", () => {
    const sent = JSON.stringify(getQuestions(ids).map(forStudent));
    for (const secret of ["answer", "solution_steps", "skill", "value", "status"]) expect(sent).not.toContain(`"${secret}"`);
  });
});
