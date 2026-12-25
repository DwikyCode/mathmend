// Kelas contoh untuk tombol "Try the demo". Semua nama siswa dan jawabannya karangan.
import { getChecks, getMap, getVersions, pickQuestionIds, readySkillIds } from "@/lib/content";
import { classResult } from "@/lib/results";
import { recordAnswers, scoreAnswers } from "@/lib/scoring";
import type { Answers, Item } from "@/lib/types";
import { versionsFor } from "@/lib/versions";

export const DEMO_GRADE = 7;
/** Bab kedua hanya dipakai jika soal bab pertama sedang diperbaiki. */
const CHAPTERS = ["g7-ch4", "g7-ch1"];

type Plan = {
  name: string;
  /** Jumlah benar per dasar, sesuai urutan dasar di kuis. Kosong: belum membuka kuis. */
  quiz?: [number, number, number];
  /** Kuisnya sudah dibuka tetapi belum dikirim. */
  working?: true;
  blank?: number;
  left?: number;
  minutes?: number;
  /** Jumlah benar di soal cek untuk setiap lembar jembatan yang sudah dikirim. */
  checks?: number[];
  /** Di latihan pertamanya, jawabannya masih cocok dengan pola kelas. */
  still?: true;
  /** Sedang membaca lembar berikutnya. */
  reading?: true;
};

const CLASS: Plan[] = [
  { name: "Ayu", quiz: [1, 0, 0], checks: [0] },
  { name: "Bima", quiz: [2, 1, 0], checks: [2] },
  { name: "Citra", quiz: [2, 1, 1], checks: [1, 2] },
  { name: "Dewi", quiz: [1, 1, 1], blank: 4, checks: [1], reading: true },
  { name: "Eko", quiz: [3, 1, 0], checks: [2] },
  { name: "Fajar", quiz: [2, 0, 1], checks: [0] },
  { name: "Gita", quiz: [3, 1, 1], checks: [2] },
  { name: "Hadi", quiz: [3, 2, 0], checks: [1], still: true },
  { name: "Indah", quiz: [2, 2, 1], blank: 1, checks: [2] },
  { name: "Joko", quiz: [1, 2, 2], checks: [2] },
  { name: "Kirana", quiz: [3, 2, 1], left: 2, checks: [2] },
  { name: "Lukman", quiz: [3, 1, 2], checks: [2] },
  { name: "Maya", quiz: [2, 2, 2], reading: true },
  { name: "Nanda", quiz: [3, 2, 1] },
  { name: "Oki", quiz: [3, 3, 1], checks: [2] },
  { name: "Putri", quiz: [3, 2, 2], minutes: 21, checks: [1] },
  { name: "Raka", quiz: [3, 3, 2] },
  { name: "Sari", quiz: [3, 3, 3] },
  { name: "Tono", quiz: [3, 3, 2] },
  { name: "Umar", quiz: [3, 2, 3] },
  { name: "Vina", quiz: [3, 3, 3] },
  { name: "Wahyu", quiz: [1, 1, 0], working: true },
  { name: "Yuni" },
  { name: "Zaki" },
];

/**
 * Kesalahan yang dipilih beberapa siswa contoh di satu nomor, supaya pola kelasnya terlihat begitu demo dibuka.
 * Siswa lain yang salah di nomor itu memilih kesalahan lain. Polanya tetap dihitung dengan aturan yang sama seperti kelas sungguhan.
 */
const SHARED: Record<string, { mistake: string; names: string[] }> = {
  "g7-ch4-dis-q2": { mistake: "dis-first-only", names: ["Ayu", "Bima", "Citra", "Eko", "Fajar", "Gita", "Hadi", "Kirana", "Nanda"] },
  "g7-ch4-ord-q2": { mistake: "ord-left-to-right", names: ["Ayu", "Bima", "Citra", "Eko", "Fajar", "Lukman"] },
  // Terlalu sedikit untuk menjadi pola: menjaga jawaban lain di nomor ini tetap menyebar.
  "g7-ch4-int-q3": { mistake: "int-ignores-minus", names: ["Ayu", "Citra", "Joko"] },
};
const GUIDED = { name: "Bima", question: "g7-ch4-dis-q2" };
/** Kesalahan yang muncul lagi di soal terakhir latihan, untuk siswa yang jawabannya masih cocok dengan pola kelas. */
const AGAIN = SHARED["g7-ch4-dis-q2"].mistake;

/** Jawaban karangan: `right` benar, lalu `blank` kosong, sisanya pilihan yang salah. `aim` memilih kesalahan tertentu untuk sebuah soal. */
function answer(questions: Item[], right: number, blank: number, vary: number, aim: (q: Item) => { only?: string; not?: string } = () => ({})): Answers {
  const answers: Answers = {};
  questions.forEach((q, n) => {
    if (n < right) answers[q.id] = q.answer!;
    else if (n >= right + blank) {
      const { only, not } = aim(q);
      const all = q.options!.filter((o) => o.id !== q.answer);
      const aimed = all.filter((o) => (only ? o.mistake === only : o.mistake !== not));
      const wrong = aimed.length ? aimed : all;
      answers[q.id] = wrong[(vary + n) % wrong.length].id;
    }
  });
  return answers;
}

