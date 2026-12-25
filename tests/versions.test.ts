import { describe, expect, it } from "vitest";
import ch1 from "@/content/grade-7/ch1-integers.json";
import ch4 from "@/content/grade-7/ch4-algebraic-expressions.json";
import { numbers as blueprint } from "@/content/grade-7/blueprint.json";
import { checkVersions } from "@/lib/blueprint";
import { getMap, getVersions, pickQuestionIds } from "@/lib/content";
import { classResult } from "@/lib/results";
import { keepAnswers, recordAnswers, scoreAnswers } from "@/lib/scoring";
import type { Blueprint, ChapterFile, Item } from "@/lib/types";
import { versionsFor } from "@/lib/versions";

const items = ([ch1, ch4] as unknown as ChapterFile[]).flatMap((f) => f.items);
const quiz = items.filter((i) => i.type === "quiz");
const pairs = quiz.filter((i) => i.version === "B").map((b) => [quiz.find((a) => `${a.id}b` === b.id)!, b] as const);
const compare = (a: Item, b: Item) => checkVersions((blueprint as Blueprint[]).find((n) => n.id === a.id), a, b);
const squeeze = (s: string) => s.replace(/\s/g, "");

describe("versi A dan B", () => {
  it("18 nomor, semuanya punya kisi-kisi", () => {
    expect(pairs.map(([a]) => a.id).sort()).toEqual(blueprint.map((n) => n.id).sort());
    expect(pairs).toHaveLength(18);
  });

  it.each(pairs.map(([a, b]) => [a.id, a, b] as const))("%s setara", (_, a, b) => expect(compare(a, b)).toEqual([]));

  it("hitungan di soal kuis tidak muncul di soal lain, lembar latihan, atau contoh materi", () => {
    const read = (i: Item) => [i, ...(i.blocks ?? [])].map((x) => `${x.text_id} ${"answer_id" in x ? x.answer_id : ""}`).join(" ");
    const examples = getMap(7)!.skills.map((s) => s.example ?? "");
    for (const q of quiz) {
      const sum = q.text_id.match(/(?:hasil|dengan|kotak\?\n)\s*([^=?]+)/)?.[1];
      if (!sum || !/\d/.test(sum)) continue;
      // Versi B dibandingkan dengan semua bab. Hitungan pendek di versi A, seperti 7 × 8, boleh ada di lembar bab lain.
      const others = items.filter((i) => i !== q && (q.version || i.chapter === q.chapter));
      // −8 + 5 di dalam 20 − 8 + 5 adalah hitungan lain.
      const same = new RegExp(`(?<![\\d)])${squeeze(sum).replace(/\W/g, "\\$&")}(?!\\d)`);
      for (const other of [...others.map(read), ...examples]) expect(squeeze(other), q.id).not.toMatch(same);
    }
  });

  describe("pemeriksa menangkap versi yang tidak setara", () => {
    const pair = (id: string) => structuredClone(pairs.find(([a]) => a.id === id)!) as unknown as [Item, Item];
    it("pilihan salah yang tidak berasal dari kesalahan yang dituju", () => {
      const [a, b] = pair("g7-ch4-ord-q1");
      Object.assign(b.options![2], { value: 43, text_en: "43", text_id: "43" });
      expect(compare(a, b)).toEqual(["g7-ch4-ord-q1b: options do not match the intended mistakes"]);
    });
    it("angka yang lebih besar atau kalimat yang berbeda", () => {
      const [a, b] = pair("g7-ch1-add-q1");
      expect(compare(a, { ...b, text_en: "What is 1284 + 167?" }).join()).toContain("number sizes differ");
      expect(compare(a, { ...b, text_id: "Hitunglah 284 + 167." }).join()).toContain("wording");
    });
    it("angka yang membuat soalnya lebih mudah", () => {
      const [a, b] = pair("g7-ch1-add-q2");
      expect(compare(a, { ...b, text_en: "What is 694 − 258?" }).join()).toContain("do not fit the blueprint");
    });
    it("huruf jawaban yang sama", () => {
      const [a, b] = pair("g7-ch1-mul-q1");
      expect(compare({ ...a, answer: b.answer }, b).join()).toContain("same answer letter");
    });
  });
});

