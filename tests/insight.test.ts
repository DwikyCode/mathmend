import { describe, expect, it } from "vitest";
import { numbers as blueprint } from "@/content/grade-7/blueprint.json";
import { getBridge, getChecks, getVersions, pickQuestionIds } from "@/lib/content";
import { classInsight } from "@/lib/insight";
import { studentNote } from "@/lib/note";
import { noteAfter, sheetScreens } from "@/lib/screens";
import type { Answers } from "@/lib/types";

const [INT, ORD, DIS] = ["integer-operations", "order-of-operations", "distributive-property"];
const quiz = { question_ids: pickQuestionIds([INT, ORD, DIS]), chapter_id: "g7-ch4" };
const numbers = getVersions(quiz.question_ids);
const wrongOf = (id: string, mistake: string): Answers => {
  const q = numbers.flat().find((x) => x.id === id)!;
  return { [id]: q.options!.find((o) => o.mistake === mistake)!.id };
};
const paper = (student_id: string, answers: Answers, submitted_at: string | null = "2026-12-25") => ({ student_id, answers, submitted_at });

describe("pola di halaman hasil", () => {
  const answers = wrongOf("g7-ch4-ord-q2", "ord-left-to-right");
  const ids = ["a", "b", "c", "d", "e"];
  const five = ids.map((s) => paper(s, answers));

  it("memuat kalimat, contoh, dan pertanyaan untuk nomor itu", () => {
    const [p] = classInsight(quiz, ids, five, [], ORD, true).patterns;
    expect(p).toMatchObject({ students: 5, teacher_id: "menghitung dari kiri ke kanan", teacher_en: "work from left to right", example: { text_id: "20 − 12 ÷ 4 dijawab 2.", text_en: "20 − 12 ÷ 4 was answered 2." }, after: null });
    expect(p.question_id).toBe("Di 20 − 12 ÷ 4, kenapa 12 ÷ 4 dihitung lebih dulu?");
  });
  it("menunggu setengah kelas selesai, dan melewati siswa yang dihapus atau belum mengirim", () => {
    expect(classInsight(quiz, ids, five, [], ORD, false).patterns).toEqual([]);
    expect(classInsight(quiz, ids.slice(1), five, [], ORD, true).patterns).toEqual([]);
    expect(classInsight(quiz, ids, [...five.slice(1), paper("a", answers, null)], [], ORD, true).patterns).toEqual([]);
  });
  it("contohnya tidak ditulis kalau semua siswa mendapat versi B", () => {
    const b = ids.map((s) => paper(s, wrongOf("g7-ch4-ord-q2b", "ord-left-to-right")));
    expect(classInsight(quiz, ids, b, [], ORD, true).patterns[0].example).toBeNull();
  });
  it("setelah latihan, menghitung jawaban yang masih cocok dan menandainya di siswa itu", () => {
    const check = getChecks(ORD, "g7-ch4").find((q) => q.options!.some((o) => o.mistake === "ord-left-to-right"))!;
    const again = { [check.id]: check.options!.find((o) => o.mistake === "ord-left-to-right")!.id };
    const opened = [{ ...paper("a", again), skill_id: ORD }, { ...paper("b", { [check.id]: check.answer! }), skill_id: ORD }, { ...paper("c", again, null), skill_id: ORD }];
    const { patterns, wrong } = classInsight(quiz, ids, five, opened, ORD, true);
    expect(patterns[0].after).toEqual({ done: 2, still: 1 });
    expect(["a", "b", "c"].map((s) => wrong[s][0].still)).toEqual([true, false, null]);
  });
});

describe("penjelasan di latihan siswa", () => {
  it("memilih kesalahan yang paling sering di materi itu, lalu nomor yang lebih awal", () => {
    const answers = { ...wrongOf("g7-ch4-ord-q1", "ord-wrong-pair"), ...wrongOf("g7-ch4-ord-q2b", "ord-stops-early"), ...wrongOf("g7-ch4-ord-q3", "ord-stops-early") };
    expect(studentNote(quiz, answers, ORD)).toMatchObject({ text_id: "Berapa hasil 30 − 18 ÷ 3?", why_id: "6 baru hasil sementara. Masih ada satu hitungan yang belum dikerjakan.", see_id: "Contoh: 5 + 2 × 4" });
    expect(studentNote(quiz, { ...wrongOf("g7-ch4-ord-q1", "ord-wrong-pair"), ...wrongOf("g7-ch4-ord-q3", "ord-ignores-brackets") }, ORD)?.why_id).toContain("hasilnya 23");
  });
  it("memakai alasan yang cocok dengan operasinya", () => {
    expect(studentNote(quiz, wrongOf("g7-ch4-int-q3b", "int-ignores-minus"), INT)?.why_id).toBe("Kalau tanda minusnya diabaikan, hasilnya 36. Itu belum tepat karena kedua bilangan berbeda tanda, jadi hasilnya negatif.");
  });
  it("tidak ada kalau materinya benar semua, kosong, atau yang salah materi lain", () => {
    for (const a of [{}, { "g7-ch4-ord-q1": "" }, { "g7-ch4-ord-q1": "c" }, wrongOf("g7-ch4-dis-q1", "dis-writes-product")]) expect(studentNote(quiz, a, ORD)).toBeNull();
  });
  it("tidak mengirim kunci atau nama kesalahan ke siswa", () => {
    const note = studentNote(quiz, wrongOf("g7-ch4-ord-q1", "ord-left-to-right"), ORD);
    expect(Object.keys(note!).sort()).toEqual(["answer_en", "answer_id", "figure", "see_en", "see_id", "text_en", "text_id", "why_en", "why_id"]);
    expect(JSON.stringify(note)).not.toContain("ord-");
  });
});

describe("tempat penjelasannya", () => {
  it("untuk setiap kesalahan di kuis, setelah contoh dan sebelum latihan", () => {
    for (const n of blueprint) for (const m of n.mistakes as { mistake: string; see?: string }[]) {
      const skill = getVersions([n.id])[0][0].skill;
      const screens = sheetScreens(getBridge(skill, null)!.blocks!);
      const at = noteAfter(screens, { see_id: m.see })!;
      const shown = screens.slice(0, at.screen + 1).flat();
      expect(at.screen, m.mistake).toBeLessThan(screens.findIndex((s) => s[0].kind === "try"));
      if (m.see) expect(screens[at.screen].some((b) => b.heading_id === m.see), `${n.id} ${m.mistake}`).toBe(true);
      expect(shown.some((b) => b.kind === "example"), `${n.id} ${m.mistake}`).toBe(true);
    }
  });
  it("tetap punya tempat kalau guru mengganti judulnya, dan hilang kalau contohnya dihapus", () => {
    const block = (kind: "explain" | "example" | "try", h: string) => ({ kind, heading_en: h, heading_id: h, text_en: h, text_id: h });
    const screens = sheetScreens([block("explain", "a"), block("example", "b"), block("explain", "c"), block("example", "d"), block("try", "e")]);
    expect(noteAfter(screens, { see_id: "b" })).toEqual({ screen: 0, block: 1 });
    expect(noteAfter(screens, { see_id: "a" })).toEqual({ screen: 0, block: 1 });
    expect(noteAfter(screens, { see_id: "lama" })).toEqual({ screen: 1, block: 1 });
    expect(noteAfter(sheetScreens([block("explain", "a"), block("try", "e")]), { see_id: "b" })).toBeNull();
  });
});
