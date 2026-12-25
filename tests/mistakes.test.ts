import { describe, expect, it } from "vitest";
import { numbers } from "@/content/grade-7/blueprint.json";
import ch1 from "@/content/grade-7/ch1-integers.json";
import ch4 from "@/content/grade-7/ch4-algebraic-expressions.json";
import map from "@/content/grade-7/map.json";
import { mistakes } from "@/content/grade-7/mistakes.json";
import references from "@/content/references.json";
import { checkBlueprint, checkMistakes } from "@/lib/blueprint";
import { checkItem, evaluate, UNCLEAR } from "@/lib/content-check";
import { forStudent, getChecks, getVersions, pickQuestionIds, readySkillIds } from "@/lib/content";
import type { Blueprint, ChapterFile, GradeMap, Item, Mistake, Option, Reference } from "@/lib/types";

const items = ([ch1, ch4] as unknown as ChapterFile[]).flatMap((f) => f.items);
const asked = items.filter((i) => i.type !== "bridge");
const wrong = asked.flatMap((i) => i.options!.filter((o) => o.id !== i.answer).map((o) => ({ ...o, item: i })));
const refs = references as Record<string, Reference>;
const copy = (id: string) => structuredClone(items.find((i) => i.id === id)) as Item;
const problems = (item: Item) => checkItem(item, map as unknown as GradeMap, mistakes).join();

describe("kesalahan yang dituju setiap pilihan salah", () => {
  it("setiap pilihan salah di 48 soal punya nama kesalahan, tanpa kecuali", () => {
    expect([asked.length, wrong.length]).toEqual([48, 144]);
    expect(wrong.filter((o) => o.mistake === UNCLEAR).map((o) => `${o.item.id} ${o.id}`)).toEqual([]);
    for (const o of wrong.filter((x) => x.mistake !== UNCLEAR)) expect(mistakes.some((m) => m.id === o.mistake), `${o.item.id} ${o.id}`).toBe(true);
  });

  it("angkanya keluar kalau dihitung dengan cara keliru itu", () => {
    for (const o of wrong.filter((x) => x.how)) expect(evaluate(o.how!), `${o.item.id} ${o.id}`).toEqual(o.value);
  });

  it("satu kesalahan memakai satu nama di versi A dan versi B", () => {
    const names = (i: Item) => i.options!.map((o) => o.mistake ?? "").sort();
    for (const b of asked.filter((i) => i.version)) expect(names(b), b.id).toEqual(names(items.find((a) => `${a.id}b` === b.id)!));
  });

  it("setiap soal terakhir memakai paling sedikit satu nama yang juga ada di kuisnya", () => {
    for (const c of asked.filter((i) => i.type === "check")) {
      const quiz = new Set(asked.filter((i) => i.type === "quiz" && i.skill === c.skill).flatMap((i) => i.options!.map((o) => o.mistake)));
      expect(c.options!.some((o) => o.mistake && quiz.has(o.mistake)), c.id).toBe(true);
    }
  });

  it("satu soal tidak punya dua pilihan dengan kesalahan yang sama", () => {
    // Dua pilihan bernama sama membuat pola kelas muncul walaupun siswa hanya menebak.
    for (const i of asked) {
      const names = i.options!.flatMap((o) => o.mistake ?? []);
      expect(new Set(names).size, i.id).toBe(names.length);
    }
  });

  it("tidak dikirim ke siswa", () => {
    const skills = readySkillIds(7);
    const sent = JSON.stringify([getVersions(pickQuestionIds(skills)).map((v) => v.map(forStudent)), skills.map((s) => getChecks(s, null).map(forStudent))]);
    for (const secret of ['"mistake"', '"how"', ...mistakes.map((m) => m.id)]) expect(sent).not.toContain(secret);
  });
});

