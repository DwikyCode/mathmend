import { describe, expect, it } from "vitest";
import { getChecks, getVersions, pickQuestionIds } from "@/lib/content";
import { afterPractice, classPatterns, wrongPicks, type Paper } from "@/lib/patterns";
import type { Answers } from "@/lib/types";

const [INT, ORD, DIS] = ["integer-operations", "order-of-operations", "distributive-property"];
const numbers = getVersions(pickQuestionIds([INT, ORD, DIS]));
const Q = "g7-ch4-ord-q1";
const LEFT = "ord-left-to-right";

/** Jawaban untuk satu nomor: nama kesalahan, "right", atau "" untuk soal kosong. */
const pick = (number: string, what: string, version: "A" | "B" = "A"): Answers => {
  const q = numbers.flat().find((x) => x.id === (version === "A" ? number : `${number}b`))!;
  return { [q.id]: what === "right" ? q.answer! : what && q.options!.find((o) => o.mistake === what)!.id };
};
let next = 0;
const papers = (n: number, ...answers: Answers[]): Paper[] => Array.from({ length: n }, () => ({ student: `s${next++}`, answers: Object.assign({}, ...answers) }));
const names = (list: ReturnType<typeof classPatterns>) => list.map((p) => `${p.number} ${p.mistake} ${p.students.length}/${p.wrong}`);
const show = (list: Paper[], start: string | null = null) => names(classPatterns(numbers, list, start));

describe("kapan pola kelas tampil", () => {
  it("tepat 5 siswa tampil, 4 siswa tidak", () => {
    expect(show(papers(5, pick(Q, LEFT)))).toEqual([`${Q} ${LEFT} 5/5`]);
    expect(show(papers(4, pick(Q, LEFT)))).toEqual([]);
  });
  it("tepat 60% dari jawaban salah tampil, di bawahnya tidak", () => {
    const others = (n: number) => papers(n, pick(Q, "ord-wrong-pair"));
    expect(show([...papers(6, pick(Q, LEFT)), ...others(4)])).toEqual([`${Q} ${LEFT} 6/10`]);
    expect(show([...papers(5, pick(Q, LEFT)), ...others(4)])).toEqual([]);
    // 13 dari 22 adalah 59,1%.
    expect(show([...papers(13, pick(Q, LEFT)), ...others(9)])).toEqual([]);
  });
  it("versi A dan B digabung", () => {
    const mixed = [...papers(3, pick(Q, LEFT)), ...papers(2, pick(Q, LEFT, "B"))];
    expect(show(mixed)).toEqual([`${Q} ${LEFT} 5/5`]);
    expect(classPatterns(numbers, mixed, null)[0].seenA).toBe(true);
    expect(classPatterns(numbers, papers(5, pick(Q, LEFT, "B")), null)[0].seenA).toBe(false);
  });
  it("soal kosong dan jawaban benar tidak dihitung sebagai jawaban salah", () => {
    expect(show([...papers(5, pick(Q, LEFT)), ...papers(20, pick(Q, "")), ...papers(9, pick(Q, "right"))])).toEqual([`${Q} ${LEFT} 5/5`]);
    expect(show([...papers(4, pick(Q, LEFT)), ...papers(20, pick(Q, ""))])).toEqual([]);
  });
  it("kesalahan yang sama di dua nomor tidak dijumlahkan", () => {
    expect(show([...papers(3, pick(Q, LEFT)), ...papers(3, pick("g7-ch4-ord-q2", LEFT))])).toEqual([]);
  });
  it("tidak ada pola: jawabannya menyebar, semua benar, atau belum ada yang selesai", () => {
    const spread = [LEFT, "ord-wrong-pair", "ord-times-as-plus"].flatMap((m) => papers(6, pick(Q, m)));
    expect(show(spread)).toEqual([]);
    expect(show(papers(20, pick(Q, "right")))).toEqual([]);
    expect(show([])).toEqual([]);
  });
});

describe("pola mana yang didahulukan", () => {
  const D = "g7-ch4-dis-q2";
  const I = "g7-ch4-int-q1";
  it("materi yang perlu diulang dulu, walaupun siswanya lebih sedikit", () => {
    const list = [...papers(9, pick(Q, LEFT)), ...papers(5, pick(D, "dis-first-only"))];
    expect(show(list, DIS)).toEqual([`${D} dis-first-only 5/5`, `${Q} ${LEFT} 9/9`]);
  });
  it("lalu yang siswanya paling banyak", () => {
    const list = [...papers(5, pick(I, "int-ignores-minus")), ...papers(7, pick(Q, LEFT))];
    expect(show(list, DIS)).toEqual([`${Q} ${LEFT} 7/7`, `${I} int-ignores-minus 5/5`]);
  });
  it("dua pola sama banyak: nomor yang lebih awal di kuis", () => {
    const list = [...papers(6, pick(Q, LEFT)), ...papers(6, pick(I, "int-ignores-minus"))];
    expect(show(list, DIS)).toEqual([`${I} int-ignores-minus 6/6`, `${Q} ${LEFT} 6/6`]);
    expect(show(list, ORD)[0]).toBe(`${Q} ${LEFT} 6/6`);
  });
});

describe("jawaban salah satu siswa", () => {
  it("sesuai urutan nomor, dengan soal versi yang ia dapat", () => {
    const answers = { ...pick("g7-ch4-dis-q1", "dis-writes-product", "B"), ...pick(Q, LEFT), ...pick("g7-ch4-int-q2", "") };
    expect(wrongPicks(numbers, answers).map((w) => [w.question.id, w.option.text_id, w.mistake])).toEqual([[Q, "35", LEFT], ["g7-ch4-dis-q1b", "24", "dis-writes-product"]]);
  });
});

describe("setelah latihan", () => {
  const checks = getChecks(ORD, "g7-ch4");
  const list = papers(6, pick(Q, LEFT));
  const [pattern] = classPatterns(numbers, list, null);
  const wrong = checks.flatMap((q) => q.options!.filter((o) => o.mistake === LEFT).map((o) => ({ [q.id]: o.id })))[0];
  const sent = (n: number, answers: Answers, skill = ORD) => list.slice(0, n).map((p) => ({ student: p.student, skill, answers }));

  it("hanya menghitung siswa di pola itu yang sudah selesai latihannya", () => {
    expect(afterPractice(pattern, checks, [...sent(2, wrong), { student: "lain", skill: ORD, answers: wrong }])).toEqual({ done: 2, still: 2 });
    expect(afterPractice(pattern, checks, sent(4, Object.fromEntries(checks.map((q) => [q.id, q.answer!]))))).toEqual({ done: 4, still: 0 });
  });
  it("tidak mengatakan apa pun kalau di kelas belum ada yang latihan", () => {
    expect(afterPractice(pattern, checks, [])).toBeNull();
    // Yang selesai baru materi lain: belum ada siswa di pola ini yang selesai.
    expect(afterPractice(pattern, checks, sent(3, wrong, DIS))).toEqual({ done: 0, still: 0 });
  });
  it("tidak mengatakan apa pun kalau kesalahannya tidak ada di soal terakhir", () => {
    const other = papers(5, pick(Q, "ord-wrong-pair"));
    const [unseen] = classPatterns(numbers, other, null);
    expect(afterPractice(unseen, checks, other.map((p) => ({ student: p.student, skill: ORD, answers: wrong })))).toBeNull();
  });
});
