import { describe, expect, it } from "vitest";
import { nextAction } from "@/lib/next-action";

describe("tindakan berikutnya sebuah kelas", () => {
  const quiz = (finished: number, isOpen = true) => ({ finished, isOpen });
  it("kelas tanpa siswa: tambah siswa dulu", () => {
    expect(nextAction(0, null)).toBe("students");
    expect(nextAction(0, quiz(0))).toBe("students");
  });
  it("belum ada kuis: buat kuis", () => expect(nextAction(24, null)).toBe("quiz"));
  it("belum ada siswa yang selesai: salin link kuis", () => expect(nextAction(24, quiz(0))).toBe("copy"));
  it("sudah ada yang selesai: lihat hasil", () => {
    expect(nextAction(24, quiz(1))).toBe("results");
    expect(nextAction(24, quiz(24, false))).toBe("results");
  });
  it("link kuis yang sudah ditutup tidak ditawarkan", () => expect(nextAction(24, quiz(0, false))).toBe("results"));
});
