import { describe, expect, it } from "vitest";
import ch1 from "@/content/grade-7/ch1-integers.json";
import ch4 from "@/content/grade-7/ch4-algebraic-expressions.json";
import map from "@/content/grade-7/map.json";
import { mistakes } from "@/content/grade-7/mistakes.json";
import { checkChapter, checkItem as check, checkMap, evaluate, numbersIn, wrongEquations } from "@/lib/content-check";
import { files, forStudent, getQuestions, getVersions, pickQuestionIds, readySkillIds } from "@/lib/content";
import { stillReviewed } from "@/lib/review";
import type { Block, ChapterFile, GradeMap, Item } from "@/lib/types";

const file = ch1 as unknown as ChapterFile;
const grade7 = map as unknown as GradeMap;
const file4 = ch4 as unknown as ChapterFile;
const checkItem = (item: Item, grade: GradeMap) => check(item, grade, mistakes);
const copy = (id: string) => structuredClone([...file.items, ...file4.items].find((i) => i.id === id)) as Item;

describe.each(files.map((f) => [f.chapter, f] as const))("isi %s", (_, chapter) => {
  it("peta dasar dan susunan bab lengkap", () => {
    expect(checkMap(grade7)).toEqual([]);
    expect(checkChapter(chapter, grade7)).toEqual([]);
    // Per materi: 3 nomor kuis dalam 2 versi, 1 lembar, dan 2 soal terakhir. Bab 3 memakai kuis pecahan senilai dari Bab 2.
    expect(chapter.items).toHaveLength(chapter.chapter === "g7-ch3" ? 19 : 27);
  });
  it.each(chapter.items.map((i) => [i.id, i] as const))("%s lolos cek", (_, item) => {
    expect(checkItem(item, grade7)).toEqual([]);
    expect(["auto_passed", "human_reviewed"], item.review_note).toContain(item.status);
    if (item.status === "human_reviewed") expect(stillReviewed(item), "isi berubah setelah diperiksa").toBe(true);
  });
});

it("bagian terakhir setiap latihan menyebut babnya", () => {
  for (const f of files) {
    const c = grade7.chapters.find((x) => x.id === f.chapter)!;
    for (const b of f.items.flatMap((i) => i.blocks ?? []).filter((x) => x.kind === "next")) {
      expect([b.heading_en, b.heading_id]).toEqual([`You will use this in Chapter ${c.number}: ${c.title_en}`, `Nanti dipakai di Bab ${c.number}: ${c.title_id}`]);
    }
  }
});

describe("contoh angka setiap materi", () => {
  const squeeze = (s: string) => s.replace(/\s/g, "");
  const quizzed = files.flatMap((f) => f.items).filter((i) => i.type !== "bridge").flatMap((i) => [i.text_id, ...i.options!.map((o) => o.text_id)]).map(squeeze);
  it.each(readySkillIds(7))("%s punya contoh yang benar dan bukan soal kuis", (id) => {
    const { example } = grade7.skills.find((s) => s.id === id)!;
    expect(example).toBeTruthy();
    expect(wrongEquations(example!, "id")).toEqual([]);
    // Guru bisa membuka halaman ini di depan kelas, jadi contohnya tidak boleh membocorkan soal.
    for (const text of quizzed) expect(text).not.toContain(squeeze(example!));
  });
});

describe("huruf aljabar di Bab 4", () => {
  // Huruf tunggal seperti x, atau yang menempel pada angka seperti 3x. "a" adalah kata dalam bahasa Inggris, "A" nama titik.
  const letter = /\d[a-z]|(?<![a-z])[b-z](?![a-z])/i;
  const shown = (o: { text_en: string; text_id: string }) => Object.entries(o).filter(([k]) => /_(en|id)$/.test(k)).map(([, v]) => v as unknown as string);
  it("tidak ada di soal kuis dan soal cek", () => {
    for (const q of file4.items.filter((i) => i.type !== "bridge"))
      for (const o of [q, ...q.options!, ...q.solution_steps!]) for (const s of shown(o)) expect(s, q.id).not.toMatch(letter);
  });
  it("di jembatan hanya ada di bagian akhir yang mengaitkan ke bab baru", () => {
    for (const b of file4.items.filter((i) => i.type === "bridge")) {
      expect(b.blocks!.map((x) => x.kind).indexOf("next"), b.id).toBe(b.blocks!.length - 1);
      for (const s of shown(b)) expect(s, b.id).not.toMatch(letter);
      for (const block of b.blocks!) {
        if (block.kind === "next") for (const s of [block.text_en, block.text_id]) expect(s, b.id).toMatch(letter);
        else for (const s of shown(block)) expect(s, b.id).not.toMatch(letter);
      }
    }
  });
});

