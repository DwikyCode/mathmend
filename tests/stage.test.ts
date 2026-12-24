import { describe, expect, it } from "vitest";
import { openingFor, readerOf } from "@/lib/stage";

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
