// Kisi-kisi soal kuis dalam bentuk yang bisa dihitung. Setiap nomor punya versi A dan B yang harus setara:
// kalimat dan langkahnya sama, ukuran angkanya sama, dan setiap pilihan salah muncul dari kesalahan yang sama.
import { numbersIn } from "./content-check.ts";
import type { Item } from "./types.ts";

type Rule = {
  /** Kunci jawaban, lalu hasil dari setiap kesalahan yang dituju. */
  options: (...n: number[]) => number[];
  /** Syarat angka supaya kesulitannya sama. */
  fits: (...n: number[]) => boolean;
};

const ones = (n: number) => n % 10;
const tens = (n: number) => Math.floor(n / 10) % 10;
const hundreds = (n: number) => Math.floor(n / 100);
const number = (...digits: number[]) => Number(digits.join(""));
const between = (n: number, low: number, high: number) => n >= low && n <= high;
const differ = (...n: number[]) => new Set(n).size === n.length;

/** Kuncinya id soal versi A. */
export const BLUEPRINT: Record<string, Rule> = {
  // Angka 0 di tengah diabaikan; hanya melihat dua angka terakhir; hanya melihat angka terakhir.
  "g7-ch1-cmp-q1": {
    options: (t, h, _, u) => [number(t, h, 0, u), number(t, u, h, 0), number(t, 0, h, u), number(t, u, 0, h)],
    fits: (t, h, zero, u) => zero === 0 && h > u && u > 0 && differ(t, h, u),
  },
  // Menghitung garis kecilnya; kurang satu bagian; lebih satu bagian.
  "g7-ch1-cmp-q2": {
    options: (max, parts, tick) => [tick, tick - 1, tick + 1].map((n) => (n * max) / parts).concat(tick),
    fits: (max, parts, tick) => max / parts === 5 && parts === 10 && between(tick, 6, 8),
  },
  // Arah terbalik di batas kiri (dua pilihan); arah terbalik di batas kanan.
  "g7-ch1-cmp-q3": {
    options: (low, high) => [low + 6, low - 5, low - 10, high + 2],
    fits: (low, high) => between(high - low, 11, 19) && hundreds(low) < hundreds(high),
  },
  // Tidak menyimpan sama sekali; lupa simpanan dari satuan; simpanan dihitung dua kali.
  "g7-ch1-add-q1": {
    options: (a, b) => [a + b, a + b - 110, a + b - 10, a + b + 10],
    fits: (a, b) => ones(a) + ones(b) >= 10 && tens(a) + tens(b) >= 10 && a + b < 1000,
  },
  // Angka kecil selalu dikurangkan dari angka besar; puluhan atau ratusan lupa dikurangi setelah dipinjam.
  "g7-ch1-add-q2": {
    options: (a, b) => [a - b, number(...[hundreds, tens, ones].map((digit) => Math.abs(digit(a) - digit(b)))), a - b + 10, a - b + 100],
    fits: (a, b) => tens(a) === 0 && ones(a) < ones(b) && tens(b) > 0 && a - b >= 100,
  },
  // Semua dijumlahkan; semua dikurangkan; berhenti di langkah pertama.
  "g7-ch1-add-q3": {
    options: (a, out, back) => [a - out + back, a + out + back, a - out - back, a - out],
    fits: (a, out, back) => a >= 200 && ones(out) === 0 && a % 100 < out && back < out && ones(a) + ones(back) === 10,
  },
  // Kurang satu kelompok; lebih satu; hasil perkalian yang berdekatan.
  "g7-ch1-mul-q1": {
    options: (a, b) => [a * b, (a - 1) * b, a * (b + 1), (a - 1) * (b + 1)],
    fits: (a, b) => between(a, 6, 9) && between(b, 6, 9) && a !== b && between(a * b, 40, 60),
  },
  // Sisa pembagian puluhan dibuang; satuannya disalin; dikurangkan.
  "g7-ch1-mul-q2": {
    options: (a, b) => [a / b, number(Math.floor(tens(a) / b), Math.floor(ones(a) / b)), number(Math.floor(tens(a) / b), ones(a)), a - b],
    fits: (a, b) => tens(a) % b === 1 && between(a / b, 20, 29),
  },
  // Berhenti di langkah pertama; semua dijumlahkan; menyalin banyaknya kelompok.
  "g7-ch1-mul-q3": {
    options: (size, boxes, groups) => [(size * boxes) / groups, size * boxes, size + boxes + groups, groups],
    fits: (size, boxes, groups) => between(size, 11, 19) && size * boxes < 100 && size % groups > 0 && boxes % groups > 0 && between((size * boxes) / groups, 4, 9),
  },
  // Tanda hasilnya terbalik; tanda negatif diabaikan; angkanya dijumlahkan dan tetap negatif.
  "g7-ch4-int-q1": {
    options: (a, b) => [a + b, -(a + b), b - a, a - b],
    fits: (a, b) => between(a, -9, -1) && b > 0 && a + b < 0 && b - a >= 10,
  },
  // Satu tanda negatif diabaikan; hanya mencari selisihnya; hasilnya diberi tanda negatif.
  "g7-ch4-int-q2": {
    options: (a, b) => [a - b, a + b, -(a + b), b - a],
    fits: (a, b) => between(b, -9, -1) && a > 0 && a + b < 0 && a - b >= 10,
  },
  // Tanda negatif diabaikan; dijumlahkan; angkanya dijumlahkan lalu diberi tanda negatif.
  "g7-ch4-int-q3": {
    options: (a, b) => [a * b, -a * b, a + b, a - b],
    fits: (a, b) => between(a, -9, -2) && between(b, 2, 9) && a + b > 0 && -a * b >= 10,
  },
  // Dari kiri ke kanan; pasangan yang dikalikan tertukar; kali dibaca sebagai tambah.
  "g7-ch4-ord-q1": {
    options: (a, b, c) => [a + b * c, (a + b) * c, a * c + b, a + b + c],
    fits: (a, b, c) => differ(a, b, c) && Math.max(a, b, c) < 10 && between(a + b * c, 14, 30),
  },
  // Dari kiri ke kanan; berhenti setelah mengurangi; bagi dibaca sebagai kurang.
  "g7-ch4-ord-q2": {
    options: (a, b, c) => [a - b / c, (a - b) / c, a - b, a - b - c],
    fits: (a, b, c) => between(b, 10, 20) && a <= 40 && c < 10 && b % c === 0 && (a - b) % c === 0,
  },
  // Kurung diabaikan; menambah sebelum mengalikan; berhenti sebelum menambah.
  "g7-ch4-ord-q3": {
    options: (a, b, c, d) => [a * (b - c) + d, a * b - c + d, a * (b - c + d), a * (b - c)],
    fits: (a, b, c, d) => differ(a, b, c, d) && Math.max(a, b, c, d) < 10 && b - c > 1 && a * (b - c) + d <= 40,
  },
  // Menyalin bilangan yang sudah dipakai; menulis hasil kalinya; menulis bilangan pengalinya.
  "g7-ch4-dis-q1": {
    options: (a, b, c) => [c, b, a * c, a],
    fits: (a, b, c) => b === 10 && between(c, 2, 9) && a !== c && a * c >= 10,
  },
  // Hanya bilangan pertama yang dikalikan; semua dikalikan; kali dibaca sebagai tambah.
  "g7-ch4-dis-q2": {
    options: (a, b, c) => [a * b + a * c, a * b + c, a * b * c, a + b + a + c],
    fits: (a, b, c) => ones(b) === 0 && between(b, 20, 50) && between(c, 2, 9) && a !== c,
  },
  // Hanya bilangan pertama yang dikalikan; menyalin bilangan yang sudah dipakai; menulis bilangan pengalinya.
  "g7-ch4-dis-q3": {
    options: (a, b, c) => [a * c, c, b, a],
    fits: (a, b, c) => ones(b) === 0 && between(b, 20, 60) && between(c, 2, 3) && a !== c && a * c >= 10,
  },
};

