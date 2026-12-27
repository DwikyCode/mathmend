// Cek otomatis isi: kunci dihitung ulang, satu dasar per soal, dua bahasa lengkap.
import { columnSum, columnText } from "./steps.ts";
import type { Block, ChapterFile, ColumnFigure, Figure, GradeMap, Item, LineFigure, Mistake, Step, Value } from "./types.ts";

type Lang = "en" | "id";
const LANGS: Lang[] = ["en", "id"];

const digits = (n: number, length = 1) => [...String(n).padStart(length, "0")].map(Number);
const join = (list: number[]) => Number(list.join(""));
const byColumn = (a: number, b: number, each: (x: number, y: number) => number) => {
  const length = Math.max(digits(a).length, digits(b).length);
  const second = digits(b, length);
  return join(digits(a, length).map((x, i) => each(x, second[i])));
};

/** Seberapa besar sebuah bilangan terlihat menurut cara membandingkan yang keliru. */
const SEEN: Record<string, (n: number) => number> = {
  // Angka 0 di tengah diabaikan: 4807 terbaca 487.
  skip_zero: (n) => Number(String(n).replace(/0(?=\d)/g, "")),
  last_two: (n) => n % 100,
  // Setelah angka pertama, langsung angka terakhir: 4708 terbaca 48.
  last_digit: (n) => join([digits(n)[0], n % 10]),
};

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

const FUNCTIONS: Record<string, (...n: number[]) => Value> = {
  max: Math.max, min: Math.min, floor: Math.floor,
  gcd, lcm: (a, b) => (a * b) / gcd(a, b),
  ones: (n) => n % 10, tens: (n) => Math.floor(n / 10) % 10, hundreds: (n) => Math.floor(n / 100) % 10,
  sort: (...n) => n.sort((a, b) => a - b),
  reverse: (...n) => n.sort((a, b) => b - a),
  between: (low, high, ...rest) => {
    const hits = rest.filter((n) => n > low && n < high);
    if (hits.length !== 1) throw new Error("between() needs exactly one match");
    return hits[0];
  },
  // Cara keliru yang menghasilkan pilihan salah.
  no_carry: (a, b) => byColumn(a, b, (x, y) => (x + y) % 10),
  smaller_from_larger: (a, b) => byColumn(a, b, (x, y) => Math.abs(x - y)),
  drop_remainder: (a, b) => join(digits(a).map((x) => Math.floor(x / b))),
  copy_ones: (a, b) => join([Math.floor(a / 10 / b), a % 10]),
  ...Object.fromEntries(Object.entries(SEEN).flatMap(([name, seen]) => [
    [name, (...n: number[]) => {
      const hits = n.filter((x) => seen(x) === Math.max(...n.map(seen)));
      if (hits.length !== 1) throw new Error(`${name}() does not single out one number`);
      return hits[0];
    }],
    [`sort_${name}`, (...n: number[]) => n.sort((a, b) => seen(a) - seen(b))],
  ])),
};

/** Menghitung ekspresi sederhana: + - * / ( ) serta fungsi di FUNCTIONS. */
export function evaluate(expr: string): Value {
  const tokens = expr.match(/\d+(?:\.\d+)?|[a-z_]+|[-+*/(),]|\S/g) ?? [];
  let i = 0;
  const take = (t: string) => {
    if (tokens[i] !== t) throw new Error(`"${t}" expected in "${expr}"`);
    i++;
  };
  const num = (v: Value): number => {
    if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`not a number in "${expr}"`);
    return v;
  };
  function atom(): Value {
    const t = tokens[i++];
    if (t === undefined) throw new Error(`"${expr}" ends too early`);
    if (t === "-") return -num(atom());
    if (t === "(") {
      const v = sum();
      take(")");
      return v;
    }
    if (/^\d/.test(t)) return Number(t);
    if (Object.hasOwn(FUNCTIONS, t)) {
      take("(");
      const args = [num(sum())];
      while (tokens[i] === ",") {
        i++;
        args.push(num(sum()));
      }
      take(")");
      return FUNCTIONS[t](...args);
    }
    throw new Error(`unknown "${t}" in "${expr}"`);
  }
  function product(): Value {
    let v = atom();
    while (tokens[i] === "*" || tokens[i] === "/") {
      const op = tokens[i++];
      const r = num(atom());
      v = op === "*" ? num(v) * r : num(v) / r;
    }
    return v;
  }
  function sum(): Value {
    let v = product();
    while (tokens[i] === "+" || tokens[i] === "-") {
      const op = tokens[i++];
      const r = num(product());
      v = op === "+" ? num(v) + r : num(v) - r;
    }
    return v;
  }
  const result = sum();
  if (i !== tokens.length) throw new Error(`cannot read "${expr}"`);
  return result;
}

