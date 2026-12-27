import { describe, expect, it } from "vitest";
import { boxAt, LETTERS, marksAt, SHEET, sheetHeight, UPRIGHT } from "@/lib/answer-sheet";
import { perspective, readSheet, type Gray, type Point } from "@/lib/read-sheet";

type Stroke = [x1: number, y1: number, x2: number, y2: number];
const cross = ({ x, y }: Point, r = 3.2): Stroke[] => [[x - r, y - r, x + r, y + r], [x + r, y - r, x - r, y + r]];
const ring = ({ x, y }: Point, r = 6): Stroke[] => Array.from({ length: 24 }, (_, i): Stroke => {
  const [a, b] = [(i / 24) * 2 * Math.PI, ((i + 1) / 24) * 2 * Math.PI];
  return [x + r * Math.cos(a), y + r * Math.sin(a), x + r * Math.cos(b), y + r * Math.sin(b)];
});

/** Foto karangan sebuah tabel: `ink` seberapa gelap coretannya, `corners` letak keempat sudut tabel di foto. */
function photo(questions: number, strokes: Stroke[], { ink = 0.8, light = 1, corners }: { ink?: number; light?: number; corners?: [number, number][] } = {}): Gray {
  const [width, height, high] = [1300, 1000, sheetHeight(questions)];
  const S = 8;
  const [w, h] = [SHEET.width * S, high * S];
  const sheet = new Float32Array(w * h).fill(1);
  const rect = (x: number, y: number, a: number, b: number) => { for (let j = Math.round(y * S); j < Math.round((y + b) * S); j++) for (let i = Math.round(x * S); i < Math.round((x + a) * S); i++) sheet[j * w + i] = 0.05; };
  marksAt(questions).forEach((m) => rect(m.x, m.y, SHEET.mark, SHEET.mark));
  rect(UPRIGHT.x, UPRIGHT.y, UPRIGHT.size, UPRIGHT.size);
  for (let n = 0; n < questions; n++) LETTERS.forEach((_, l) => {
    const { x, y } = boxAt(n, l, questions);
    for (const d of [-4.2, 3.8]) { rect(x - 4.2, y + d, 8.4, 0.4); rect(x + d, y - 4.2, 0.4, 8.4); }
  });
  for (const [x1, y1, x2, y2] of strokes) for (let i = 0; i <= 400; i++) {
    const [x, y] = [(x1 + ((x2 - x1) * i) / 400) * S, (y1 + ((y2 - y1) * i) / 400) * S];
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const at = Math.round(y + b) * w + Math.round(x + a); if (a * a + b * b <= 5 && at >= 0 && at < sheet.length) sheet[at] = Math.min(sheet[at], 1 - ink); }
  }
  const from = (corners ?? [[90, 130], [1210, 130], [1210, 130 + (1120 / SHEET.width) * high], [90, 130 + (1120 / SHEET.width) * high]]).map(([x, y]) => ({ x, y }));
  const back = perspective(from, [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }])!;
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const p = back(x, y);
    const [i, j] = [Math.round(p.x), Math.round(p.y)];
    data[y * width + x] = (i >= 0 && j >= 0 && i < w && j < h ? 225 * sheet[j * w + i] : 225) * light;
  }
  return { data, width, height };
}
const read = (...a: Parameters<typeof photo>) => { const r = readSheet(photo(...a), a[0]); return r.ok ? r.marks.join(" ") : r.reason; };
const at = (n: number, letter: string, total = 9) => boxAt(n, LETTERS.indexOf(letter as "a"), total);

describe("membaca silangan (gambar karangan)", () => {
  const key = ["a", "b", "c", "d", "a", "b", "c", "d", "a"];
  const all = key.flatMap((l, n) => cross(at(n, l)));
  it("silangan rapi, tipis, dan keluar kotak", () => {
    expect(read(9, all)).toBe(key.join(" "));
    expect(read(9, key.flatMap((l, n) => cross(at(n, l), 5)))).toBe(key.join(" "));
    expect(read(9, all, { ink: 0.12 })).not.toMatch(/blank/);
  });
  it("miring, terbalik, dan redup", () => {
    expect(read(9, all, { corners: [[210, 90], [1190, 240], [1080, 860], [120, 700]] })).toBe(key.join(" "));
    expect(read(9, all, { corners: [[1210, 860], [90, 860], [90, 200], [1210, 200]] })).toBe(key.join(" "));
    expect(read(9, all, { light: 0.3 })).toBe(key.join(" "));
  });
  it("kosong tetap kosong; dua silangan, lingkaran, satu garis, titik, dan kotak yang dihitamkan selalu ragu", () => {
    const { x, y } = at(5, "b");
    const strokes = [...cross(at(1, "a")), ...cross(at(1, "c")), ...cross(at(2, "a")), ...ring(at(2, "a")), ...cross(at(2, "d")), ...ring(at(3, "b"), 5.5),
      [x - 3, y + 3, x + 3, y - 3] as Stroke, [at(6, "c").x, at(6, "c").y, at(6, "c").x + 1, at(6, "c").y] as Stroke,
      ...Array.from({ length: 16 }, (_, i): Stroke => [at(7, "a").x - 3.6, at(7, "a").y - 3.6 + i * 0.48, at(7, "a").x + 3.6, at(7, "a").y - 3.6 + i * 0.48])];
    expect(read(9, strokes)).toBe("blank unsure unsure unsure blank unsure unsure unsure blank");
  });
  it("lingkaran di satu nomor tidak mengganggu nomor di atas dan di bawahnya", () => {
    expect(read(9, [...cross(at(1, "b")), ...ring(at(1, "b"), 6.6), ...cross(at(1, "c")), ...cross(at(0, "a")), ...cross(at(2, "b"))])).toMatch(/^a unsure b /);
  });
  it.each([3, 6, 12])("kuis %i soal", (total) => {
    const letters = Array.from({ length: total }, (_, n) => LETTERS[n % 4]);
    expect(read(total, letters.flatMap((l, n) => cross(at(n, l, total))))).toBe(letters.join(" "));
  });
  it("kertas kuis lain, foto tanpa tabel, dan foto kecil ditolak", () => {
    expect(readSheet(photo(9, all), 12).ok).toBe(false);
    expect(readSheet(photo(12, []), 9).ok).toBe(false);
    expect(readSheet({ data: new Uint8Array(1000 * 800).fill(200), width: 1000, height: 800 }, 9)).toEqual({ ok: false, reason: "notFound" });
    expect(readSheet({ data: new Uint8Array(400 * 300).fill(200), width: 400, height: 300 }, 9)).toEqual({ ok: false, reason: "small" });
  });
});