describe("daftar kesalahan dan kisi-kisi", () => {
  it("lengkap dalam dua bahasa, dengan sumber atau tulisan bahwa tidak ada dasarnya", () => {
    expect(checkMistakes(mistakes as Mistake[], items, refs)).toEqual([]);
    expect(checkBlueprint(numbers as Blueprint[], items, mistakes, refs)).toEqual([]);
    expect(mistakes.filter((m) => !m.references.length).every((m) => m.source_id === "Tidak ada dasar di sumber")).toBe(true);
  });
  it("tidak menyebut soalnya terbukti atau tervalidasi", () => {
    expect(JSON.stringify([mistakes, numbers])).not.toMatch(/terbukti|tervalidasi|proven|validated/i);
  });
});

describe("teks cara berpikir untuk guru, kelas, dan siswa", () => {
  const quizWrong = wrong.filter((o) => o.item.type === "quiz");
  it("memuat pilihan siswa sendiri, di setiap pilihan salah dan kedua versi", () => {
    for (const o of quizWrong) {
      const m = mistakes.find((x) => x.id === o.mistake)!;
      for (const lang of ["en", "id"] as const) expect(m[`student_${lang}`].replace("{answer}", o[`text_${lang}`]), o.item.id).toContain(o[`text_${lang}`]);
    }
  });
  it("tidak menuduh siswa, dan tidak membocorkan jawaban benar", () => {
    for (const m of mistakes) expect(`${m.student_id} ${m.student_en}`, m.id).not.toMatch(/kamu salah|kamu tidak|lemah|you are wrong|you did not|weak/i);
    for (const o of quizWrong) {
      const m = mistakes.find((x) => x.id === o.mistake)!;
      const right = o.item.options!.find((x) => x.id === o.item.answer)!;
      expect(m.student_id.split(/[^\d.−]+/), o.item.id).not.toContain(right.text_id);
    }
  });
  it("menulis cara menghitungnya, bukan tebakan tentang pikiran siswa", () => {
    const guess = /sepertinya|mungkin|mengira|menganggap|lupa|bingung|tidak paham|seem|maybe|might|think|forget|expect|confus/i;
    for (const m of mistakes) {
      expect(`${m.teacher_id} ${m.teacher_en}`, m.id).not.toMatch(guess);
      expect(`${m.student_id} ${m.student_en}`, m.id).not.toMatch(/sepertinya|mungkin|seem|maybe|might/i);
      for (const text of [m.teacher_id, m.teacher_en]) expect(text, m.id).toMatch(/^[a-z].*[^.?]$/);
    }
  });
  it("penjelasan untuk soal lain cocok dengan operasinya", () => {
    // Alasan tentang perkalian hanya boleh ada di soal yang punya perkalian, dan seterusnya.
    const at = (m: Mistake, i: Item) => (m.student_at?.[i.id.replace(/b$/, "")] ?? m).student_id;
    for (const o of wrong) {
      const text = at(mistakes.find((x) => x.id === o.mistake) as Mistake, o.item);
      for (const [word, sign] of [["tanda ×", "×"], ["tanda ÷", "÷"], ["dalam kurung", "("], ["bilangan negatif", "−"], ["berbeda tanda", "×"], ["buku", "buku"], ["pensil", "pensil"]])
        if (text.includes(word)) expect(o.item.text_id, `${o.item.id} ${o.mistake}`).toContain(sign);
    }
  });
  it("contoh pola memakai angka soal versi A", () => {
    const change = numbers.map((n) => (n.id === "g7-ch4-ord-q1" ? { ...n, example_en: "4 + 3 × 6: {answer}", example_id: "4 + 3 × 6: {answer}" } : n));
    expect(checkBlueprint(change as Blueprint[], items, mistakes, refs)).toEqual(["g7-ch4-ord-q1: the example has a number that is not in the question"]);
  });
});