const NUMBER: Record<Lang, string> = {
  en: String.raw`\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?`,
  id: String.raw`\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?`,
};
const toNumber = (n: string, lang: Lang) => Number(lang === "en" ? n.replaceAll(",", "") : n.replaceAll(".", "").replace(",", "."));

/**
 * Angka di dalam teks. Inggris menulis 4,807 dan Indonesia menulis 4.807.
 * Minus yang menempel di depan angka adalah tanda negatif (−3); minus yang diapit spasi adalah pengurangan (5 − 3).
 */
export function numbersIn(text: string, lang: Lang): number[] {
  const found = text.matchAll(new RegExp(String.raw`(?<![\d)])([−-]?)(${NUMBER[lang]})`, "g"));
  return [...found].map(([, minus, n]) => (minus ? -toNumber(n, lang) : toNumber(n, lang)));
}

/** Mengubah hitungan di teks (5 × 20 − 3) menjadi ekspresi untuk evaluate(). Perbandingan 2 : 3 dihitung seperti pecahan 2/3. */
const toExpr = (text: string, lang: Lang) =>
  text.replace(new RegExp(NUMBER[lang], "g"), (n) => String(toNumber(n, lang))).replaceAll("×", "*").replaceAll("÷", "/").replaceAll("−", "-").replaceAll(" : ", "/");

/** Pecahan, perbandingan, persen, dan derajat ditulis sebagai satu bilangan: 1/2 ÷ 1/4 menjadi (1/2) ÷ (1/4). */
const grouped = (text: string) => text.replaceAll("°", "").replace(/(\d) : (?=\d)/g, "$1/").replace(/(?<![\d/])\d+\/\d+(?![\d/])/g, "($&)").replace(/(\d[\d.,]*)%/g, "($1/100)");

/** Bilangan yang terlihat di teks, termasuk nilai pecahan 3/4 dan perbandingan 3 : 4. */
function shows(text: string, lang: Lang, value: number): boolean {
  const fractions = [...text.matchAll(/(?<![\d/])([−-]?)(\d+)(?:\/| : )(\d+)(?![\d/])/g)].map(([, minus, a, b]) => ((minus ? -1 : 1) * Number(a)) / Number(b));
  return [...numbersIn(text, lang), ...fractions].some((n) => same(n, value));
}

/** Memeriksa setiap persamaan yang tertulis di teks, misalnya "4 × 20 + 4 × 3 = 80 + 12 = 92". */
export function wrongEquations(text: string, lang: Lang): string[] {
  const wrong: string[] = [];
  const line = grouped(text);
  for (const m of line.matchAll(/[\d\s+−×÷()=.,/-]*=[\d\s+−×÷()=.,/-]*/g)) {
    // Titik atau koma yang diikuti spasi mengakhiri kalimat, bukan bagian dari angka.
    const parts = m[0].split(/[.,](?=\s|$)/);
    for (const [n, part] of parts.entries()) {
      if (!part.includes("=")) continue;
      // "x − 5 = 10" atau "10 = 2x" adalah persamaan dengan huruf, jadi potongan angkanya saja tidak bisa dinilai.
      if (n === 0 && /[a-z□]/i.test(line[m.index - 1] ?? "") && /^\s*[+−×÷] /.test(part)) continue;
      if (n === parts.length - 1 && /\d$/.test(part) && /[a-z□]/i.test(line[m.index + m[0].length] ?? "")) continue;
      let sides: number[];
      try {
        sides = part.split("=").map((side) => evaluate(toExpr(side.trim(), lang)) as number);
      } catch {
        // Persamaan dengan kotak kosong atau huruf (3x) tidak bisa dihitung dari teksnya saja.
        const around = line.slice(Math.max(0, m.index - 1), m.index) + line.slice(m.index + m[0].length, m.index + m[0].length + 1);
        if (!/[□a-z]/i.test(around)) wrong.push(`cannot read "${part.trim()}"`);
        continue;
      }
      if (sides.some((s) => !same(s, sides[0]))) wrong.push(`"${part.trim()}" is not true`);
    }
  }
  return wrong;
}

