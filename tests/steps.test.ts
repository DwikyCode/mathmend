import { describe, expect, it } from "vitest";
import ch1 from "@/content/grade-7/ch1-integers.json";
import ch4 from "@/content/grade-7/ch4-algebraic-expressions.json";
import { columnSum, holdStep } from "@/lib/steps";
import type { ChapterFile } from "@/lib/types";

/** Baris susunan dari kiri ke kanan, titik berarti kosong. */
const rows = (a: number, op: "+" | "-", b: number) => {
  const columns = columnSum({ type: "columns", a, op, b }).reverse();
  return (["small", "top", "bottom", "result"] as const).map((row) => columns.map((c) => c[row] ?? ".").join(" "));
};

describe("susunan ke bawah", () => {
  it("menyimpan sekali, dua kali, dan tidak sama sekali", () => {
    expect(rows(47, "+", 25)).toEqual(["1 .", "4 7", "2 5", "7 2"]);
    expect(rows(376, "+", 158)).toEqual(["1 1 .", "3 7 6", "1 5 8", "5 3 4"]);
    expect(rows(21, "+", 34)).toEqual([". .", "2 1", "3 4", "5 5"]);
  });
  it("hasilnya lebih panjang, atau bilangan kedua lebih pendek", () => {
    expect(rows(95, "+", 7)).toEqual(["1 1 .", ". 9 5", ". . 7", "1 0 2"]);
    expect(rows(104, "+", 17)).toEqual([". 1 .", "1 0 4", ". 1 7", "1 2 1"]);
  });
  it("meminjam sekali, dua kali, dan melewati angka 0", () => {
    expect(rows(52, "-", 27)).toEqual(["4 12", "5 2", "2 7", "2 5"]);
    expect(rows(327, "-", 148)).toEqual(["2 11 17", "3 2 7", "1 4 8", "1 7 9"]);
    expect(rows(403, "-", 167)).toEqual(["3 9 13", "4 0 3", "1 6 7", "2 3 6"]);
    expect(rows(1000, "-", 1)).toEqual(["0 9 9 10", "1 0 0 0", ". . . 1", ". 9 9 9"]);
  });
  it("setiap kolom benar untuk semua pasangan bilangan sampai 130", () => {
    for (let a = 1; a <= 130; a++) for (let b = 1; b <= a; b++) for (const op of ["+", "-"] as const) {
      const columns = columnSum({ type: "columns", a, op, b });
      expect(columns.reduce((sum, c, i) => sum + (c.result ?? 0) * 10 ** i, 0), `${a} ${op} ${b}`).toBe(op === "+" ? a + b : a - b);
      for (const c of columns) {
        expect(c.value % 10, `${a} ${op} ${b}`).toBe(c.result ?? 0);
        expect(c.value, `${a} ${op} ${b}`).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe("persamaan tidak terpotong di ujung baris", () => {
  const show = (s: string) => holdStep(s).replaceAll("\u00a0", "_");
  it("satu persamaan utuh, kata di sekitarnya tetap boleh terpotong", () => {
    expect(show("Kalikan bagian pertama: 30 × 7 = 210.")).toBe("Kalikan bagian pertama: 30_×_7_=_210.");
    expect(show("Untuk 5 − (−2), mulai dari 5")).toBe("Untuk 5_−_(−2), mulai dari_5");
    expect(show("Jadi 3(x + 2) = 3x + 6.")).toBe("Jadi 3(x_+_2)_=_3x_+_6.");
    expect(show("Satuan: 7 + 5 = 12, simpan 1.")).toBe("Satuan: 7_+_5_=_12, simpan_1.");
  });
  it("bilangan di akhir kalimat tidak sendirian di baris baru", () => expect(show("Kamu melewati 0 dan berhenti di −2.")).toBe("Kamu melewati 0 dan berhenti di_−2."));
  it("yang terlalu panjang hanya terpotong sebelum sama dengan", () => expect(show("12 × 10 + 12 × 14 = 120 + 168 = 288 + 0")).toBe("12_×_10_+_12_×_14 =_120_+_168 =_288_+_0"));
  it("di semua lembar, tidak ada hitungan yang bisa terpotong di tengah", () => {
    for (const i of [ch1, ch4].flatMap((c) => (c as unknown as ChapterFile).items)) for (const b of i.blocks ?? [])
      for (const text of [b.text_en, b.text_id, b.answer_en ?? "", b.answer_id ?? ""]) expect(holdStep(text), i.id).not.toMatch(/ [+−×÷] | = /);
  });
});
