// Menata langkah hitungan: persamaan yang tidak terpotong, dan susunan ke bawah.
import type { ColumnFigure } from "./types.ts";

/** Persamaan terpanjang yang masih muat satu baris di HP selebar 360. */
const FITS = 32;

/**
 * Persamaan di satu baris tidak dipotong di ujung layar: kalau tidak muat, seluruhnya pindah ke baris berikutnya.
 * Persamaan yang terlalu panjang hanya boleh terpotong sebelum tanda sama dengan.
 */
export const holdStep = (line: string) =>
  line
    .replace(/\S+(?: [+−×÷=:] \S+)+/g, (math) => (math.length <= FITS ? math.replaceAll(" ", "\u00a0") : math.replace(/ (?!=)/g, "\u00a0")))
    .replace(/(simpan|carry) (?=\d)/g, "$1\u00a0")
    // Bilangan di akhir kalimat tidak sendirian di baris baru.
    .replace(/ (?=−?\d+\.?$)/, "\u00a0");

/** Isi kotak □ di soal latihan: bilangan di awal jawabannya, misalnya "6" dari "6, karena …". */
export const boxAnswer = (answer: string) => answer.match(/^[−-]?\d+(?:[.,]\d+)?/)?.[0];

/** Soal di susunan ke bawah seperti tertulis di teks, misalnya "403 − 167". */
export const columnText = ({ a, op, b }: ColumnFigure) => `${a} ${op.replace("-", "−")} ${b}`;

export type Column = {
  /** Angka soal di kolom ini. Kosong kalau bilangannya lebih pendek. */
  top: number | null;
  bottom: number | null;
  /** Angka kecil di atas kolom: simpanan, atau nilai angka atas setelah meminjam. */
  small: number | null;
  /** Hitungan kolom ini, misalnya [7, 5, 1] untuk 7 + 5 + 1. */
  terms: number[];
  value: number;
  /** Angka yang ditulis di hasil. Kosong untuk angka 0 di depan. */
  result: number | null;
};

const digit = (n: number, place: number) => (place < String(n).length ? Math.floor(n / 10 ** place) % 10 : null);

/** Kolom-kolom susunan ke bawah, mulai dari satuan. */
export function columnSum({ a, op, b }: ColumnFigure): Column[] {
  const total = op === "+" ? a + b : a - b;
  const places = Array.from({ length: Math.max(String(a).length, String(b).length, String(total).length) }, (_, i) => i);
  if (op === "+") {
    let carry = 0;
    return places.map((i) => {
      const [top, bottom, small] = [digit(a, i), digit(b, i), carry || null];
      const terms = [top, bottom, small].filter((n) => n !== null);
      const value = terms.reduce((sum, n) => sum + n, 0);
      carry = Math.floor(value / 10);
      return { top, bottom, small, terms, value, result: digit(total, i) };
    });
  }
  const left = places.map((i) => digit(a, i) ?? 0);
  places.forEach((i) => {
    if (left[i] >= (digit(b, i) ?? 0)) return;
    // Pinjam dari kolom terdekat di kiri yang tidak 0, lalu teruskan sampai ke kolom ini.
    const from = left.findIndex((n, k) => k > i && n > 0);
    for (let k = from; k > i; k--) {
      left[k] -= 1;
      left[k - 1] += 10;
    }
  });
  return places.map((i) => {
    const [top, bottom] = [digit(a, i), digit(b, i)];
    return { top, bottom, small: left[i] === top ? null : left[i], terms: [left[i], ...(bottom === null ? [] : [bottom])], value: left[i] - (bottom ?? 0), result: digit(total, i) };
  });
}