describe("setiap langkah hitungan di baris sendiri", () => {
  /** Baris yang memuat dua hitungan, misalnya "Satuan: 8 + 7 = 15. Puluhan: 6 + 5 = 11." */
  const crowded = (text = "") => text.split("\n").filter((line) => line.split(/[.,;](?=\s|$)/).filter((part) => part.includes("=")).length > 1);
  it("di contoh, jawaban latihan, cara mengerjakan, dan bagian bab baru, dua bahasa", () => {
    for (const i of files.flatMap((f) => f.items)) {
      const texts = [...(i.solution_steps ?? []).flatMap((s) => [s.text_en, s.text_id]), ...(i.blocks ?? []).flatMap((b) => [...(b.kind === "example" || b.kind === "next" ? [b.text_en, b.text_id] : []), b.answer_en, b.answer_id])];
      for (const text of texts) expect(crowded(text), i.id).toEqual([]);
    }
  });
  it("menangkap dua hitungan dalam satu baris", () => expect(crowded("Satuan: 8 + 7 = 15. Tulis 5, simpan 1. Puluhan: 6 + 5 = 11.")).toHaveLength(1));
});

describe("pemeriksa menangkap kesalahan", () => {
  it("tanda minus hilang atau salah tempat", () => {
    const option = copy("g7-ch4-int-q1");
    option.options![1].text_id = "3";
    expect(checkItem(option, grade7).join()).toContain("option b: text_id does not match");
    const question = { ...copy("g7-ch4-int-q3"), text_en: "What is 3 × 7?", text_id: "Berapa hasil 3 × 7?" };
    expect(checkItem(question, grade7).join()).toContain("step 1: -3 is not in the question");
    const step = copy("g7-ch4-int-q3");
    step.solution_steps![0].text_id = "Hasilnya 21.";
    expect(checkItem(step, grade7).join()).toContain("text_id does not show the result");
  });
  it("persamaan salah di teks penjelasan", () => {
    const item = copy("g7-ch4-dis-b1");
    item.blocks![1].text_id = item.blocks![1].text_id.replace("= 80 + 12", "= 80 + 13");
    expect(checkItem(item, grade7).join()).toContain("is not true (id)");
  });
  it("pilihan berupa hitungan tidak cocok dengan nilainya", () => {
    const item = copy("g7-ch4-dis-q2");
    item.options![0].text_en = "5 × 20 − 3";
    expect(checkItem(item, grade7).join()).toContain("option a: text_en does not match");
    item.options![2].value = 116;
    expect(checkItem(item, grade7).join()).toContain("5 * 20 + 5 * 3 is 115, not 116");
  });
  it("kunci salah", () => {
    expect(checkItem({ ...copy("g7-ch1-add-q1"), answer: "a" }, grade7).join()).toContain("answer differs");
  });
  it("langkah salah hitung", () => {
    const item = copy("g7-ch1-mul-q3");
    item.solution_steps![0].value = 73;
    expect(checkItem(item, grade7).join()).toContain("6 * 12 is 72");
  });
  it("memecah angka soal boleh, asal jumlahnya kembali ke angka itu", () => {
    const item = copy("g7-ch1-mul-q2");
    expect(item.solution_steps![0].expr).toBe("80 + 16");
    expect(checkItem(item, grade7)).toEqual([]);
    Object.assign(item.solution_steps![0], { expr: "70 + 16", value: 86, text_en: "Split it into 70 and 16: 86.", text_id: "Pecah menjadi 70 dan 16: 86." });
    expect(checkItem(item, grade7).join()).toContain("step 1: 70 is not in the question");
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
  it("soal versi B hilang, atau tidak punya versi A", () => {
    const without = (id: string) => checkChapter({ ...file, items: file.items.filter((i) => i.id !== id) }, grade7).join();
    expect(without("g7-ch1-cmp-q2b")).toContain("needs 3 quiz items in versions A and B");
    expect(without("g7-ch1-cmp-q2")).toContain("g7-ch1-cmp-q2b: has no version A");
  });
  it("gambar tidak cocok dengan jawaban", () => {
    const item = copy("g7-ch1-cmp-q2");
    Object.assign(item.figure!, { tick: 6 });
    expect(checkItem(item, grade7).join()).toContain("figure does not show");
  });
  it("panah di gambar tidak mulai dari bilangan di teksnya", () => {
    const item = copy("g7-ch4-int-b1");
    expect(checkItem(item, grade7)).toEqual([]);
    Object.assign(item.blocks!.find((b) => b.figure)!.figure!, { from: 8 });
    expect(checkItem(item, grade7).join()).toContain("arrow does not start at a number in the text");
  });
  it("susunan ke bawah tidak cocok dengan judulnya, atau bilangan kecilnya di atas", () => {
    const change = (part: object) => {
      const item = copy("g7-ch1-add-b1");
      Object.assign(item.blocks!.find((b) => b.heading_en?.includes("403"))!.figure!, part);
      return checkItem(item, grade7).join();
    };
    expect(change({})).toBe("");
    expect(change({ b: 176 })).toContain("columns do not match heading_id");
    expect(change({ op: "+" })).toContain("columns are not recalculated");
    expect(change({ a: 167, b: 403 })).toContain("the larger one on top");
  });
  it("susunan jawaban latihan tidak cocok dengan soalnya, atau tampil sebelum jawabannya dibuka", () => {
    const change = (edit: (b: Block) => void) => {
      const item = copy("g7-ch1-add-b1");
      edit(item.blocks!.find((b) => b.text_en.includes("285 + 347"))!);
      return checkItem(item, grade7).join();
    };
    expect(change(() => {})).toBe("");
    expect(change((b) => (b.answer_figure!.b = 374))).toContain("columns do not match text_id");
    expect(change((b) => Object.assign(b, { figure: b.answer_figure }))).toContain("must wait until the answer is shown");
  });
});

describe("pecahan, persen, dan gambar", () => {
  it("menghitung ulang persamaan berisi pecahan, persen, derajat, dan rasio", () => {
    expect(wrongEquations("1/2 + 1/4 = 3/4. Jadi 3/4 ÷ 1/2 = 3/2, 25% = 0,25, 180° − 65° = 115°, dan 10 : 15 = 2 : 3.", "id")).toEqual([]);
    expect(wrongEquations("−1/2 + 1/3 = −1/6", "en")).toEqual([]);
    for (const wrong of ["1/2 + 1/4 = 2/6", "25% = 0.4", "180° − 65° = 125°", "10 : 15 = 3 : 2"]) expect(wrongEquations(wrong, "en"), wrong).toHaveLength(1);
  });
  const change = (id: string, edit: (i: Item) => void) => {
    const item = structuredClone(files.flatMap((f) => f.items).find((i) => i.id === id)!);
    edit(item);
    return check(item, grade7, mistakes).join();
  };
  it("gambar yang tidak cocok dengan kuncinya atau tidak bisa dibaca", () => {
    expect(change("g7-ch5-ang-q1", () => {})).toBe("");
    expect(change("g7-ch5-ang-q1", (i) => Object.assign(i.figure!, { to: 90 }))).toContain("figure does not show the answer");
    expect(change("g7-ch5-ang-q1", (i) => Object.assign(i.figure!, { from: 25 }))).toContain("multiples of 10");
    expect(change("g7-ch5-alt-q2", (i) => Object.assign(i.figure!, { parts: [45, 75, null] }))).toContain("figure does not show the answer");
    expect(change("g7-ch6-aft-q1", (i) => Object.assign(i.figure!, { parts: [300, 60, null] }))).toContain("angles do not fit");
    expect(change("g7-ch6-dat-q1", (i) => Object.assign(i.figure!, { step: 20 }))).toContain("cannot be read");
  });
  it("pilihan pecahan yang teksnya berbeda dari nilainya", () => {
    expect(change("g7-ch2-feq-q3", (i) => (i.options!.find((o) => o.id === i.answer)!.text_id = "9/12"))).toContain("text_id does not match");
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
    expect(() => evaluate("constructor(1)")).toThrow();
  });
  it("membaca angka gaya Inggris dan Indonesia", () => {
    expect(numbersIn("4,807 and 1.5", "en")).toEqual([4807, 1.5]);
    expect(numbersIn("4.807 dan 1,5", "id")).toEqual([4807, 1.5]);
  });
  it("membedakan bilangan negatif dan pengurangan", () => {
    expect(numbersIn("4 − (−6) = 10", "id")).toEqual([4, -6, 10]);
    expect(numbersIn("−8 + 5 = −3.", "en")).toEqual([-8, 5, -3]);
    expect(numbersIn("5 − 3", "en")).toEqual([5, 3]);
  });
  it("menghitung ulang persamaan di teks", () => {
    expect(wrongEquations("Jadi 4 × 20 + 4 × 3 = 80 + 12 = 92. Lalu 1.000 ÷ 4 = 250.", "id")).toEqual([]);
    expect(wrongEquations("6 × 10 + 6 × □ = 84, 3x − 5x = −2x, and x = 5, so 2 × 5 = 10.", "en")).toEqual([]);
    expect(wrongEquations("Jika x − 5 = 10, maka x = 15. Lalu 10 = 2x.", "id")).toEqual([]);
    expect(wrongEquations("Then −3 × 7 = 21.", "en")).toEqual(['"−3 × 7 = 21" is not true']);
  });
});

describe.each(files.map((f) => f.chapter))("kuis %s", (id) => {
  const picked = grade7.chapters.find((c) => c.id === id)!.skills.slice(0, 3);
  const ids = pickQuestionIds(picked);
  it("tiga dasar teratasnya siap", () => expect(readySkillIds(7)).toEqual(expect.arrayContaining(picked)));
  it("berisi 9 soal, 3 untuk setiap dasar", () => {
    const skills = getQuestions(ids).map((q) => q.skill);
    expect(ids).toHaveLength(9);
    expect(new Set(ids).size).toBe(9);
    for (const s of picked) expect(skills.filter((x) => x === s)).toHaveLength(3);
  });
  it("tidak mengirim kunci, langkah, atau nama dasar ke siswa", () => {
    const sent = JSON.stringify(getVersions(ids).map((versions) => versions.map(forStudent)));
    for (const secret of ["answer", "solution_steps", "skill", "value", "expr", "status", "version"]) expect(sent).not.toContain(`"${secret}"`);
  });
});
