// Menyusun pola dan jawaban salah menjadi teks dua bahasa untuk halaman hasil guru. Aturannya ada di patterns.ts.
import { getBlueprint, getChecks, getMistake, getVersions } from "@/lib/content";
import { afterPractice, canRecheck, classPatterns, picksAgain, wrongPicks, type Practice } from "@/lib/patterns";
import type { Answers, Figure } from "@/lib/types";

type Text<K extends string> = Record<`${K}_en` | `${K}_id`, string>;
/** Satu pola kelas yang sudah boleh tampil. `example` kosong kalau tidak ada siswa yang mendapat soal contohnya. */
export type PatternView = { id: string; students: number; example: Text<"text"> | null; after: { done: number; still: number } | null } & Text<"teacher"> & Text<"question">;
/** Satu jawaban salah seorang siswa. `still`: jawabannya masih cocok setelah latihan; null kalau tidak bisa dicek. */
export type WrongView = { id: string; skill: string; figure?: Figure; question: Text<"text">; answer: Text<"text">; still: boolean | null; /** Cocok dengan pola utama kelas. */ main: boolean } & Text<"teacher">;
export type Insight = { patterns: PatternView[]; wrong: Record<string, WrongView[]> };

type Quiz = { question_ids: string[]; chapter_id: string | null };
type Attempt = { student_id: string; answers: Answers; submitted_at: string | null };

const fill = (text: string, { answer }: { answer: string }) => text.replace("{answer}", () => answer);
const both = <K extends string>(from: Text<K>, key: K) => ({ [`${key}_en`]: from[`${key}_en`], [`${key}_id`]: from[`${key}_id`] }) as Text<K>;

/** `here`: siswa yang masih ada di kelas. `start`: materi "Ulangi dulu". `enough`: kesimpulan kelas sudah boleh tampil. */
export function classInsight(quiz: Quiz, here: string[], attempts: Attempt[], opened: (Attempt & { skill_id: string })[], start: string | null, enough: boolean): Insight {
  const numbers = getVersions(quiz.question_ids);
  const papers = attempts.filter((a) => a.submitted_at && here.includes(a.student_id)).map((a) => ({ student: a.student_id, answers: a.answers }));
  const practices: Practice[] = opened.filter((o) => o.submitted_at).map((o) => ({ student: o.student_id, skill: o.skill_id, answers: o.answers }));
  const checks = (skill: string) => getChecks(skill, quiz.chapter_id);

  const found = enough ? classPatterns(numbers, papers, start) : [];
  const patterns = found.map((p): PatternView => {
    const m = getMistake(p.mistake)!;
    const a = numbers.find(([q]) => q.id === p.number)![0];
    const number = getBlueprint(p.number)!;
    const option = a.options!.find((o) => o.mistake === p.mistake)!;
    return {
      id: `${p.number}:${p.mistake}`, students: p.students.length, ...both(m, "teacher"), ...both(m.question_at?.[p.number] ?? m, "question"),
      example: p.seenA ? { text_en: fill(number.example_en, { answer: option.text_en }), text_id: fill(number.example_id, { answer: option.text_id }) } : null,
      after: afterPractice(p, checks(p.skill), practices),
    };
  });

  const wrong = Object.fromEntries(papers.map(({ student, answers }) => [student, wrongPicks(numbers, answers).map(({ number, question, option, mistake }): WrongView => {
    const practice = practices.find((x) => x.student === student && x.skill === question.skill);
    return {
      id: question.id, skill: question.skill, figure: question.figure, question: both(question, "text"), answer: both(option, "text"), ...both(getMistake(mistake)!, "teacher"),
      main: found[0]?.number === number && found[0].mistake === mistake,
      still: practice && canRecheck(checks(question.skill), mistake) ? picksAgain(checks(question.skill), practice.answers, mistake) : null,
    };
  })]));
  return { patterns, wrong };
}