/** Siswa dan hasil kuis untuk satu salinan kelas contoh; latihannya belum dibagikan. Versi soal dan hasilnya dihitung dengan aturan yang sama seperti kelas sungguhan. */
export function buildDemo(newId: () => string, now: Date, code: string) {
  const ready = readySkillIds(DEMO_GRADE);
  const chapters = CHAPTERS.map((id) => getMap(DEMO_GRADE)!.chapters.find((c) => c.id === id)!);
  const chapter = chapters.find((c) => c.skills.slice(0, 3).every((s) => ready.includes(s))) ?? chapters[0];
  const skill_ids = chapter.skills.slice(0, 3);
  const quiz = { code, chapter_id: chapter.id, skill_ids, question_ids: pickQuestionIds(skill_ids), start_skill: null };
  const numbers = getVersions(quiz.question_ids);

  const begin = now.getTime() - 2 * 60 * 60 * 1000;
  const at = (minutes: number) => new Date(begin + minutes * 60 * 1000).toISOString();

  const students = CLASS.map((p, position) => {
    let id = newId();
    // Siswa yang ditunjuk panduan mendapat soal yang sama dengan contoh di pola kelas, supaya hubungannya langsung terlihat.
    if (p.name === GUIDED.name && numbers.flat().some((q) => q.id === GUIDED.question)) while (!versionsFor(code, id, numbers).some((q) => q.id === GUIDED.question)) id = newId();
    return { id, name: p.name, position };
  });
  const attempts = CLASS.flatMap((p, i) => {
    if (!p.quiz) return [];
    const questions = versionsFor(code, students[i].id, numbers);
    let blank = p.blank ?? 0;
    const aim = (q: Item) => {
      const shared = SHARED[q.version ? q.id.slice(0, -1) : q.id];
      return !shared ? {} : shared.names.includes(p.name) ? { only: shared.mistake } : { not: shared.mistake };
    };
    const answers = skill_ids.reduce<Answers>((all, skill, s) => {
      const right = p.quiz![s];
      const empty = Math.min(blank, 3 - right);
      blank -= empty;
      return { ...all, ...answer(questions.filter((q) => q.skill === skill), right, empty, i, aim) };
    }, {});
    const score = scoreAnswers(questions, answers);
    const started = i * 0.1;
    const done = !p.working;
    return [{
      student_id: students[i].id,
      answers: recordAnswers(questions, answers),
      correct_by_skill: done ? score.correctBySkill : null,
      total_correct: done ? score.total : null,
      blank_count: done ? score.blank : null,
      left_page_count: p.left ?? 0,
      started_at: at(started),
      submitted_at: done ? at(started + (p.minutes ?? 3.5 + (i % 6) * 0.5)) : null,
    }];
  });
  return { quiz, students, attempts };
}

const has = (q: Item, mistake: string) => q.options!.some((o) => o.mistake === mistake);

type Bridge = { student_id: string; skill_id: string; answers: Answers; correct: number | null; question_count: number | null; started_at: string; submitted_at: string | null };
type Quiz = Parameters<typeof classResult>[0] & { chapter_id: string | null };

/**
 * Latihan siswa contoh, dibuat saat pengunjung menekan "Bagikan latihan soal" supaya perubahannya terlihat.
 * Siswa dicari dari namanya; nama yang sudah diganti, dihapus, atau belum selesai kuis dilewati.
 */
export function demoPractice(quiz: Quiz, students: { id: string; name: string }[], attempts: Parameters<typeof classResult>[2], now: Date): Bridge[] {
  const begin = now.getTime() - 60 * 60 * 1000;
  const at = (minutes: number) => new Date(begin + minutes * 60 * 1000).toISOString();
  const bridges: Bridge[] = [];
  const rounds = Math.max(...CLASS.map((p) => (p.checks?.length ?? 0) + (p.reading ? 1 : 0)));
  for (let round = 0; round < rounds; round++) {
    // Lembar berikutnya ditentukan aturan, bukan ditulis tangan.
    const { rows } = classResult(quiz, students, attempts, [...bridges]);
    CLASS.forEach((p, i) => {
      const right = p.checks?.[round];
      const reading = right === undefined && p.reading === true && round === (p.checks?.length ?? 0);
      const row = rows.find((r) => r.name === p.name && r.status === "finished");
      const skill = row?.step.sheet;
      if (!row || !skill || (right === undefined && !reading)) return;
      const checks = getChecks(skill, quiz.chapter_id);
      const still = round === 0 && (p.still === true || right === 0);
      // Yang masih cocok dengan pola kelas salah di soal yang memuat kesalahan itu.
      const order = still ? [...checks].sort((a, b) => Number(has(a, AGAIN)) - Number(has(b, AGAIN))) : checks;
      const started = round * 15 + i * 0.1;
      bridges.push({
        student_id: row.id,
        skill_id: skill,
        answers: reading ? {} : answer(order, right!, 0, i, () => (still ? { only: AGAIN } : { not: AGAIN })),
        correct: reading ? null : right!,
        question_count: reading ? null : checks.length,
        started_at: at(started),
        submitted_at: reading ? null : at(started + 9),
      });
    });
  }
  return bridges;
}
