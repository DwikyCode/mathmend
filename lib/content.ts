// Isi (peta dasar dan soal) dibaca dari file di folder content/.
import map7 from "@/content/grade-7/map.json";
import ch1 from "@/content/grade-7/ch1-integers.json";
import ch2 from "@/content/grade-7/ch2-rational-numbers.json";
import ch3 from "@/content/grade-7/ch3-ratio.json";
import ch4 from "@/content/grade-7/ch4-algebraic-expressions.json";
import ch5 from "@/content/grade-7/ch5-similarity.json";
import ch6 from "@/content/grade-7/ch6-data-and-diagrams.json";
import { numbers } from "@/content/grade-7/blueprint.json";
import { mistakes } from "@/content/grade-7/mistakes.json";
import references from "@/content/references.json";
import why from "@/content/why.json";
import type { Pack } from "@/lib/ai/make";
import type { Blueprint, Chapter, ChapterFile, GradeMap, Item, Mistake, Reason, Reference, Skill, StudentQuestion } from "@/lib/types";

const maps = [map7] as unknown as GradeMap[];
/** Semua isi, urut menurut babnya. */
export const files = [ch1, ch2, ch3, ch4, ch5, ch6] as unknown as ChapterFile[];

/** Hanya isi yang lolos cek otomatis atau audit manusia yang boleh dipakai. */
const items: Item[] = files.flatMap((f) => f.items).filter((i) => i.status === "auto_passed" || i.status === "human_reviewed");

export const QUESTIONS_PER_SKILL = 3;
export const GRADES_READY = maps.map((m) => m.grade);

/** Isi buatan AI yang sudah disetujui guru, dikenali dari awalan id-nya. Dimuat lib/packs.ts per kuis; isinya tidak pernah berubah. */
const packs = new Map<string, Pack[]>();
const MOST_PACKS = 300;
export const hasPack = (prefix: string) => packs.has(prefix);
export function addPack(prefix: string, content: Pack[]) {
  if (packs.size >= MOST_PACKS) packs.delete(packs.keys().next().value!);
  packs.set(prefix, content);
}
const packOf = (id: string) => packs.get(id.slice(0, id.indexOf("-")));
/** Tempat mencari sebuah soal atau materi: paket AI-nya, atau isi bawaan. */
const itemsFor = (id: string) => packOf(id)?.flatMap((p) => p.items) ?? items;

export function getMap(grade: number): GradeMap | undefined {
  return maps.find((m) => m.grade === grade);
}

export function getChapter(id: string | null): Chapter | undefined {
  return maps.flatMap((m) => m.chapters).find((c) => c.id === id);
}

export function getSkill(id: string): Skill | undefined {
  const own = packOf(id)?.find((p) => p.skill.id === id)?.skill;
  return own ? { ...own, sources: ["draft"] } : maps.flatMap((m) => m.skills).find((s) => s.id === id);
}

export const getMistake = (id: string) => (packOf(id)?.flatMap((p) => p.mistakes) ?? (mistakes as Mistake[])).find((m) => m.id === id);
/** Kisi-kisi satu nomor kuis, dari id soal versi A-nya. */
export function getBlueprint(id: string): Pick<Blueprint, "example_en" | "example_id" | "mistakes"> | undefined {
  const q = packOf(id) && itemsFor(id).find((i) => i.id === id);
  if (!q) return (numbers as Blueprint[]).find((n) => n.id === id);
  return {
    example_en: `The question “${q.text_en}” was answered {answer}.`, example_id: `Soal “${q.text_id}” dijawab {answer}.`,
    mistakes: q.options!.flatMap((o) => (o.mistake ? [{ mistake: o.mistake, how: o.how ?? "" }] : [])),
  };
}

/** Nomor kuis satu dasar, dikenali dari soal versi A-nya. */
function quizItems(skillId: string): Item[] {
  return items.filter((i) => i.type === "quiz" && i.skill === skillId && !i.version).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

/** Dasar yang soalnya sudah lengkap, jadi bisa dipilih untuk kuis. */
export function readySkillIds(grade: number): string[] {
  return (getMap(grade)?.skills ?? []).filter((s) => quizItems(s.id).length >= QUESTIONS_PER_SKILL).map((s) => s.id);
}

/** Soal diselang-seling antardasar: soal pertama tiap dasar, lalu soal kedua, dan seterusnya. */
export function pickQuestionIds(skillIds: string[]): string[] {
  const sets = skillIds.map((s) => quizItems(s).slice(0, QUESTIONS_PER_SKILL));
  return Array.from({ length: QUESTIONS_PER_SKILL }, (_, n) => sets.map((set) => set[n]?.id)).flat().filter((id) => id !== undefined);
}

/** Lembar jembatan untuk satu dasar. Yang ditulis untuk bab ini didahulukan. */
export function getBridge(skillId: string, chapterId: string | null): Item | undefined {
  const found = itemsFor(skillId).filter((i) => i.type === "bridge" && i.skill === skillId);
  return found.find((i) => i.chapter === chapterId) ?? found[0];
}

/** Alasan cara mengajar di lembar satu dasar, beserta sumbernya. */
export function getReason(skillId: string): Reason | undefined {
  const own = packOf(skillId)?.find((p) => p.skill.id === skillId);
  if (own)
    return {
      text_en: own.journals.length ? "An AI wrote this practice. A second AI read the abstracts of these journals and found that they fit this topic." : "An AI wrote this practice. No journal that fits this topic was found.",
      text_id: own.journals.length ? "Latihan ini ditulis AI. AI kedua membaca abstrak jurnal ini dan menilainya cocok untuk materi ini." : "Latihan ini ditulis AI. Tidak ditemukan jurnal yang cocok untuk materi ini.",
      references: own.journals.map((j) => ({ label_en: `${j.authors} (${j.year}), ${j.title}`, label_id: `${j.authors} (${j.year}), ${j.title}`, url: j.url, read: "abstract" as const })),
    };
  const found = (why.reasons as Record<string, { text_en: string; text_id: string; references: string[] }>)[skillId];
  const all = references as Record<string, Reference>;
  return found && { ...found, references: found.references.map((code) => all[code]) };
}

/** Soal cek di akhir jembatan untuk satu dasar. Yang ditulis untuk bab ini didahulukan. */
export function getChecks(skillId: string, chapterId: string | null): Item[] {
  const found = itemsFor(skillId).filter((i) => i.type === "check" && i.skill === skillId).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const chapter = found.some((i) => i.chapter === chapterId) ? chapterId : found[0]?.chapter;
  return found.filter((i) => i.chapter === chapter);
}

export function getQuestions(ids: string[]): Item[] {
  return ids.map((id) => itemsFor(id).find((i) => i.id === id)).filter((i) => i !== undefined);
}

/** Semua versi yang siap dipakai untuk setiap nomor kuis, versi A di depan. Versi untuk satu siswa dipilih oleh versionsFor(). */
export function getVersions(questionIds: string[]): Item[][] {
  return questionIds.map((id) => getQuestions([id, `${id}b`])).filter((versions) => versions.length > 0);
}

export function forStudent(q: Item): StudentQuestion {
  return {
    id: q.id,
    text_en: q.text_en,
    text_id: q.text_id,
    figure: q.figure,
    options: (q.options ?? []).map(({ id, text_en, text_id }) => ({ id, text_en, text_id })),
  };
}