/** Membandingkan nilai. Selisih sangat kecil dari hitungan desimal di komputer (0.1 + 0.2) diabaikan. */
export const plain = (v: unknown) => JSON.stringify(v, (_, x) => (typeof x === "number" ? Number(x.toPrecision(12)) : x));
const same = (a: unknown, b: unknown) => plain(a) === plain(b);
const flat = (v: Value) => (Array.isArray(v) ? v : [v]);
const literals = (expr: string) => (expr.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
/** Angka di ekspresi beserta tanda negatifnya: "4 - (-6)" berisi 4 dan -6. */
const signed = (expr: string) => [...expr.matchAll(/(?<![\d)]\s*)-\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)/g)].map(([, minus, plain]) => (minus ? -Number(minus) : Number(plain)));
const sorted = (n: number[]) => [...n].sort((a, b) => a - b);

/** Membaca satu teks dalam dua bahasa: keduanya ada, angkanya sama, dan persamaannya benar. */
export function pair(o: object, key: string, problems: string[], where: string): Record<Lang, string> {
  const rec = o as Record<string, unknown>;
  const out = { en: "", id: "" };
  for (const l of LANGS) {
    const v = rec[`${key}_${l}`];
    if (typeof v === "string" && v.trim()) out[l] = v;
    else problems.push(`${where}: ${key}_${l} is missing`);
  }
  if (out.en && out.id && !same(sorted(numbersIn(out.en, "en")), sorted(numbersIn(out.id, "id"))))
    problems.push(`${where}: numbers differ between English and Indonesian`);
  for (const l of LANGS) for (const w of wrongEquations(out[l], l)) problems.push(`${where}: ${w} (${l})`);
  return out;
}

/** Semua bilangan yang terlihat di gambar, sesuai urutannya. */
export const figureNumbers = (f?: Figure): number[] =>
  !f ? [] : f.type === "number_line" ? [f.min, f.max, f.parts, f.tick] : f.type === "protractor" ? [f.from, f.to] : f.type === "angles" ? f.parts.filter((n) => n !== null) : f.rows.map((r) => r.count);
const lineValue = (f: LineFigure) => f.min + ((f.max - f.min) / f.parts) * f.tick;
const FULL = { line: 180, triangle: 180, turn: 360 };

/** Bilangan yang harus menjadi jawaban soalnya, kalau gambarnya sendiri sudah menentukan jawabannya. */
function figureAnswer(f: Figure): number | undefined {
  if (f.type === "number_line") return lineValue(f);
  if (f.type === "protractor") return f.to - f.from;
  if (f.type === "angles" && f.shape !== "fan" && f.parts.includes(null)) return FULL[f.shape] - figureNumbers(f).reduce((a, b) => a + b, 0);
  return undefined;
}

function checkFigure(f: Figure | undefined, problems: string[], where: string) {
  if (!f) return;
  if (f.type === "protractor" && !(f.from >= 0 && f.from < f.to && f.to <= 180 && f.from % 10 === 0 && f.to % 10 === 0)) problems.push(`${where}: protractor sides must be at multiples of 10`);
  if (f.type === "angles") {
    const sum = figureNumbers(f).reduce((a, b) => a + b, 0);
    const open = f.parts.filter((n) => n === null).length;
    if (f.shape === "fan" ? open || sum > 180 || f.names?.length !== f.parts.length + 2 : open > 1 || (open ? sum >= FULL[f.shape] : sum !== FULL[f.shape])) problems.push(`${where}: angles do not fit the drawing`);
    if (f.shape === "triangle" && f.parts.length !== 3) problems.push(`${where}: a triangle has three angles`);
  }
  if (f.type === "bars" || f.type === "table") {
    for (const r of f.rows) pair(r, "name", problems, where);
    if (new Set(f.rows.map((r) => r.count)).size !== f.rows.length) problems.push(`${where}: two rows have the same value`);
  }
  if (f.type === "bars" && !(f.max % f.step === 0 && f.rows.every((r) => r.count > 0 && r.count <= f.max && (r.count * 2) % f.step === 0))) problems.push(`${where}: a bar cannot be read from the lines`);
}

