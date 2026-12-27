// Mengubah usulan AI menjadi soal dan latihan. Angka, pilihan jawaban, kunci, dan setiap langkah dihitung komputer dari hitungan yang ditulis AI,
// lalu diperiksa dengan pemeriksa yang sama seperti isi lainnya. AI tidak pernah menentukan kunci jawaban.
import { checkItem, derived, evaluate, numbersIn, plain } from "../content-check.ts";
import type { Block, GradeMap, Item, Lang, Mistake, Step } from "../types.ts";

type Two<K extends string> = Record<`${K}_en` | `${K}_id`, string>;
export type RawStep = { calc: string } & Two<"note">;
export type RawQuestion = Two<"text"> & { answer: string; style: "number" | "fraction"; suffix: "" | "%" | "°"; wrong: ({ calc: string } & Two<"way">)[]; steps: RawStep[] };
export type RawWorked = Two<"text"> & { answer: string; steps: RawStep[] };
export type RawSheet = Two<"goal"> & Two<"idea_title"> & Two<"idea"> & Two<"use"> & { examples: RawWorked[]; tries: RawWorked[] };

export type Made = { item: Item; mistakes: Mistake[] };

const round = (n: number) => Number(n.toPrecision(12));
/** Menyamakan tanda baca: tanda hubung di depan angka menjadi minus, dan spasi khusus menjadi spasi biasa. */
export const neat = (s: string) =>
  s.replace(/[\u00a0\u202f\u2009]/g, " ").replace(/[\u2010\u2011\u2012\u2013\u2212]/g, "-")
    .replace(/(\d|\)) ?- ?(?=[\d(])/g, "$1 − ").replace(/(^|[^\w−])-(?=\d)/g, "$1−").replace(/ - /g, " − ").replace(/(\d) ?\* ?(?=[\d(])/g, "$1 × ").replace(/(\d) ?: ?(?=\d)/g, "$1 : ").trim();

/** Hitungan dari AI hanya boleh berisi angka dan + - * / ( ). */
function count(calc: string): number {
  const clean = tidy(calc);
  if (!/^[\d+\-*/(). ]{1,60}$/.test(clean)) throw new Error(`cannot use "${calc.slice(0, 40)}"`);
  const v = evaluate(clean);
  if (typeof v !== "number" || !Number.isFinite(v) || Math.abs(v) >= 1e7) throw new Error(`"${clean}" has no usable result`);
  return round(v);
}
const tidy = (calc: string) => calc.split("=")[0].replaceAll("×", "*").replaceAll("÷", "/").replace(/[\u2010-\u2013\u2212]/g, "-").replace(/(?<![\d.])(\d+) (\d+\/\d+)(?![\d.])/g, "($1 + $2)").replace(/\s+/g, " ").trim();

/** Angka seperti di buku: 1,234.5 di bahasa Inggris dan 1.234,5 di bahasa Indonesia. */
export function show(n: number, lang: Lang): string {
  const [whole, rest] = String(Math.abs(n)).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, lang === "en" ? "," : ".");
  return (n < 0 ? "−" : "") + grouped + (rest ? (lang === "en" ? "." : ",") + rest : "");
}
const short = (n: number) => Math.abs(n * 1000 - Math.round(n * 1000)) < 1e-6;

/** Pecahan paling sederhana untuk sebuah nilai. */
export function fraction(n: number): [number, number] {
  for (let bottom = 1; bottom <= 400; bottom++) {
    const top = n * bottom;
    if (Math.abs(top - Math.round(top)) < 1e-7) return [Math.round(top), bottom];
  }
  throw new Error(`${n} is not a simple fraction`);
}

/** Hitungan seperti yang dibaca siswa: 3 * (4 - 1) menjadi 3 × (4 − 1), 3/4 * 5 menjadi 3/4 × 5 di soal pecahan, dan -7 * -2 menjadi −7 × (−2). */
export function pretty(calc: string, lang: Lang, asFraction = false): string {
  const parts = (asFraction ? tidy(calc) : tidy(calc).replaceAll("/", " / ")).match(/\d+\/\d+(?![\d.])|\d+(?:\.\d+)?|[-+*/()]/g) ?? [];
  const signs: Record<string, string> = { "*": "×", "/": "÷", "-": "−", "+": "+" };
  let out = "";
  parts.forEach((p, i) => {
    const before = parts[i - 1];
    if (p === "(") out += p;
    else if (p === ")") out = `${out.trimEnd()})`;
    else if (!(p in signs)) {
      const shown = p.includes("/") ? p : show(Number(p), lang);
      // Bilangan negatif setelah tanda operasi ditulis di dalam kurung.
      out += before === "-" && /^[-+*/]$/.test(parts[i - 2] ?? "") ? `(−${shown})` : before === "-" && (i === 1 || parts[i - 2] === "(") ? `−${shown}` : shown;
    } else if (p === "-" && (i === 0 || before === "(" || /^[-+*/]$/.test(before))) {
      if (parts[i + 1] === "(") out += "−";
    } else out += ` ${signs[p]} `;
  });
  return out.trim();
}

