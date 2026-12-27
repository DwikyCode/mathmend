import { expect, it } from "vitest";
import { boxAt, LETTERS, marksAt, SHEET, sheetHeight, UPRIGHT } from "@/lib/answer-sheet";

// Kuis berisi 1 sampai 4 materi, masing-masing 3 soal.
it.each([3, 6, 9, 12])("%i soal: setiap kotak punya ruang untuk dilingkari dan tidak menyentuh kotak atau tanda sudut lain", (total) => {
  const boxes = Array.from({ length: total }, (_, n) => LETTERS.map((_, l) => boxAt(n, l, total))).flat();
  const half = SHEET.box / 2;
  expect(boxes).toHaveLength(total * 4);
  for (const [i, b] of boxes.entries()) {
    expect(b.x - half).toBeGreaterThan(SHEET.mark);
    expect(b.x + half + 5).toBeLessThanOrEqual(SHEET.width);
    expect(b.y - half).toBeGreaterThan(SHEET.top);
    expect(b.y + half).toBeLessThan(sheetHeight(total) - SHEET.mark);
    // Jarak bersih antarkotak minimal 5 mm.
    for (const other of boxes.slice(i + 1)) expect(Math.max(Math.abs(b.x - other.x), Math.abs(b.y - other.y)) - SHEET.box).toBeGreaterThanOrEqual(5);
  }
});
it("tabel paling besar tetap muat di satu halaman A4, dan tanda arahnya hanya di kiri atas", () => {
  expect(sheetHeight(12)).toBeLessThan(260);
  expect(marksAt(9)).toHaveLength(4);
  expect(UPRIGHT.x).toBeGreaterThan(SHEET.mark);
});