/** Bilangan tetap yang boleh dipakai di langkah pertama walaupun tidak tertulis di soal, misalnya 100 untuk persen. */
const CONSTANTS: Record<string, number[]> = {
  "fraction-decimal-percent": [10, 100], "decimal-multiply-divide": [10, 100], "units-conversion": [60, 100, 1000],
  "angle-measure": [90, 180], "angle-line-triangle": [90, 180], "fraction-percent-whole": [100], "angle-full-turn": [100, 360],
};

function checkCalc(expr: string, value: Value, problems: string[], where: string) {
  try {
    const got = evaluate(expr);
    if (!same(got, value)) problems.push(`${where}: ${expr} is ${JSON.stringify(got)}, not ${JSON.stringify(value)}`);
  } catch (e) {
    problems.push(`${where}: ${(e as Error).message}`);
  }
}

/** Materi dari AI bisa apa saja, jadi bilangan tetap yang umum boleh dipakai. */
const AI_CONSTANTS = [1, 2, 10, 60, 90, 100, 180, 360, 1000];

/** Bilangan yang didapat dari dua bilangan di soal, misalnya penyebut bersama 12 dari 3 dan 4. Hanya untuk langkah yang ditulis AI. */
export const derived = (x: number, known: Set<number>, distinct = false) =>
  [...known].some((a) => [...known].some((b) => !(distinct && a === b) && [a + b, a - b, a * b, a / b, ...(a > 0 && b > 0 && Number.isInteger(a) && Number.isInteger(b) ? [(a * b) / gcd(a, b)] : [])].some((n) => same(n, x))));

/** Pilihan salah yang kesalahannya belum jelas. Hanya sementara, sampai pilihannya diganti. */
export const UNCLEAR = "unclear";

/** Setiap pilihan salah punya kesalahan yang dituju, dan angkanya memang keluar dari cara keliru itu. */
function checkIntent(item: Item, mistakes: Mistake[], problems: string[]) {
  for (const o of item.options ?? []) {
    const where = `option ${o.id}`;
    if (o.id === item.answer) {
      if (o.mistake || o.how) problems.push(`${where}: the right answer cannot have a mistake`);
    } else if (o.mistake !== UNCLEAR) {
      const found = mistakes.find((m) => m.id === o.mistake);
      if (!found) problems.push(`${where}: has no known mistake`);
      else if (found.skill !== item.skill) problems.push(`${where}: "${found.id}" belongs to another topic`);
      if (o.how) checkCalc(o.how, o.value, problems, `${where}, wrong way`);
      else problems.push(`${where}: does not show how the mistake gives its value`);
    }
  }
}