function result(n: number, lang: Lang, asFraction = false): string {
  if (short(n) && !(asFraction && !Number.isInteger(n))) return show(n, lang);
  const [top, bottom] = fraction(n);
  return `${top < 0 ? "−" : ""}${Math.abs(top)}/${bottom}`;
}

const noteOf = (s: string) => s.replace(/[\s.:;,]+$/, "").trim();
function stepOf(s: RawStep, asFraction: boolean): Step {
  const value = count(s.calc);
  const line = (lang: Lang) => {
    const own = noteOf(s[`note_${lang}`]);
    const note = !own || /\d/.test(own) ? (lang === "en" ? "Calculate" : "Hitung") : own;
    return `${note}: ${pretty(s.calc, lang, asFraction)} = ${result(value, lang, asFraction)}.`;
  };
  return { expr: tidy(s.calc), value, text_en: line("en"), text_id: line("id") };
}

/** Langkah yang benar-benar menghitung sesuatu, tanpa pengulangan. Langkah terakhirnya harus menghasilkan jawabannya. */
function stepsOf(raw: RawStep[], answer: number, asFraction = false): Step[] {
  const steps: Step[] = [];
  for (const s of raw) {
    // "3/4 = 3/4" dan "5 = 5" bukan langkah.
    if (!/[+\-*/]/.test(tidy(s.calc).replace(/^-/, "")) || (asFraction && /^-?\d+\/\d+$/.test(tidy(s.calc))) || steps.some((x) => x.expr === tidy(s.calc))) continue;
    steps.push(stepOf(s, asFraction));
  }
  while (steps.length && plain(steps.at(-1)!.value) !== plain(answer)) steps.pop();
  if (!steps.length) throw new Error("the steps do not reach the answer");
  // Langkah yang hasilnya tidak dipakai lagi hanya membingungkan.
  return steps.filter((s, i) => i === steps.length - 1 || steps.slice(i + 1).some((x) => x.expr.includes(s.expr) || (x.expr.match(/\d+(?:\.\d+)?/g) ?? []).some((n) => Number(n) === Math.abs(s.value as number)) || (x.expr.match(/\d+\/\d+/g) ?? []).some((f) => Math.abs(count(f) - Math.abs(s.value as number)) < 1e-9)));
}

/** Kedua bahasa benar-benar ditulis, bukan teks yang sama atau tertukar. */
function checkLanguage(en: string, id: string) {
  if (sameText(en, id) && /[a-z]{3}/i.test(en)) throw new Error("both languages have the same text");
  if (/\b(?:yang|berapa|dengan|adalah|jika|kamu|hasil)\b/i.test(en) || /\b(?:the|what|how|which|is|are|you)\b/i.test(id)) throw new Error("a language is swapped");
}

const LETTERS = ["a", "b", "c", "d"];
type Place = { id: string; skill: string; type: "quiz" | "check"; order: number; /** Letak jawaban benar, 0 sampai 3. */ at: number };

