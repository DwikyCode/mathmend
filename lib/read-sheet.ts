// Membaca silangan dari foto tabel jawaban, langsung di browser. Foto tidak dikirim ke mana pun.
// Kalau ada yang meragukan, hasilnya "ragu" supaya guru yang memutuskan. Pembaca ini tidak pernah menebak.
import { boxAt, LETTERS, marksAt, numberAt, SHEET, sheetHeight, UPRIGHT } from "./answer-sheet.ts";

export type Mark = (typeof LETTERS)[number] | "blank" | "unsure";
/** Foto abu-abu: 0 hitam, 255 putih. */
export type Gray = { data: Uint8Array | Uint8ClampedArray; width: number; height: number };
export type Point = { x: number; y: number };
/** Mengubah milimeter di tabel menjadi titik di foto. */
export type Place = (x: number, y: number) => Point;
export type Reading = { ok: true; marks: Mark[]; place: Place } | { ok: false; reason: "notFound" | "blurry" | "small" };

// ---------- Ambang. Diatur dengan foto tiruan; dicek lagi dengan foto asli sebelum fitur ini dianggap selesai. ----------
/** Titik dianggap tinta kalau lebih gelap dari kertas di sekitarnya sebesar ini. */
const INK = 0.16;
/** Kotak kosong: rata-rata gelapnya hampir sama dengan kotak kosong lain di foto itu. Goresan paling pudar pun melewatinya. */
const EMPTY = 0.007;
/** Bagian dalam kotak yang tertutup tinta. Mulai segini disilang; lebih sedikit, tetapi tidak kosong, berarti ragu. */
const CROSSED = 0.05;
/** Dihitamkan sampai penuh, mungkin dibatalkan. */
const FILLED = 0.6;
/** Sisi luar kotak yang dilewati tinta sepanjang ini mungkin bagian dari lingkaran. */
const SIDE = 0.4;

/** Jumlah kumulatif, supaya rata-rata sebuah kotak bisa dihitung sekali jalan. */
function sums(width: number, height: number, value: (i: number) => number): Float64Array {
  const s = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y++) {
    let row = 0;
    for (let x = 0; x < width; x++) {
      row += value(y * width + x);
      s[(y + 1) * (width + 1) + x + 1] = s[y * (width + 1) + x + 1] + row;
    }
  }
  return s;
}
function areaSum(s: Float64Array, width: number, height: number, x: number, y: number, r: number): [sum: number, count: number] {
  const [x0, y0, x1, y1] = [Math.max(0, x - r), Math.max(0, y - r), Math.min(width, x + r + 1), Math.min(height, y + r + 1)];
  const w = width + 1;
  return [s[y1 * w + x1] - s[y0 * w + x1] - s[y1 * w + x0] + s[y0 * w + x0], (x1 - x0) * (y1 - y0)];
}

type Blob = Point & { area: number };

/** Gumpalan gelap yang bentuknya kotak padat, dari yang paling besar. */
function solidSquares(dark: Uint8Array, width: number, height: number): Blob[] {
  const seen = new Uint8Array(dark.length);
  const stack: number[] = [];
  const found: Blob[] = [];
  const least = (Math.max(width, height) * 0.008) ** 2;
  for (let start = 0; start < dark.length; start++) {
    if (!dark[start] || seen[start]) continue;
    let [n, sx, sy, sxx, syy, sxy] = [0, 0, 0, 0, 0, 0];
    seen[start] = 1;
    stack.push(start);
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % width;
      const y = (i - x) / width;
      n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y;
      if (x > 0 && dark[i - 1] && !seen[i - 1]) { seen[i - 1] = 1; stack.push(i - 1); }
      if (x < width - 1 && dark[i + 1] && !seen[i + 1]) { seen[i + 1] = 1; stack.push(i + 1); }
      if (y > 0 && dark[i - width] && !seen[i - width]) { seen[i - width] = 1; stack.push(i - width); }
      if (y < height - 1 && dark[i + width] && !seen[i + width]) { seen[i + width] = 1; stack.push(i + width); }
    }
    if (n < least) continue;
    const [mx, my] = [sx / n, sy / n];
    const [a, b, c] = [sxx / n - mx * mx, syy / n - my * my, sxy / n - mx * my];
    // Kotak padat selalu bernilai sekitar 1/6 di sini, berapa pun putarannya. Garis dan huruf jauh lebih besar.
    const spread = (a + b) / n;
    const gap = Math.sqrt(((a - b) / 2) ** 2 + c * c);
    const thin = ((a + b) / 2 + gap) / Math.max(1e-6, (a + b) / 2 - gap);
    if (spread < 0.21 && thin < 3) found.push({ x: mx, y: my, area: n });
  }
  return found.sort((p, q) => q.area - p.area);
}