function checkQuestion(item: Item, mistakes: Mistake[], problems: string[]) {
  checkIntent(item, mistakes, problems);
  const text = pair(item, "text", problems, "text");
  const options = item.options ?? [];
  const steps = item.solution_steps ?? [];
  if (options.length !== 4) problems.push("must have 4 options");
  if (new Set(options.map((o) => o.id)).size !== options.length) problems.push("option ids repeat");
  if (new Set(options.map((o) => plain(o.value))).size !== options.length) problems.push("option values repeat");
  for (const o of options) {
    const t = pair(o, "text", problems, `option ${o.id}`);
    if (o.expr) checkCalc(o.expr, o.value, problems, `option ${o.id}`);
    for (const l of LANGS) {
      // Pilihan bernilai pecahan harus memakai expr, supaya "2/3" tidak dibaca sebagai dua bilangan.
      const ok = o.expr ? toExpr(t[l], l).replace(/\s/g, "") === o.expr.replace(/\s/g, "") : same(numbersIn(t[l], l), flat(o.value));
      if (!ok) problems.push(`option ${o.id}: text_${l} does not match its value`);
    }
  }

  // Langkah pertama harus memakai angka soal lengkap dengan tandanya; langkah berikutnya boleh memakai −6 sebagai 6.
  const given = new Set([...numbersIn(text.en, "en"), ...options.flatMap((o) => [...flat(o.value), ...(o.expr && /^\d+\/\d+$/.test(o.expr) ? literals(o.expr) : [])]), ...figureNumbers(item.figure), ...(item.source === "ai" ? [...AI_CONSTANTS, ...numbersIn(text.en, "en").flatMap((n) => [Math.abs(n), -Math.abs(n)])] : (CONSTANTS[item.skill] ?? []))]);
  const known = new Set([...given].flatMap((n) => [n, Math.abs(n)]));
  // "80 + 16" yang hasilnya 96 memecah angka di soal, jadi kedua bagiannya boleh dipakai.
  const asked = new Set(numbersIn(text.en, "en").map(Math.abs));
  const splits = (s?: Step) => s !== undefined && /^\d+ \+ \d+$/.test(s.expr) && asked.has(s.value as number);
  if (!splits(steps[0])) for (const x of signed(steps[0]?.expr ?? "")) if (!given.has(x) && !(item.source === "ai" && derived(x, given))) problems.push(`step 1: ${x} is not in the question`);
  if (!steps.length) problems.push("solution_steps are missing");
  steps.forEach((s, n) => {
    const where = `step ${n + 1}`;
    checkCalc(s.expr, s.value, problems, where);
    if (splits(s)) for (const x of literals(s.expr)) known.add(x);
    for (const x of literals(s.expr)) if (!known.has(x) && !(item.source === "ai" && derived(x, known))) problems.push(`${where}: ${x} is not in the question`);
    const t = pair(s, "text", problems, where);
    for (const l of LANGS)
      if (!flat(s.value).every((v) => shows(t[l], l, v))) problems.push(`${where}: text_${l} does not show the result`);
    flat(s.value).forEach((v) => known.add(v).add(Math.abs(v)));
  });

  const key = options.find((o) => o.id === item.answer);
  if (!key) problems.push("answer does not match any option");
  else if (!same(key.value, steps.at(-1)?.value)) problems.push("answer differs from the recalculated result");
  checkFigure(item.figure, problems, "figure");
  const drawn = item.figure && figureAnswer(item.figure);
  if (drawn !== undefined && key && drawn !== key.value) problems.push("figure does not show the answer");
}

/** Semua angka yang terlihat di susunan ke bawah, termasuk hitungan setiap kolomnya. */
function columnNumbers({ type, a, op, b }: ColumnFigure): number[] {
  return [a, b, op === "+" ? a + b : a - b, ...columnSum({ type, a, op, b }).flatMap((c) => [c.small, c.value, c.result].filter((n) => n !== null))];
}

function checkBridge(item: Item, problems: string[]) {
  pair(item, "text", problems, "text");
  const blocks: Block[] = item.blocks ?? [];
  for (const kind of ["explain", "example", "try", "next"])
    if (!blocks.some((b) => b.kind === kind)) problems.push(`has no "${kind}" block`);
  blocks.forEach((b, n) => {
    const where = `block ${n + 1}`;
    const shown = { ...pair(b, "text", problems, where) };
    const columns = b.answer_figure ?? (b.figure?.type === "columns" ? b.figure : undefined);
    if (b.kind === "try" ? b.figure?.type === "columns" : b.answer_figure) problems.push(`${where}: columns with the answer must wait until the answer is shown`);
    const possible = columns && [columns.a, columns.b].every((n) => Number.isInteger(n) && n > 0) && (columns.op === "+" || columns.a >= columns.b);
    const drawn = columns && possible ? columnNumbers(columns) : [];
    if (columns) {
      // Susunannya harus soal yang disebut di judul contoh atau di soal latihannya, dan hasilnya dihitung ulang di calc.
      const { a, op, b: second } = columns;
      const place = b.answer_figure ? "text" : "heading";
      for (const l of LANGS) if (!(b[`${place}_${l}`] ?? "").includes(columnText(columns))) problems.push(`${where}: columns do not match ${place}_${l}`);
      if (!possible) problems.push(`${where}: columns need whole numbers, and subtraction needs the larger one on top`);
      else if (!b.calc?.some((c) => c.expr.replace(/\s/g, "") === `${a}${op}${second}`)) problems.push(`${where}: columns are not recalculated`);
    }
    if (b.kind === "try") {
      const a = pair(b, "answer", problems, where);
      for (const l of LANGS) shown[l] += ` ${a[l]}`;
    } else pair(b, "heading", problems, where);
    if ((b.kind === "example" || b.kind === "try") && !b.calc?.length) problems.push(`${where}: has no calc`);
    for (const c of b.calc ?? []) {
      checkCalc(c.expr, c.value, problems, where);
      for (const l of LANGS)
        if (!flat(c.value).every((v) => drawn.includes(v) || shows(shown[l], l, v)))
          problems.push(`${where}: ${JSON.stringify(c.value)} is not shown in ${l}`);
    }
    const line = b.figure?.type === "number_line" ? b.figure : undefined;
    if (b.figure?.type !== "columns") checkFigure(b.figure, problems, where);
    const seen = b.figure && b.figure.type !== "columns" && b.figure.type !== "number_line" ? figureAnswer(b.figure) : undefined;
    if (seen !== undefined && !b.calc?.some((c) => c.value === seen)) problems.push(`${where}: figure does not match`);
    if (line && !b.calc?.some((c) => c.value === lineValue(line))) problems.push(`${where}: figure does not match`);
    // Panah gerakan harus mulai dari bilangan yang disebut di teksnya, dan benar-benar bergerak.
    if (line?.from !== undefined && (line.from === line.tick || !numbersIn(b.text_en, "en").includes(lineValue({ ...line, tick: line.from })))) problems.push(`${where}: arrow does not start at a number in the text`);
  });
}

