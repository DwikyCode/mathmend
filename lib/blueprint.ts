// Memeriksa kisi-kisi di content/grade-7/blueprint.json dan soal yang dibuat menurut kisi-kisi itu.
// Versi A dan B dari satu nomor harus setara: kalimat dan langkahnya sama, ukuran angkanya sama,
// dan setiap pilihan salah muncul dari kesalahan yang sama.
import { evaluate, figureNumbers, numbersIn, pair, plain } from "./content-check.ts";
import type { Blueprint, Item, Mistake, Reference } from "./types.ts";

const LETTERS = "abcdef";
/** Mengganti huruf a sampai f dengan angka soalnya: "a + b * c" menjadi "(4) + (3) * (5)". */
const fill = (expr: string, n: number[]) => expr.replace(/\b[a-f]\b/g, (letter) => `(${n[LETTERS.indexOf(letter)]})`);

/** Syarat angka seperti "ones(a) + ones(b) >= 10". */
function holds(rule: string, n: number[]): boolean {
  const [, left, sign, right] = fill(rule, n).match(/^(.+?)\s*(<=|>=|!=|<|>|=)\s*(.+)$/)!;
  const [l, r] = [evaluate(left), evaluate(right)];
  return { "<=": l <= r, ">=": l >= r, "!=": l !== r, "<": l < r, ">": l > r, "=": l === r }[sign]!;
}

const keyOf = (q: Item) => q.options!.find((o) => o.id === q.answer)!;

/** Angka yang menentukan satu soal, sesuai urutan di soalnya. */
export function given(q: Item): number[] {
  if (q.figure?.type === "number_line") return [q.figure.max, q.figure.parts, q.figure.tick];
  const inText = numbersIn(q.text_en, "en");
  // Soal "mana yang paling besar" hanya punya angka di pilihannya, jadi yang dibaca angka penyusun kuncinya.
  if (inText.length) return inText;
  return q.figure ? figureNumbers(q.figure) : [...String(keyOf(q).value)].map(Number);
}

/** Soal dan kunci dengan setiap angka diganti 0, dan langkah dengan setiap bilangan diganti 0. Sama berarti bentuk, jumlah langkah, dan ukuran angkanya sama. */
const form = (q: Item) =>
  JSON.stringify([q.text_en, q.text_id, keyOf(q).expr ?? String(keyOf(q).value)]).replace(/\d/g, "0") + JSON.stringify(!q.figure || q.figure.type === "number_line" ? null : q.figure).replace(/"(name_\w+)":"[^"]*"/g, "$1").replace(/\d+/g, "0") + JSON.stringify(q.solution_steps!.map((s) => [s.expr, s.text_en, s.text_id])).replace(/\d[\d.,]*\d|\d/g, "0");
const sorted = (rows: unknown[]) => JSON.stringify(rows.map(plain).sort());

/** Yang tidak cocok antara satu soal dan kisi-kisinya: ukuran angka, kunci, dan kesalahan setiap pilihan salah. */
export function checkAgainst(number: Blueprint, q: Item): string[] {
  const n = given(q);
  const problems = number.fits.filter((rule) => !holds(rule, n)).map((rule) => `${q.id}: its numbers do not fit the blueprint (${rule})`);
  const meant = [["", number.answer], ...number.mistakes.map((m) => [m.mistake, m.how])].map(([mistake, how]) => [mistake, evaluate(fill(how, n))]);
  if (sorted(q.options!.map((o) => [o.mistake ?? "", o.value])) !== sorted(meant)) problems.push(`${q.id}: options do not match the intended mistakes`);
  return problems;
}

/** Yang membuat versi A dan B dari satu nomor tidak setara. */
export function checkVersions(number: Blueprint | undefined, a: Item, b: Item): string[] {
  if (!number) return [`${a.id}: has no blueprint`];
  const problems = [a, b].flatMap((q) => checkAgainst(number, q));
  if (form(a) !== form(b)) problems.push(`${b.id}: wording, steps, or number sizes differ from version A`);
  // Menyalin huruf jawaban teman yang mendapat versi lain tidak boleh berhasil.
  if (a.answer === b.answer) problems.push(`${b.id}: same answer letter as version A`);
  return problems;
}