/** Satu soal dari usulan AI. Melempar Error dengan alasannya kalau tidak bisa dipakai. */
export function buildQuestion(raw: RawQuestion, { id, skill, type, order, at }: Place): Made {
  const option = (n: number) => {
    if (raw.style === "fraction" && !Number.isInteger(n)) {
      const [top, bottom] = fraction(n);
      const text = `${top < 0 ? "−" : ""}${Math.abs(top)}/${bottom}${raw.suffix}`;
      return { value: n, expr: `${top}/${bottom}`, text_en: text, text_id: text };
    }
    if (!short(n)) throw new Error(`${n} is too long for an option`);
    return { value: n, text_en: show(n, "en") + raw.suffix, text_id: show(n, "id") + raw.suffix };
  };
  const right = option(count(raw.answer));
  checkLanguage(raw.text_en, raw.text_id);
  // AI menulis beberapa cara keliru; yang dipakai tiga yang pertama dengan hasil berbeda-beda.
  const seen = [plain(right.value)];
  // Kalau cara keliru dari AI kurang, dipakai dua kesalahan umum yang hasilnya bisa dihitung sendiri.
  const spare = [
    ...raw.steps.slice(0, -1).map((s) => ({ calc: s.calc, way_en: "stop before the last step", way_id: "berhenti sebelum langkah terakhir" })).reverse().slice(0, 1),
    ...(/[−-]\d/.test(neat(raw.text_en)) ? [{ calc: `-(${tidy(raw.answer)})`, way_en: "write the opposite sign", way_id: "menulis tanda yang berlawanan" }] : []),
  ];
  // Guru membacanya sebagai cara berpikir di balik jawaban salah, jadi angkanya harus ada alasannya dan keterangannya harus cocok.
  const real = raw.wrong.filter((w) => grounded(w.calc, raw.text_en) && describes(w.calc, w.way_en) && !/\bextra\b|random|guess|arbitrar|wrong (?:number|divisor|amount)/i.test(w.way_en));
  const usable = [...real, ...spare].flatMap((w) => {
    try {
      const o = option(count(w.calc));
      if (seen.includes(plain(o.value))) return [];
      seen.push(plain(o.value));
      return [{ ...w, o }];
    } catch {
      return [];
    }
  }).slice(0, 3);
  if (usable.length < 3) throw new Error("fewer than 3 different wrong options");
  const mistakes = usable.map((w, i): Mistake => {
    const way = { en: noteOf(w.way_en).replace(/^./, (c) => c.toLowerCase()), id: noteOf(w.way_id).replace(/^./, (c) => c.toLowerCase()) };
    if (!way.en || !way.id) throw new Error("a wrong option has no reason");
    return {
      id: `${id}-m${i + 1}`, skill, name_en: way.en, name_id: way.id, teacher_en: way.en, teacher_id: way.id,
      question_en: `Is this the right way: ${way.en}? Why or why not?`, question_id: `Apakah cara ini tepat: ${way.id}? Kenapa?`,
      student_en: `Your answer {answer} matches this way: ${way.en}. That is not quite right. Compare it with the example above.`,
      student_id: `Jawabanmu {answer} cocok dengan cara ini: ${way.id}. Itu belum tepat. Bandingkan dengan contoh di atas.`,
      references: [], source_en: "No basis in the sources", source_id: "Tidak ada dasar di sumber",
    };
  });
  const options = usable.map((w, i) => ({ ...w.o, mistake: mistakes[i].id, how: tidy(w.calc) }) as Omit<NonNullable<Item["options"]>[number], "id">);
  options.splice(at, 0, right);
  const item: Item = {
    id, grade: 7, chapter: "ai", skill, type, order, text_en: neat(raw.text_en), text_id: neat(raw.text_id),
    options: options.map((o, i) => ({ id: LETTERS[i], ...o })), answer: LETTERS[at], solution_steps: stepsOf(raw.steps, right.value, raw.style === "fraction" || /\d\/\d/.test(raw.text_en)), status: "auto_passed", source: "ai",
  };
  const map = { grade: 7, book: "", chapters: [{ id: "ai", skills: [skill] }], skills: [{ id: skill }] } as unknown as GradeMap;
  const problems = checkItem(item, map, mistakes);
  // "Berapa banyak mawar?" tidak boleh dijawab 33,6. Satuan ukur seperti cangkir atau kilometer boleh.
  if (!Number.isInteger(right.value) && /\bhow many (?!cups?|liters?|litres?|milliliters?|kilometers?|meters?|centimeters?|kilograms?|grams?|hours?|minutes?|tons?)/i.test(raw.text_en)) problems.push("counts things but the answer is not whole");
  if (/\bsquare of (?:a |the )?\d+(?:\.\d+)? ?(?:m|cm|km|meters?|centimeters?)\b/i.test(item.text_en)) problems.push("a squared length is not a length");
  if (item.text_en.length > 260 || item.text_id.length > 260) problems.push("question is too long");
  if (/gambar|diagram|grafik|tabel|figure|picture|diagram|graph|table/i.test(`${item.text_en} ${item.text_id}`)) problems.push("question needs a picture");
  if (problems.length) throw new Error(problems.join("; "));
  return { item, mistakes };
}