describe("pemeriksa menangkap data kesalahan yang salah", () => {
  it("teks yang tidak lengkap, dan nomor kuis tanpa pertanyaan sendiri", () => {
    const change = (part: object) => checkMistakes(mistakes.map((m) => (m.id === "ord-left-to-right" ? { ...m, ...part } : m)) as Mistake[], items, refs).join();
    expect(change({ teacher_id: "" })).toContain("teacher_id is missing");
    expect(change({ student_id: "Dihitung dari kiri dulu." })).toContain("must show {answer} once");
    const at = { student_en: "{answer}", student_id: "{answer}" };
    expect(change({ student_at: { "g7-ch4-ord-q3": at } })).toContain("g7-ch4-ord-q3 does not use this mistake");
    expect(change({ student_at: { "g7-ch4-ord-q2": { ...at, student_id: "" } } })).toContain("student_id is missing");
    expect(change({ question_at: undefined })).toContain("needs its own class question for g7-ch4-ord-q2");
  });
  const first = (id: string, change: Partial<Option>) => {
    const item = copy(id);
    Object.assign(item.options!.find((o) => o.id !== item.answer)!, change);
    return problems(item);
  };
  it("nama kesalahan kosong, tidak dikenal, atau dari materi lain", () => {
    expect(first("g7-ch4-ord-q1", { mistake: undefined })).toContain("has no known mistake");
    expect(first("g7-ch4-ord-q1", { mistake: "ord-typo" })).toContain("has no known mistake");
    expect(first("g7-ch4-ord-q1", { mistake: "dis-first-only" })).toContain("belongs to another topic");
  });
  it("hitungan keliru yang tidak menghasilkan angka pilihannya, atau tidak ada", () => {
    expect(first("g7-ch4-ord-c2", { how: "(30 - 2) * 4" })).toContain("(30 - 2) * 4 is 112, not 252");
    expect(first("g7-ch4-ord-c2", { how: undefined })).toContain("does not show how the mistake gives its value");
  });
  it("jawaban benar yang diberi nama kesalahan", () => {
    const item = copy("g7-ch1-add-q1");
    item.options!.find((o) => o.id === item.answer)!.mistake = "add-no-carry";
    expect(problems(item)).toContain("the right answer cannot have a mistake");
  });
  it("sumber yang tidak dikenal, tanpa halaman, atau kosong tanpa keterangan", () => {
    const change = (part: Partial<Mistake>) => checkMistakes(mistakes.map((m) => (m.id === "ord-left-to-right" ? { ...m, ...part } : m)), items, refs).join();
    expect(change({ references: ["Z"] })).toContain('unknown source "Z"');
    expect(change({ source_en: "Bye shows this." })).toContain("does not say where in the source");
    expect(change({ references: [] })).toContain("a missing source must be written as");
  });
  it("satu kesalahan dengan dua nama, atau nama yang tidak dipakai", () => {
    const extra = { ...mistakes[1], id: "cmp-copy" };
    expect(checkMistakes([...mistakes, extra], items, refs)).toEqual(["cmp-copy: is not used by any option", `cmp-copy: has the same name as ${mistakes[1].id}`]);
  });
});

describe("cara keliru yang dihitung per angka", () => {
  it("membandingkan bilangan", () => {
    expect(evaluate("skip_zero(4780, 4807, 4087, 4708)")).toBe(4780);
    expect(evaluate("last_two(4780, 4807, 4087, 4708)")).toBe(4087);
    expect(evaluate("last_digit(4780, 4807, 4087, 4708)")).toBe(4708);
    expect(evaluate("sort_skip_zero(560, 506, 605)")).toEqual([506, 605, 560]);
    expect(() => evaluate("last_two(107, 207)")).toThrow("does not single out");
  });
  it("menyimpan, meminjam, dan membagi", () => {
    expect([evaluate("no_carry(268, 157)"), evaluate("smaller_from_larger(502, 178)")]).toEqual([315, 476]);
    expect([evaluate("no_carry(268, 57)"), evaluate("smaller_from_larger(120, 47)")]).toEqual([215, 127]);
    expect([evaluate("drop_remainder(96, 4)"), evaluate("copy_ones(96, 4)")]).toEqual([21, 26]);
  });
});