const keyOf = (q: Item) => q.options!.find((o) => o.id === q.answer)!.value as number;

/** Angka yang menentukan satu soal, sesuai urutan di soalnya. */
function given(q: Item): number[] {
  if (q.figure) return [q.figure.max, q.figure.parts, q.figure.tick];
  const inText = numbersIn(q.text_en, "en");
  // Soal "mana yang paling besar" hanya punya angka di pilihannya, jadi yang dibaca angka penyusun kuncinya.
  return inText.length ? inText : [...String(keyOf(q))].map(Number);
}

/** Soal dan kunci dengan setiap angka diganti 0, dan langkah dengan setiap bilangan diganti 0. Sama berarti bentuk, jumlah langkah, dan ukuran angkanya sama. */
const form = (q: Item) =>
  JSON.stringify([q.text_en, q.text_id, String(keyOf(q))]).replace(/\d/g, "0") + JSON.stringify(q.solution_steps!.map((s) => [s.expr, s.text_en, s.text_id])).replace(/\d[\d.,]*\d|\d/g, "0");
const sorted = (n: unknown[]) => JSON.stringify([...n].sort());

/** Yang membuat versi A dan B dari satu nomor tidak setara. */
export function checkVersions(a: Item, b: Item): string[] {
  const rule = BLUEPRINT[a.id];
  if (!rule) return [`${a.id}: has no blueprint`];
  const problems: string[] = [];
  for (const q of [a, b]) {
    const n = given(q);
    const [key, ...mistakes] = rule.options(...n);
    if (!rule.fits(...n)) problems.push(`${q.id}: its numbers do not fit the blueprint`);
    if (keyOf(q) !== key || sorted(q.options!.map((o) => o.value)) !== sorted([key, ...mistakes])) problems.push(`${q.id}: options do not match the intended mistakes`);
  }
  if (form(a) !== form(b)) problems.push(`${b.id}: wording, steps, or number sizes differ from version A`);
  // Menyalin huruf jawaban teman yang mendapat versi lain tidak boleh berhasil.
  if (a.answer === b.answer) problems.push(`${b.id}: same answer letter as version A`);
  return problems;
}
