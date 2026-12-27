import { describe, expect, it } from "vitest";
import { agrees, buildQuestion, buildSheet, fraction, neat, pretty, show, type RawQuestion, type RawSheet } from "@/lib/ai/build";
import { quoted, readJournals } from "@/lib/ai/journals";

const raw: RawQuestion = {
  text_en: "What is 4 + 3 × 5?", text_id: "Berapa hasil 4 + 3 × 5?", answer: "4 + 3 * 5", style: "number", suffix: "",
  wrong: [
    { calc: "(4 + 3) * 5", way_en: "add before multiplying", way_id: "menjumlahkan sebelum mengalikan" },
    { calc: "4 * 5 + 3", way_en: "multiply the wrong pair", way_id: "mengalikan pasangan yang salah" },
    { calc: "4 + 3 + 5", way_en: "add all numbers", way_id: "menjumlahkan semua bilangan" },
  ],
  steps: [{ calc: "3 * 5", note_en: "Multiply first", note_id: "Kalikan dulu" }, { calc: "4 + 15", note_en: "Then add", note_id: "Lalu jumlahkan" }],
};
const place = { id: "$-1-q1", skill: "$-1", type: "quiz", order: 1, at: 2 } as const;
const build = (change: Partial<RawQuestion>) => buildQuestion({ ...raw, ...change }, place);

