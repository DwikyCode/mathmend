import { describe, expect, it } from "vitest";
import { nextAction, stepNext, stepPath, stepsDone } from "@/lib/next-action";

const quiz = (finished: number, more: { isOpen?: boolean; shared?: boolean } = {}) => ({ finished, isOpen: true, shared: false, ...more });

describe("yang perlu dikerjakan guru sekarang", () => {
  it("kelas tanpa siswa: tambah siswa dulu", () => {
    expect(nextAction(0, null)).toBe("students");
    expect(nextAction(0, quiz(0))).toBe("students");
  });
  it("belum ada kuis: buat kuis", () => expect(nextAction(24, null)).toBe("quiz"));
  it("belum setengah kelas selesai: bagikan kuis", () => {
    for (const n of [0, 1, 11]) expect(nextAction(24, quiz(n))).toBe(1);
  });
  it("setengah kelas selesai: lihat hasil", () => {
    for (const n of [12, 24]) expect(nextAction(24, quiz(n))).toBe(2);
  });
  it("kuis yang ditutup: lihat hasil kalau sudah ada yang selesai", () => {
    expect(nextAction(24, quiz(1, { isOpen: false }))).toBe(2);
    expect(nextAction(24, quiz(0, { isOpen: false }))).toBe(1);
  });
  it("latihan sudah dibagikan: kembali melihat hasil", () => {
    expect(nextAction(24, quiz(3, { shared: true }))).toBe(2);
    expect(nextAction(24, quiz(24, { shared: true }))).toBe(2);
  });
});

describe("langkah yang diberi centang", () => {
  it("langkah 1 setelah setengah kelas selesai", () => {
    expect(stepsDone(24, quiz(11), 1)).toEqual([]);
    expect(stepsDone(24, quiz(12), 1)).toEqual([1]);
    expect(stepsDone(24, quiz(12), 2)).toEqual([1]);
  });
  it("langkah 2 begitu guru berada di langkah 3, asalkan kuisnya sudah cukup dikerjakan", () => {
    expect(stepsDone(24, quiz(12), 3)).toEqual([1, 2]);
    expect(stepsDone(24, quiz(3), 3)).toEqual([]);
  });
  it("semuanya setelah latihan dibagikan", () => {
    for (const at of [1, 2, 3, null] as const) expect(stepsDone(24, quiz(21, { shared: true }), at)).toEqual([1, 2, 3]);
  });
});

describe("langkah yang bertanda Berikutnya", () => {
  it("langkah 3 baru ditandai setelah ada siswa yang selesai kuis", () => {
    expect(stepNext(24, quiz(0), 2)).toBeUndefined();
    expect(stepNext(24, quiz(1), 2)).toBe(3);
    expect(stepNext(24, quiz(0), 1)).toBe(2);
    expect(stepNext(24, quiz(12), 1)).toBe(2);
  });
  it("tidak ada lagi setelah latihan dibagikan, dan di luar langkah mulai dari yang belum selesai", () => {
    expect(stepNext(24, quiz(21, { shared: true }), 2)).toBeUndefined();
    expect(stepNext(24, quiz(12), null)).toBe(2);
    expect(stepNext(24, null, 1)).toBe(2);
  });
});

it("alamat setiap langkah", () => {
  expect(([1, 2, 3] as const).map((n) => stepPath("a", "b", n))).toEqual(["/classes/a/quizzes/b/share", "/classes/a/quizzes/b", "/classes/a/quizzes/b/bridges"]);
});