export function checkItem(item: Item, map: GradeMap, mistakes: Mistake[]): string[] {
  const problems: string[] = [];
  const chapter = map.chapters.find((c) => c.id === item.chapter);
  if (item.grade !== map.grade) problems.push("wrong grade");
  if (!chapter) problems.push("unknown chapter");
  if (typeof item.skill !== "string" || !map.skills.some((s) => s.id === item.skill)) problems.push("must have exactly one known skill");
  else if (chapter && !chapter.skills.includes(item.skill)) problems.push("skill is not in this chapter's map");
  if (!item.source) problems.push("source is missing");
  if (item.type === "quiz" || item.type === "check") checkQuestion(item, mistakes, problems);
  else if (item.type === "bridge") checkBridge(item, problems);
  else problems.push("unknown type");
  return problems;
}

/** Masalah tingkat bab: id ganda, jumlah butir per dasar, dan letak kunci. */
export function checkChapter(file: ChapterFile, map: GradeMap): string[] {
  const problems: string[] = [];
  const ids = file.items.map((i) => i.id);
  if (new Set(ids).size !== ids.length) problems.push("item ids repeat");
  for (const skill of new Set(file.items.map((i) => i.skill))) {
    const own = file.items.filter((i) => i.skill === skill);
    const count = (type: string, version?: Item["version"]) => own.filter((i) => i.type === type && i.version === version).length;
    // Materi yang kuisnya sudah ada di bab lain cukup punya lembar latihan sendiri, supaya bagian akhirnya menyebut bab ini.
    if (own.length === 1 && own[0].type === "bridge") continue;
    if (count("quiz") !== 3 || count("quiz", "B") !== 3 || count("bridge") !== 1 || count("check") !== 2)
      problems.push(`${skill}: needs 3 quiz items in versions A and B, 1 bridge, and 2 check items`);
    for (const b of own.filter((i) => i.version))
      if (!own.some((a) => a.type === "quiz" && b.type === "quiz" && b.id === `${a.id}b` && b.order === a.order)) problems.push(`${b.id}: has no version A`);
  }
  for (const version of [undefined, "B"]) {
    const keys = file.items.filter((i) => i.type === "quiz" && i.version === version).map((i) => i.answer);
    for (const k of new Set(keys))
      if (keys.filter((x) => x === k).length > Math.ceil(keys.length / 2)) problems.push(`answer "${k}" is used too often`);
  }
  return problems;
}

export function checkMap(map: GradeMap): string[] {
  const problems: string[] = [];
  const known = new Set(map.skills.map((s) => s.id));
  if (known.size !== map.skills.length) problems.push("skill ids repeat");
  for (const c of map.chapters) {
    pair(c, "title", problems, c.id);
    if (c.skills.length < 3 || c.skills.length > 4) problems.push(`${c.id}: needs 3-4 foundations`);
    for (const s of c.skills) if (!known.has(s)) problems.push(`${c.id}: unknown skill ${s}`);
  }
  for (const s of map.skills) {
    pair(s, "name", problems, s.id);
    pair(s, "short", problems, s.id);
    if (!s.sources.length) problems.push(`${s.id}: source is missing`);
  }
  return problems;
}
