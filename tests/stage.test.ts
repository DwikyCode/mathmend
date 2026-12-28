import { describe, expect, it } from "vitest";
import { openingFor, readerOf, reopenAt, startsOver } from "@/lib/stage";

describe("tahap siswa saat membuka link", () => {
  const at = (studentId: string | null, done = false) => ({ studentId, done });
  it("belum ada apa-apa di HP: kuis", () => {
    expect(readerOf(null, null)).toBeNull();
    expect(readerOf(at(null), at(null))).toBeNull();
  });
  it("kuis belum terkirim: tetap di kuis, walaupun ada lembar lama di HP ini", () => {
    expect(readerOf(at("ayu"), null)).toBeNull();
    expect(readerOf(at("ayu"), at("bima", true))).toBeNull();
  });
  it("kuis sudah terkirim: lembar latihan siswa itu, tanpa memilih nama lagi", () => {
    expect(readerOf(at("ayu", true), null)).toBe("ayu");
    expect(readerOf(at("ayu", true), at("ayu"))).toBe("ayu");
  });
  it("lembar yang dibuka tanpa kuis di HP ini dilanjutkan", () => expect(readerOf(at(null), at("citra"))).toBe("citra"));
});

describe("lembar yang dibuka untuk siswa", () => {
  const me = (status: "finished" | "working" | "none", sheet: string | null, checked: number[] = []) => ({
    status, step: { outcome: null, sheet }, sheets: checked.map((correct) => ({ skill: "a", check: { correct, of: 2 } })),
  });
  it("lembar pertama, atau lembar materi berikutnya", () => {
    expect(openingFor(me("finished", "b"), true, true)).toEqual({ open: "b" });
    expect(openingFor(me("finished", "c", [1]), true, true)).toEqual({ open: "c" });
    // Melanjutkan di HP lain juga boleh.
    expect(openingFor(me("finished", "c", [1]), true, false)).toEqual({ open: "c" });
  });
  it("yang belum selesai kuis mengerjakan kuis dulu, kecuali kuisnya sudah ditutup", () => {
    for (const status of ["none", "working"] as const) {
      expect(openingFor(me(status, "b"), true, true)).toEqual({ stop: "quiz" });
      expect(openingFor(me(status, "b"), false, true)).toEqual({ open: "b" });
    }
  });
  it("siswa yang siap tidak mendapat lembar", () => expect(openingFor(me("finished", null), true, true)).toEqual({ stop: "none" }));
  it("semua lembar selesai: layar akhir di HP yang sama, nama terpakai di HP lain", () => {
    expect(openingFor(me("finished", null, [2]), true, true)).toEqual({ stop: "finished" });
    expect(openingFor(me("finished", null, [2]), true, false)).toEqual({ stop: "taken" });
  });
});

describe("latihan dibuka lagi", () => {
  it("berhenti di soal terakhir tanpa menjawab: mulai dari penjelasan", () => {
    expect(reopenAt({ index: 6, answers: {} }, 6)).toBe(0);
    expect(reopenAt({ index: 8, answers: {} }, 6)).toBe(0);
  });
  it("sudah menjawab, atau masih di penjelasan: tetap di tempatnya", () => {
    expect(reopenAt({ index: 7, answers: { a: "b" } }, 6)).toBe(7);
    expect(reopenAt({ index: 3, answers: {} }, 6)).toBe(3);
    expect(reopenAt({ index: 5, answers: {} }, 6)).toBe(5);
  });
  it("guru mengulang latihan yang sedang dikerjakan: materinya sama, tetapi mulai dari awal", () => {
    expect(startsOver({ skill: "a", created: true }, "a")).toBe(true);
    expect(startsOver({ skill: "a", created: false }, "a")).toBe(false);
    expect(startsOver({ skill: "a" }, "a")).toBe(false);
  });
  it("materi baru mulai dari awal; kuis tidak punya materi", () => {
    expect(startsOver({ skill: "b" }, "a")).toBe(true);
    expect(startsOver({ skill: "a" }, null)).toBe(true);
    expect(startsOver({}, null)).toBe(false);
  });
});