/** Pemetaan perspektif dari empat titik di tabel ke empat titik di foto. */
export function perspective(from: Point[], to: Point[]): Place | null {
  const m = from.flatMap(({ x, y }, i) => [
    [x, y, 1, 0, 0, 0, -to[i].x * x, -to[i].x * y, to[i].x],
    [0, 0, 0, x, y, 1, -to[i].y * x, -to[i].y * y, to[i].y],
  ]);
  for (let c = 0; c < 8; c++) {
    let best = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(m[r][c]) > Math.abs(m[best][c])) best = r;
    if (Math.abs(m[best][c]) < 1e-9) return null;
    [m[c], m[best]] = [m[best], m[c]];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const k = m[r][c] / m[c][c];
      for (let j = c; j < 9; j++) m[r][j] -= k * m[c][j];
    }
  }
  const h = m.map((row, i) => row[8] / row[i]);
  return (x, y) => {
    const w = h[6] * x + h[7] * y + 1;
    return { x: (h[0] * x + h[1] * y + h[2]) / w, y: (h[3] * x + h[4] * y + h[5]) / w };
  };
}

/** Titik-titik di garis tepi satu kotak, dalam milimeter dari titik tengahnya. */
const EDGE: Point[] = [-3, -1.5, 0, 1.5, 3].flatMap((t) => [{ x: t, y: -4 }, { x: t, y: 4 }, { x: -4, y: t }, { x: 4, y: t }]);