describe("versi untuk setiap siswa", () => {
  const numbers = getVersions(pickQuestionIds(getMap(7)!.chapters.find((c) => c.id === "g7-ch4")!.skills.slice(0, 3)));
  const taken = (student: string, code = "kuis0001") => versionsFor(code, student, numbers).map((q) => q.version ?? "A");
  const students = Array.from({ length: 2000 }, (_, i) => taken(`siswa-${i}`));
  const share = (hits: unknown[], of: number) => hits.length / of;

  it("satu versi untuk setiap nomor, dan selalu sama untuk siswa yang sama", () => {
    expect(numbers.map((versions) => versions.length)).toEqual(Array(9).fill(2));
    const mine = versionsFor("kuis0001", "ayu", numbers);
    expect(mine.map((q) => [q.skill, q.order])).toEqual(numbers.map(([a]) => [a.skill, a.order]));
    expect(versionsFor("kuis0001", "ayu", structuredClone(numbers))).toEqual(mine);
  });

  it("setiap nomor diacak sendiri: kedua versi sama sering dan tidak saling mengikuti", () => {
    for (let n = 0; n < 9; n++) {
      expect(Math.abs(share(students.filter((s) => s[n] === "B"), 2000) - 0.5), `nomor ${n + 1}`).toBeLessThan(0.05);
      for (let m = 0; m < n; m++) expect(Math.abs(share(students.filter((s) => s[n] === s[m]), 2000) - 0.5), `nomor ${m + 1} dan ${n + 1}`).toBeLessThan(0.05);
    }
  });

  it("teman sebangku jarang mendapat soal yang persis sama", () => {
    const same = students.slice(1).map((s, i) => s.filter((v, n) => v === students[i][n]).length);
    expect(Math.abs(same.reduce((a, b) => a + b, 0) / same.length - 4.5)).toBeLessThan(0.2);
    expect(share(same.filter((n) => n === 9), same.length)).toBeLessThan(0.01);
  });

  it("kuis berikutnya diacak lagi", () => {
    const codes = Array.from({ length: 50 }, (_, i) => taken("ayu", `kuis${i}`).join(""));
    expect(new Set(codes).size).toBeGreaterThan(40);
  });

  it("nomor yang versi B-nya belum siap tetap memakai versi A", () => {
    expect(getVersions(["g7-ch1-cmp-q1", "tidak-ada"]).map((v) => v.map((q) => q.id))).toEqual([["g7-ch1-cmp-q1", "g7-ch1-cmp-q1b"]]);
    expect(versionsFor("kuis0001", "ayu", [[{ id: "a" }]])).toEqual([{ id: "a" }]);
  });
});

describe("versi tersimpan bersama jawaban", () => {
  const skills = getMap(7)!.chapters.find((c) => c.id === "g7-ch1")!.skills;
  const ids = pickQuestionIds(skills);
  const mine = versionsFor("kuis0001", "bima", getVersions(ids));

  it("kesembilan nomor tercatat dengan versinya, termasuk yang kosong", () => {
    const sent = Object.fromEntries(mine.slice(2).map((q) => [q.id, q.answer!]));
    const kept = recordAnswers(mine, keepAnswers(mine, sent));
    expect(Object.keys(kept)).toEqual(mine.map((q) => q.id));
    expect(mine.some((q) => q.version === "B") && mine.some((q) => !q.version)).toBe(true);
    expect([kept[mine[0].id], kept[mine[1].id]]).toEqual(["", ""]);
    expect(scoreAnswers(mine, kept)).toMatchObject({ total: 7, blank: 2 });
  });

  it("jawaban untuk versi yang tidak didapat siswa tidak dihitung", () => {
    const others = getVersions(ids).map((versions, n) => versions.find((q) => q.id !== mine[n].id)!);
    expect(keepAnswers(mine, Object.fromEntries(others.map((q) => [q.id, q.answer!])))).toEqual({});
  });

  it("hasil lama tanpa versi B tetap terbaca", () => {
    const old = {
      student_id: "ayu", answers: { "g7-ch1-cmp-q1": "b", "g7-ch1-add-q1": "d" }, correct_by_skill: { [skills[0]]: 1, [skills[1]]: 1, [skills[2]]: 0 },
      total_correct: 2, blank_count: 7, left_page_count: 0, started_at: "2026-12-24T03:00:00Z", submitted_at: "2026-12-24T03:04:00Z",
    };
    const { rows, questions } = classResult({ skill_ids: skills, question_ids: ids, start_skill: null }, [{ id: "ayu", name: "Ayu" }], [old]);
    expect(questions).toBe(9);
    expect(rows[0].result).toMatchObject({ level: "help", correct: 2, blank: 7, start: { skill: skills[2], correct: 0, of: 3 } });
  });
});