/** Isi kisi-kisi sendiri: satu untuk setiap nomor kuis, dua bahasa lengkap, serta sumber dan kesalahannya dikenal. */
export function checkBlueprint(numbers: Blueprint[], items: Item[], mistakes: Mistake[], references: Record<string, Reference>): string[] {
  const problems: string[] = [];
  const quiz = items.filter((i) => i.type === "quiz" && !i.version);
  if (sorted(numbers.map((n) => n.id)) !== sorted(quiz.map((i) => i.id))) problems.push("blueprint does not have exactly one entry for every quiz number");
  for (const n of numbers) {
    for (const key of ["example", "tests", "form", "same", "source"]) pair(n, key, problems, n.id);
    checkSource(n, references, problems, n.id);
    if (![n.example_en, n.example_id].every((x) => x?.split("{answer}").length === 2)) problems.push(`${n.id}: the example must show {answer} once`);
    // Angka di contohnya harus angka soal versi A.
    const a = quiz.find((i) => i.id === n.id);
    const shown = a && [...numbersIn(a.text_en, "en"), ...a.options!.flatMap((o) => o.value), ...given(a)];
    if (shown && !numbersIn(n.example_en, "en").every((x) => shown.includes(x))) problems.push(`${n.id}: the example has a number that is not in the question`);
    const research = n.references.some((code) => code !== "book");
    const basis = !n.references.length ? "none" : research ? "research" : "book";
    // Bentuk soal dari buku boleh punya kesalahan yang diambil dari penelitian.
    if (n.basis !== basis && !(n.basis === "book" && n.references.includes("book"))) problems.push(`${n.id}: basis is "${n.basis}" but its references say "${basis}"`);
    if (n.mistakes.length !== 3) problems.push(`${n.id}: needs 3 intended mistakes`);
    const bridge = items.find((i) => i.type === "bridge" && i.skill === a?.skill);
    for (const m of n.mistakes) if (m.see && !bridge?.blocks?.some((b) => b.heading_id === m.see && b.kind !== "try" && b.kind !== "next")) problems.push(`${n.id}: the practice has no part called "${m.see}"`);
    for (const m of n.mistakes)
      if (mistakes.find((x) => x.id === m.mistake)?.skill !== quiz.find((i) => i.id === n.id)?.skill) problems.push(`${n.id}: unknown mistake "${m.mistake}" for this topic`);
  }
  return problems;
}

const NO_BASIS = { source_en: "No basis in the sources", source_id: "Tidak ada dasar di sumber" };

/** Tanpa sumber harus ditulis begitu; dengan sumber harus menyebut halaman, atau bahwa yang terbaca hanya abstraknya. */
export function checkSource(o: Pick<Mistake, "references" | "source_en" | "source_id">, references: Record<string, Reference>, problems: string[], where: string) {
  for (const code of o.references) if (!references[code]) problems.push(`${where}: unknown source "${code}"`);
  const none = o.source_en === NO_BASIS.source_en && o.source_id === NO_BASIS.source_id;
  if (none !== (o.references.length === 0)) problems.push(`${where}: a missing source must be written as "${NO_BASIS.source_en}"`);
  if (o.references.length && !(/\bp\. \d|abstract/i.test(o.source_en) && /\bhlm\. \d|abstrak/i.test(o.source_id))) problems.push(`${where}: does not say where in the source`);
}

/** Daftar nama kesalahan: satu nama untuk satu kesalahan di setiap materi, dan semuanya benar-benar dipakai. */
export function checkMistakes(mistakes: Mistake[], items: Item[], references: Record<string, Reference>): string[] {
  const problems: string[] = [];
  const used = new Set(items.flatMap((i) => (i.options ?? []).map((o) => o.mistake)));
  for (const [n, m] of mistakes.entries()) {
    pair(m, "name", problems, m.id);
    pair(m, "source", problems, m.id);
    checkSource(m, references, problems, m.id);
    for (const key of ["teacher", "question", "student"]) pair(m, key, problems, m.id);
    for (const [id, own] of Object.entries(m.student_at ?? {})) {
      if (!own || !items.some((i) => i.id === id && !i.version && i.options?.some((o) => o.mistake === m.id))) problems.push(`${m.id}: ${id} does not use this mistake`);
      else pair(own, "student", problems, `${m.id}, ${id}`);
    }
    for (const text of [m, ...Object.values(m.student_at ?? {})].flatMap((x) => (x ? [x.student_en, x.student_id] : []))) if (text?.split("{answer}").length !== 2) problems.push(`${m.id}: the student text must show {answer} once`);
    // Nomor kuis pertama memakai pertanyaan utama; setiap nomor lain butuh pertanyaan dengan angkanya sendiri.
    const others = items.filter((i) => i.type === "quiz" && !i.version && i.options?.some((o) => o.mistake === m.id)).slice(1).map((i) => i.id);
    if (sorted(others) !== sorted(Object.keys(m.question_at ?? {}))) problems.push(`${m.id}: needs its own class question for ${others.join(", ") || "no other number"}`);
    for (const [id, q] of Object.entries(m.question_at ?? {})) if (q) pair(q, "question", problems, `${m.id}, ${id}`);
    if (!items.some((i) => i.skill === m.skill)) problems.push(`${m.id}: unknown topic ${m.skill}`);
    if (!used.has(m.id)) problems.push(`${m.id}: is not used by any option`);
    for (const other of mistakes.slice(0, n)) {
      if (other.id === m.id) problems.push(`${m.id}: mistake ids repeat`);
      if (other.skill === m.skill && (other.name_en === m.name_en || other.name_id === m.name_id)) problems.push(`${m.id}: has the same name as ${other.id}`);
    }
  }
  return problems;
}