export function readSheet(photo: Gray, questions: number): Reading {
  const { data, width, height } = photo;
  const long = Math.max(width, height);
  if (long < 700) return { ok: false, reason: "small" };

  // 1. Gelap dibandingkan sekitarnya, supaya bayangan dan cahaya redup tidak ikut dihitung sebagai tinta.
  const wide = Math.round(long / 14);
  const all = sums(width, height, (i) => data[i]);
  const mean = new Float32Array(data.length);
  for (let y = 0, i = 0; y < height; y++) for (let x = 0; x < width; x++, i++) {
    const [s, n] = areaSum(all, width, height, x, y, wide);
    mean[i] = s / n;
  }
  const darker = (than: number) => Uint8Array.from(data, (v, i) => (v < mean[i] * than ? 1 : 0));
  const dark = darker(0.72);

  // 2. Empat tanda sudut. Setiap susunan dicek dengan garis kotak yang seharusnya ada, jadi benda gelap lain tidak tertukar.
  const half = SHEET.mark / 2;
  const corners = marksAt(questions).map((m) => ({ x: m.x + half, y: m.y + half }));
  const boxes = Array.from({ length: questions }, (_, n) => LETTERS.map((_, l) => boxAt(n, l, questions)));
  const isDark = ({ x, y }: Point) => {
    const [px, py] = [Math.round(x), Math.round(y)];
    return px > 0 && py > 0 && px < width - 1 && py < height - 1 && (dark[py * width + px] || dark[py * width + px - 1] || dark[py * width + px + 1] || dark[(py - 1) * width + px] || dark[(py + 1) * width + px]) ? 1 : 0;
  };
  let best: { score: number; place: Place; size: number } | null = null;
  // Di foto buram, tanda sudut bisa menyatu dengan kotak kecil di sebelahnya; ambang yang lebih ketat memisahkannya.
  for (const than of [0.72, 0.5]) {
  if (best && best.score > 0.8) break;
  const blobs = solidSquares(than === 0.72 ? dark : darker(than), width, height).slice(0, 14);
  for (let a = 0; a < blobs.length; a++) for (let b = a + 1; b < blobs.length; b++) for (let c = b + 1; c < blobs.length; c++) for (let d = c + 1; d < blobs.length; d++) {
    const four = [blobs[a], blobs[b], blobs[c], blobs[d]];
    if (four[0].area > four[3].area * 4) continue;
    const mid = { x: four.reduce((s, p) => s + p.x, 0) / 4, y: four.reduce((s, p) => s + p.y, 0) / 4 };
    const round = [...four].sort((p, q) => Math.atan2(p.y - mid.y, p.x - mid.x) - Math.atan2(q.y - mid.y, q.x - mid.x));
    for (let turn = 0; turn < 4; turn++) {
      const to = corners.map((_, i) => round[(i + turn) % 4]);
      // Ukuran tandanya harus sesuai dengan jaraknya.
      const size = Math.hypot(to[1].x - to[0].x, to[1].y - to[0].y) / (corners[1].x - corners[0].x);
      const side = Math.sqrt(four[0].area) / SHEET.mark;
      if (side < size * 0.6 || side > size * 1.7) continue;
      const place = perspective(corners, to);
      if (!place) continue;
      const flag = place(UPRIGHT.x + UPRIGHT.size / 2, UPRIGHT.y + UPRIGHT.size / 2);
      const opposite = place(SHEET.width - UPRIGHT.x - UPRIGHT.size / 2, sheetHeight(questions) - UPRIGHT.size / 2);
      if (!isDark(flag) || isDark(opposite)) continue;
      let hit = 0;
      for (const box of boxes.flat()) for (const e of EDGE) hit += isDark(place(box.x + e.x, box.y + e.y));
      const score = hit / (questions * 4 * EDGE.length);
      if (!best || score > best.score) best = { score, place, size };
    }
  }
  }
  if (!best) return { ok: false, reason: "notFound" };
  if (best.size < 3) return { ok: false, reason: "small" };
  if (best.score < 0.55) return { ok: false, reason: best.score > 0.25 ? "blurry" : "notFound" };
  const { place, size } = best;

  // 3. Seberapa gelap satu titik dibandingkan kertas kosong di dekatnya.
  const paper = sums(width, height, (i) => (dark[i] ? 0 : data[i]));
  const clear = sums(width, height, (i) => (dark[i] ? 0 : 1));
  const near = Math.max(4, Math.round(size * 3));
  const ink = ({ x, y }: Point) => {
    if (x < 0 || y < 0 || x >= width - 1 || y >= height - 1) return 0;
    const [x0, y0] = [Math.floor(x), Math.floor(y)];
    const [fx, fy, i] = [x - x0, y - y0, y0 * width + x0];
    const here = (data[i] * (1 - fx) + data[i + 1] * fx) * (1 - fy) + (data[i + width] * (1 - fx) + data[i + width + 1] * fx) * fy;
    const n = areaSum(clear, width, height, x0, y0, near)[0];
    return n < 8 ? 1 : 1 - here / (areaSum(paper, width, height, x0, y0, near)[0] / n);
  };

  /** Kertas bisa melengkung, jadi setiap kotak dicari lagi di sekitar tempatnya. */
  const settle = (box: Point) => {
    let top = { x: box.x, y: box.y, edge: -1 };
    for (let dx = -1.5; dx <= 1.5; dx += 0.25) for (let dy = -1.5; dy <= 1.5; dy += 0.25) {
      let edge = 0;
      for (const e of EDGE) edge += Math.min(0.5, Math.max(0, ink(place(box.x + dx + e.x, box.y + dy + e.y))));
      edge = edge / EDGE.length - 0.004 * Math.hypot(dx, dy);
      if (edge > top.edge) top = { x: box.x + dx, y: box.y + dy, edge };
    }
    return top;
  };

  const settled = boxes.map((row) => row.map(settle));
  const edges = settled.flat().map((b) => b.edge).sort((p, q) => p - q);
  // Garis kotak yang terlalu pudar berarti fotonya buram: silangan tipis tidak akan terlihat.
  if (edges[Math.floor(edges.length / 2)] < 0.16) return { ok: false, reason: "blurry" };

  const STEP = 0.25;
  /** Yang terlihat di satu kotak, sebelum disimpulkan. */
  const look = (box: Point & { edge: number }) => {
    const at = (x: number, y: number) => ink(place(box.x + x, box.y + y));
    // Bagian dalam kotak dibagi empat. `ends` hanya menghitung bagian yang jauh dari tengah: silangan sampai ke keempatnya, satu garis atau titik tidak.
    const parts = [0, 0, 0, 0];
    const ends = [0, 0, 0, 0];
    const cells: number[] = [];
    for (let x = -3.125; x < 3.2; x += STEP) for (let y = -3.125; y < 3.2; y += STEP) {
      const v = at(x, y);
      cells.push(v);
      if (v <= INK) continue;
      const part = (x < 0 ? 0 : 1) + (y < 0 ? 0 : 2);
      parts[part]++;
      if (Math.abs(x) > 0.9 && Math.abs(y) > 0.9) ends[part]++;
    }
    // Dibandingkan dengan kertas di dalam kotak ini sendiri, supaya cahaya yang tidak rata tidak menutupi goresan pudar.
    const middle = [...cells].sort((p, q) => p - q)[cells.length >> 1];
    const grey = cells.reduce((s, v) => s + Math.max(0, v - middle), 0) / cells.length;
    // Tengah setiap sisi luar kotak. Ujung silangan keluar lewat sudut; lingkaran melewati tengah sisinya. Sisi kiri ditempati huruf.
    const side = (spot: (along: number, out: number) => number) => {
      let [hit, of] = [0, 0];
      for (let along = -2.5; along <= 2.5; along += STEP) {
        of++;
        for (let out = 4.7; out <= 8.4; out += STEP) if (spot(along, out) > INK) { hit++; break; }
      }
      return hit / of > SIDE;
    };
    return {
      edge: box.edge, grey, inside: parts.reduce((s, n) => s + n, 0) / cells.length, reached: ends.filter((n) => n >= 4).length,
      up: side((a, o) => at(a, -o)), down: side((a, o) => at(a, o)), right: side((a, o) => at(o, a)),
    };
  };
  const seen = settled.map((row) => row.map(look));
  // Kertas kosong di foto ini. Sebagian besar kotak memang tidak disilang.
  const greys = seen.flat().map((b) => b.grey).sort((p, q) => p - q);
  const plain = greys[Math.floor(greys.length / 3)];
  const rows = Math.ceil(questions / 2);
  const ringed = (n: number, l: number) => { const b = seen[n]?.[l]; return Boolean(b && b.right && (b.up || b.down)); };
  const judge = (n: number, l: number): "empty" | "crossed" | "unsure" => {
    const b = seen[n][l];
    if (b.edge < 0.1) return "unsure";
    // Lingkaran di nomor tepat di atas atau di bawahnya bisa ikut terlihat di sisi kotak ini.
    const above = n % rows > 0 && ringed(n - 1, l);
    const below = n % rows < rows - 1 && ringed(n + 1, l);
    if (b.right || (b.up && !above) || (b.down && !below)) return "unsure";
    if (b.grey - plain < EMPTY && b.inside < 0.01) return "empty";
    return b.inside >= CROSSED && b.inside <= FILLED && b.reached >= 3 ? "crossed" : "unsure";
  };

  const marks = settled.map((row, n): Mark => {
    const now = row.map((_, l) => judge(n, l));
    if (now.includes("unsure")) return "unsure";
    const crossed = LETTERS.filter((_, l) => now[l] === "crossed");
    return crossed.length === 0 ? "blank" : crossed.length === 1 ? crossed[0] : "unsure";
  });
  return { ok: true, marks, place };
}

/** Letak satu baris nomor di tabel yang sudah diluruskan, dalam persen, untuk menandai yang perlu dicek. */
export function rowAt(n: number, questions: number) {
  const { x, y } = numberAt(n, questions);
  const height = sheetHeight(questions);
  return { left: ((x - 5) / SHEET.width) * 100, top: ((y - SHEET.row / 2 + 0.5) / height) * 100, width: (81 / SHEET.width) * 100, height: ((SHEET.row - 1) / height) * 100 };
}
