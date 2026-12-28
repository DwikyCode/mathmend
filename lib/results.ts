// Menyusun hasil kuis satu kelas dari pengerjaan siswa. Aturannya ada di support.ts.
import { classOrder, classStart, doubts, enoughFinished, nextStep, studentOrder, supportLevel, type Doubt, type Level, type Outcome, type SkillTally, type Start, type Step, type Tally } from "./support.ts";

export const OUTCOMES = ["ready", "other", "teacher"] as const satisfies readonly Outcome[];
export const STATUSES = ["finished", "working", "none"] as const;
export type Status = (typeof STATUSES)[number];
/** Kelompok siswa menurut tindakan guru: dampingi, latihan sendiri, lanjut ke bab baru, atau tunggu kuisnya. */
export const GROUPS = ["help", "practice", "ready", "unfinished"] as const;
export type Group = (typeof GROUPS)[number];

type Quiz = { skill_ids: string[]; question_ids: string[]; start_skill: string | null };
type Attempt = {
  student_id: string;
  correct_by_skill: Record<string, number> | null;
  total_correct: number | null;
  blank_count: number | null;
  left_page_count: number;
  started_at: string;
  submitted_at: string | null;
  source?: "link" | "paper";
  answers?: Record<string, string>;
};

type Opened = { student_id: string; skill_id: string; correct: number | null; question_count: number | null; submitted_at: string | null };

export type ResultRow = {
  id: string;
  name: string;
  status: Status;
  group: Group;
  /** Lembar jembatan yang sudah dibuka, dari yang paling awal; check kosong selama belum dikirim. */
  sheets: { skill: string; check: Tally | null }[];
  step: Step;
  /** Lembar untuk siswa ini sekarang: yang sedang dibuka, atau yang berikutnya. */
  sheet: string | null;
  /** Hanya ada setelah siswa menekan Selesai. */
  result: null | {
    level: Level;
    correct: number;
    blank: number;
    doubts: Doubt[];
    scores: SkillTally[];
    /** Nilainya diketik guru dari kertas, jadi jawaban per soalnya tidak ada. Jawaban yang dibaca dari foto punya. */
    paper: boolean;
    /** Titik mulai; kosong untuk siswa yang siap lanjut. */
    start: SkillTally | null;
  };
};

export type ClassResult = {
  questions: number;
  counts: Record<Status, number>;
  /** Sudah cukup banyak yang selesai untuk menampilkan kesimpulan kelas. */
  enough: boolean;
  groups: Record<Group, number>;
  /** Hasil cek terakhir setelah jembatan. */
  outcomes: Record<Outcome, number>;
  /** Jumlah benar seluruh kelas per dasar, sesuai urutan di kuis. */
  topics: SkillTally[];
  start: Start;
  rows: ResultRow[];
};

const AFTER_QUIZ: Record<Level, Group> = { help: "help", monitor: "practice", ready: "ready" };
const AFTER_PRACTICE: Record<Outcome, Group> = { teacher: "help", other: "practice", ready: "ready" };

/** Satu siswa hanya punya satu kelompok. Hasil latihan terakhir menggantikan hasil kuis. */
export function groupOf(level: Level | null, outcome: Outcome | null): Group {
  if (outcome) return AFTER_PRACTICE[outcome];
  return level ? AFTER_QUIZ[level] : "unfinished";
}

/** Nilai dari kertas tidak punya lama pengerjaan, dan tidak ikut dibandingkan. */
const seconds = (a: Attempt) => (a.submitted_at && a.source !== "paper" ? Math.max(0, (Date.parse(a.submitted_at) - Date.parse(a.started_at)) / 1000) : null);