describe("soal dari AI", () => {
  it("kunci, pilihan, dan langkahnya dihitung komputer", () => {
    const { item, mistakes } = build({});
    expect([item.answer, item.options!.map((o) => o.text_id)]).toEqual(["c", ["35", "23", "19", "12"]]);
    expect(item.solution_steps!.map((s) => s.text_id)).toEqual(["Kalikan dulu: 3 × 5 = 15.", "Lalu jumlahkan: 4 + 15 = 19."]);
    expect(mistakes).toHaveLength(3);
    expect(item.options!.find((o) => o.id === "c")!.mistake).toBeUndefined();
  });
  it("ditolak kalau langkahnya tidak sampai ke jawaban", () => {
    const roses = { text_en: "4 beds share 15 roses. How many roses are in each bed?", text_id: "15 mawar dibagi ke 4 petak. Berapa mawar di setiap petak?", answer: "15 / 4", steps: [{ calc: "15 / 4", note_en: "Divide", note_id: "Bagi" }] };
    expect(() => build(roses)).toThrow("not whole");
    expect(() => build({ answer: "4 + 3 * 6" })).toThrow("do not reach the answer");
    expect(() => build({ steps: raw.steps.slice(0, 1) })).toThrow("do not reach the answer");
  });
  it("ditolak kalau angkanya berbeda antarbahasa, bukan dari soal, atau perlu gambar", () => {
    expect(() => build({ text_id: "Berapa hasil 4 + 3 × 6?" })).toThrow("numbers differ");
    expect(() => build({ steps: [{ ...raw.steps[0], calc: "17.77 + 1.23" }] })).toThrow("not in the question");
    expect(() => build({ text_en: "Look at the graph. What is 4 + 3 × 5?", text_id: "Lihat grafik. Berapa hasil 4 + 3 × 5?" })).toThrow("needs a picture");
  });
  it("pilihan yang hasilnya sama dilewati, dan ditolak kalau yang berbeda kurang dari tiga", () => {
    const extra = { calc: "19 * 1", way_en: "keep the total", way_id: "menulis jumlahnya" };
    expect(build({ wrong: [{ calc: "20 * 1", way_en: "add one extra", way_id: "menambah satu ekstra" }, ...raw.wrong] }).item.options!.map((o) => o.value)).not.toContain(20);
    expect(build({ wrong: [extra, ...raw.wrong] }).item.options!.map((o) => o.value).sort()).toEqual([12, 19, 23, 35]);
    expect(() => build({ wrong: [extra, raw.wrong[0]] })).toThrow("fewer than 3");
  });
  it("hitungan dari AI hanya boleh berisi angka dan operasi", () => {
    for (const calc of ["process.exit()", "2x + 3", "max(1, 2)", "1 / 0", ""]) expect(() => build({ answer: calc }), calc).toThrow();
  });
  it("pecahan, desimal, dan bilangan negatif ditulis seperti di buku", () => {
    const half = build({
      text_en: "What is 1/2 + 1/3?", text_id: "Berapa hasil 1/2 + 1/3?", answer: "1/2 + 1/3", style: "fraction",
      wrong: [{ ...raw.wrong[0], calc: "2/5" }, { ...raw.wrong[1], calc: "1/6" }, { ...raw.wrong[2], calc: "2/6" }], steps: [{ calc: "1/2 + 1/3", note_en: "Add", note_id: "Jumlahkan" }],
    });
    expect(half.item.options!.map((o) => o.text_en)).toEqual(["2/5", "1/6", "5/6", "1/3"]);
    expect([show(-1234.5, "id"), show(1234.5, "en"), fraction(-0.75)]).toEqual(["−1.234,5", "1,234.5", [-3, 4]]);
    expect(neat("What is ‑7 + 4 and 12 ÷ (‑3) and 9 - 5?")).toBe("What is −7 + 4 and 12 ÷ (−3) and 9 − 5?");
  });
  it("latihannya punya penjelasan, contoh, coba sendiri, dan kaitan ke bab baru", () => {
    const two = (t: string) => ({ text_en: t, text_id: t, answer: "4 + 3 * 5", steps: raw.steps });
    const sheet: RawSheet = { goal_en: "Goal: a", goal_id: "Tujuan: a", idea_title_en: "b", idea_title_id: "b", idea_en: "c", idea_id: "c", use_en: "d", use_id: "d", examples: [two("4 + 3 × 5"), two("4 + 3 × 5")], tries: [two("4 + 3 × 5"), two("4 + 3 × 5")] };
    expect(buildSheet(sheet, "$-1-b1", "$-1").blocks!.map((b) => b.kind)).toEqual(["explain", "example", "example", "try", "try", "next"]);
    // Contoh yang berhenti sebelum tandanya diberi, misalnya −3 − 8 berhenti di 3 + 8 = 11.
    const stop = { text_en: "−3 − 8", text_id: "−3 − 8", answer: "-3 - 8", steps: [{ calc: "3 + 8", note_en: "Add", note_id: "Jumlahkan" }] };
    expect(() => buildSheet({ ...sheet, examples: [stop, stop] }, "$-1-b1", "$-1")).toThrow("do not reach the answer");
  });
  it("hitungannya ditulis seperti di buku, dan jawaban AI kedua dibandingkan dengan hitungan komputer", () => {
    expect(["-7 * -2", "3/4 * 5", "12 / 4 - 1.5", "2 * (3 - -4)", "-(3 + 2)", "(-6) + 9", "5 - 8", "3/5 - 2/5"].map((c) => pretty(c, "id", true))).toEqual(["−7 × (−2)", "3/4 × 5", "12 ÷ 4 − 1,5", "2 × (3 − (−4))", "−(3 + 2)", "(−6) + 9", "5 − 8", "3/5 − 2/5"]);
    expect(pretty("56/7", "id")).toBe("56 ÷ 7");
    expect(() => build({ text_en: "Berapa hasil dari 4 + 3 × 5?" })).toThrow("swapped");
    expect([agrees("3/4", 0.75), agrees("−11", -11), agrees("11", -11), agrees("none", 0)]).toEqual([true, true, false, false]);
  });
});

describe("jurnal", () => {
  const [j] = readJournals([{ id: "EJ123", title: "Teachers&apos; Work", author: ["Ayu, B.", "Citra, D."], description: "Students often add the numerators and the denominators separately.", publicationdateyear: 2020 }, { id: "bukan-eric", title: "x", description: "y", publicationdateyear: 2020 }]);
  it("judul dan tautannya dari ERIC, dan yang tidak lengkap dilewati", () => {
    expect(j).toMatchObject({ title: "Teachers' Work", authors: "Ayu et al.", url: "https://eric.ed.gov/?id=EJ123" });
  });
  it("kutipan harus benar-benar ada di abstrak", () => {
    expect(quoted(j, "add the numerators and the denominators")).toBe(true);
    expect(quoted(j, "students always add the denominators first")).toBe(false);
    expect(quoted(j, "Students often")).toBe(false);
  });
});