/** Lembar latihan dari usulan AI. Contoh dan jawabannya ditulis dari langkah yang dihitung komputer. */
export function buildSheet(raw: RawSheet, id: string, skill: string): Item {
  const lines = ({ steps, answer, text_en, text_id }: RawWorked) => {
    checkLanguage(text_en, text_id);
    const done = stepsOf(steps, count(answer), /\d\/\d/.test(text_en));
    return { en: done.map((s) => s.text_en).join("\n"), id: done.map((s) => s.text_id).join("\n"), calc: done.map(({ expr, value }) => ({ expr, value })) };
  };
  const ask = (s: string) => neat(s).replace(/^(?:Example|Exercise|Try|Contoh|Latihan)(?: \d+)?\s*[:.]\s*/i, "");
  if (raw.examples.length < 2 || raw.tries.length < 2) throw new Error("needs 2 examples and 2 exercises");
  const blocks: Block[] = [{ kind: "explain", heading_en: raw.idea_title_en, heading_id: raw.idea_title_id, text_en: raw.idea_en, text_id: raw.idea_id }];
  for (const e of raw.examples.slice(0, 2)) {
    const x = lines(e);
    blocks.push({ kind: "example", heading_en: "Example", heading_id: "Contoh", text_en: `${ask(e.text_en)}\n${x.en}`, text_id: `${ask(e.text_id)}\n${x.id}`, calc: x.calc });
  }
  for (const e of raw.tries.slice(0, 2)) {
    const x = lines(e);
    blocks.push({ kind: "try", text_en: ask(e.text_en), text_id: ask(e.text_id), answer_en: x.en, answer_id: x.id, calc: x.calc });
  }
  blocks.push({ kind: "next", heading_en: "You will use this in the next chapter", heading_id: "Nanti dipakai di bab berikutnya", text_en: raw.use_en, text_id: raw.use_id });
  const item: Item = { id, grade: 7, chapter: "ai", skill, type: "bridge", text_en: raw.goal_en, text_id: raw.goal_id, blocks, status: "auto_passed", source: "ai" };
  const map = { grade: 7, book: "", chapters: [{ id: "ai", skills: [skill] }], skills: [{ id: skill }] } as unknown as GradeMap;
  const problems = checkItem(item, map, []);
  if (problems.length) throw new Error(problems.join("; "));
  return item;
}

/** Soal di contoh dan latihan beserta jawaban hitungan komputer, untuk dikerjakan ulang AI kedua. */
export const workedOf = (raw: RawSheet) => [...raw.examples.slice(0, 2), ...raw.tries.slice(0, 2)].map((e) => ({ text_en: neat(e.text_en), text_id: neat(e.text_id), answer: count(e.answer) }));
/** Jawaban AI kedua, misalnya "3/4" atau "-11", sama dengan hitungan komputer. */
export function agrees(given: string, answer: number): boolean {
  try {
    return Math.abs(count(given) - answer) < 1e-6;
  } catch {
    return false;
  }
}

/** Hitungannya hanya memakai bilangan yang ada alasannya di soal. "9 × 12 + 1" ditolak, karena 1 tidak berasal dari mana pun. */
export function grounded(calc: string, question: string): boolean {
  const own = numbersIn(neat(question), "en").map(Math.abs);
  const known = new Set([...own, ...(question.includes("%") ? own.map((n) => n / 100) : [])]);
  return (tidy(calc).match(/\d+(?:\.\d+)?/g) ?? []).map(Number).every((n) => [2, 100, 180, 360].includes(n) || known.has(n) || derived(n, known, true));
}

const VERBS: [RegExp, string][] = [[/\badd(?:s|ing)?\b|\bsum\b/i, "+"], [/\bsubtract|\bminus\b/i, "-"], [/\bmultipl/i, "*"], [/\bdivid/i, "/"]];
/** Keterangannya menyebut operasi yang memang ada di hitungannya. "Membagi" untuk 12 × 12 ditolak. */
export function describes(calc: string, way: string): boolean {
  // Yang disebut setelah "instead of" atau "before" justru operasi yang tidak dilakukan.
  const done = way.split(/\b(?:instead|rather|before|without|not)\b/i)[0];
  return VERBS.every(([verb, sign]) => !verb.test(done) || tidy(calc).includes(sign));
}

/** Dua soal yang isinya sama, walaupun tanda bacanya berbeda. */
export const sameText = (a: string, b: string) => a.toLowerCase().replace(/\W+/g, "") === b.toLowerCase().replace(/\W+/g, "");