export function classResult(quiz: Quiz, students: { id: string; name: string }[], attempts: Attempt[], opened: Opened[] = []): ClassResult {
  // Setiap dasar di satu kuis punya jumlah soal yang sama.
  const perSkill = quiz.question_ids.length / quiz.skill_ids.length;
  const scoresOf = (a: Attempt): SkillTally[] => quiz.skill_ids.map((skill) => ({ skill, correct: a.correct_by_skill?.[skill] ?? 0, of: perSkill }));

  const here = new Set(students.map((s) => s.id));
  const finished = attempts.filter((a) => a.submitted_at && here.has(a.student_id));
  const topics = quiz.skill_ids.map((skill) => ({
    skill,
    correct: finished.reduce((sum, a) => sum + (a.correct_by_skill?.[skill] ?? 0), 0),
    of: finished.length * perSkill,
  }));

  const start = classStart(topics, quiz.start_skill);
  const order = classOrder(topics, start.skill);
  const times = finished.map(seconds).filter((s) => s !== null);

  const rows = students.map((s): ResultRow => {
    const a = attempts.find((x) => x.student_id === s.id);
    const sheets = opened
      .filter((b) => b.student_id === s.id)
      .map((b) => ({ skill: b.skill_id, check: b.submitted_at ? { correct: b.correct ?? 0, of: b.question_count ?? 0 } : null }));
    const checks = sheets.flatMap(({ skill, check }) => (check ? [{ skill, ...check }] : []));
    const bridge = (level: Level | null, own: string[]) => {
      const step = nextStep(level, own, checks);
      return { sheets, step, group: groupOf(level, step.outcome), sheet: sheets.find((b) => !b.check)?.skill ?? step.sheet };
    };
    // Siswa yang belum punya hasil kuis mendapat titik mulai kelas.
    if (!a?.submitted_at) return { id: s.id, name: s.name, status: a ? "working" : "none", result: null, ...bridge(null, order) };
    const scores = scoresOf(a);
    const correct = a.total_correct ?? 0;
    const blank = a.blank_count ?? 0;
    const level = supportLevel({ correct, of: quiz.question_ids.length });
    const own = studentOrder(scores, order);
    return {
      id: s.id, name: s.name, status: "finished", ...bridge(level, own),
      result: {
        level, correct, blank, scores, paper: a.source === "paper" && !Object.keys(a.answers ?? {}).length,
        doubts: doubts({ blank, left: a.left_page_count, seconds: seconds(a) }, times),
        start: level === "ready" ? null : (scores.find((x) => x.skill === own[0]) ?? null),
      },
    };
  });

  // Urutan kelompok, lalu yang nilai kuisnya paling rendah; di kelompok terakhir, yang sedang mengerjakan lebih dulu.
  const place = (r: ResultRow) => GROUPS.indexOf(r.group) * STATUSES.length + STATUSES.indexOf(r.status);
  rows.sort((a, b) => place(a) - place(b) || (a.result?.correct ?? 0) - (b.result?.correct ?? 0));

  const count = <K extends string>(keys: readonly K[], of: (r: ResultRow) => K | undefined) =>
    Object.fromEntries(keys.map((k) => [k, rows.filter((r) => of(r) === k).length])) as Record<K, number>;
  return {
    questions: quiz.question_ids.length,
    counts: count(STATUSES, (r) => r.status),
    enough: enoughFinished(finished.length, students.length),
    groups: count(GROUPS, (r) => r.group),
    outcomes: count(OUTCOMES, (r) => r.step.outcome ?? undefined),
    topics, start, rows,
  };
}

/** Latihan terakhir yang sudah dikirim siswa, dengan hasil soal terakhirnya. null kalau belum ada yang dikirim. */
export function lastPractice(sheets: ResultRow["sheets"]): SkillTally | null {
  const last = sheets.findLast((s) => s.check);
  return last?.check ? { skill: last.skill, ...last.check } : null;
}

/** Siswa yang sekarang mendapat lembar satu dasar. Yang belum selesai kuis baru ikut setelah kuisnya ditutup. */
export const readersOf = (rows: ResultRow[], skill: string, quizOpen: boolean) =>
  rows.filter((r) => r.sheet === skill && (r.status === "finished" || !quizOpen));

/** Siswa yang sudah menyelesaikan lembar satu dasar. Setelah selesai, ia tidak lagi termasuk `readersOf` dasar itu. */
export const doneWith = (rows: ResultRow[], skill: string) => rows.filter((r) => r.sheets.some((s) => s.skill === skill && s.check));

/** Masih ada yang ditunggu guru: kuis yang belum selesai, atau latihan yang sudah dibagikan. */
export const stillWaiting = (rows: ResultRow[], shared: boolean) => rows.some((r) => r.status !== "finished" || (shared && r.sheet !== null));

export type Progress = Record<Status, number>;

/** Berapa siswa yang selesai, sedang mengerjakan, dan belum membuka. null kalau tidak ada lagi yang ditunggu. */
export function progressOf(rows: ResultRow[], shared: boolean): { quiz: Progress | null; practice: Progress | null } {
  const count = (list: Status[]): Progress | null => {
    const n = (s: Status) => list.filter((x) => x === s).length;
    return list.some((s) => s !== "finished") ? { finished: n("finished"), working: n("working"), none: n("none") } : null;
  };
  // Latihan hanya menghitung siswa yang sudah selesai kuis dan memang mendapat latihan.
  const readers = shared ? rows.filter((r) => r.status === "finished" && (r.sheet || r.sheets.length)) : [];
  return {
    quiz: count(rows.map((r) => r.status)),
    practice: count(readers.map((r) => (r.sheets.some((s) => !s.check) ? "working" : r.sheet ? "none" : "finished"))),
  };
}

/** Di kelas demo, hanya siswa ini yang bisa dicoba pengunjung; nama lain sudah dipakai data karangan. */
export const canTakeQuiz = (r: ResultRow) => r.status === "none";
export const canOpenSheet = (r: ResultRow) => r.status === "finished" && r.sheet !== null && r.sheets.every((s) => s.check !== null);

/** Yang akan terbuka untuk satu nama di kelas demo. `next`: latihan materi berikutnya, setelah satu latihan selesai. */
export type Task = "quiz" | "practice" | "next" | "done";

/**
 * Isi layar pilih nama di kelas demo: apa yang akan terbuka untuk nama ini, beserta materi latihannya.
 * Nama yang tidak bisa dicoba hanya tampil kalau pengunjung ini sendiri yang baru menyelesaikannya (`mine`).
 */
export function demoTask(r: ResultRow, shared: boolean, mine: boolean): { task: Task; skill?: string | null } | null {
  if (canTakeQuiz(r)) return { task: "quiz" };
  if (shared && canOpenSheet(r)) return { task: r.sheets.length ? "next" : "practice", skill: r.sheet };
  return mine && r.status === "finished" && r.sheets.every((s) => s.check) ? { task: "done" } : null;
}
