export type Lang = "en" | "id";
export type Value = number | number[];

/** `from` adalah garis kecil tempat gerakannya mulai. Kalau ada, gambarnya menampilkan panah dari sana ke `tick`. */
export type Figure = { type: "number_line"; min: number; max: number; parts: number; label: string; tick: number; from?: number };
/** Susunan ke bawah, misalnya 403 − 167. Simpanan dan pinjamannya dihitung dari kedua bilangan. */
export type ColumnFigure = { type: "columns"; a: number; op: "+" | "-"; b: number };
/**
 * `expr` hanya untuk pilihan berupa hitungan, misalnya 5 × 20 + 5 × 3.
 * `mistake` dan `how` hanya untuk pilihan salah: nama kesalahan yang dituju dan hitungan keliru yang menghasilkannya.
 */
export type Option = { id: string; value: Value; expr?: string; text_en: string; text_id: string; mistake?: string; how?: string };
export type Step = { expr: string; value: Value; text_en: string; text_id: string };
export type Calc = { expr: string; value: Value };

export type Block = {
  kind: "explain" | "example" | "try" | "next";
  heading_en?: string;
  heading_id?: string;
  text_en: string;
  text_id: string;
  answer_en?: string;
  answer_id?: string;
  figure?: Figure | ColumnFigure;
  /** Susunan di jawaban latihan. Baru tampil bersama jawabannya. */
  answer_figure?: ColumnFigure;
  calc?: Calc[];
};

export type ItemStatus = "unchecked" | "auto_passed" | "human_reviewed" | "needs_fix";

export type Item = {
  id: string;
  grade: number;
  chapter: string;
  skill: string;
  type: "quiz" | "bridge" | "check";
  order?: number;
  /** Hanya untuk soal kuis. Kosong berarti versi A; versi B memakai id versi A ditambah huruf b. */
  version?: "B";
  text_en: string;
  text_id: string;
  figure?: Figure;
  options?: Option[];
  answer?: string;
  solution_steps?: Step[];
  blocks?: Block[];
  status: ItemStatus;
  /** Catatan pemeriksa untuk butir yang perlu diperbaiki. */
  review_note?: string;
  /** Sidik isi saat diperiksa manusia; lihat lib/review.ts. */
  review_hash?: string;
  source: string;
};

export type ChapterFile = { grade: number; chapter: string; items: Item[] };

export type Source = "curriculum" | "draft" | "eedi_supported";
/** `name` lengkap untuk pemeriksa isi, `short` yang dipakai di semua halaman, `example` contoh angka yang bukan soal kuis. */
export type Skill = { id: string; name_en: string; name_id: string; short_en: string; short_id: string; example?: string; sources: Source[] };
export type Chapter = {
  id: string;
  number: number;
  title_en: string;
  title_id: string;
  map_status: "approved" | "draft";
  skills: string[];
};
export type GradeMap = { grade: number; book: string; chapters: Chapter[]; skills: Skill[] };

/** Sumber penelitian dan buku. `read` mencatat yang terbaca: seluruh isinya, bagian yang dipakai saja, atau hanya abstraknya. */
export type Reference = { label_en: string; label_id: string; url: string; read: "full" | "part" | "abstract" };

/** Satu kesalahan dan sumbernya. Namanya dipakai bersama oleh versi A, versi B, dan soal terakhir di materi yang sama. */
export type Mistake = {
  id: string; skill: string; name_en: string; name_id: string;
  /** Kode di content/references.json; kosong berarti tidak ada dasar di sumber. */
  references: string[]; source_en: string; source_id: string;
};

/** Kisi-kisi satu nomor kuis. Huruf a, b, c, d mewakili angka di soal sesuai urutannya. */
export type Blueprint = {
  /** Id soal versi A. */
  id: string;
  tests_en: string; tests_id: string; form_en: string; form_id: string; same_en: string; same_id: string;
  /** Asal jenis soalnya. */
  basis: "research" | "book" | "none"; references: string[]; source_en: string; source_id: string;
  answer: string; mistakes: { mistake: string; how: string }[];
  /** Syarat angka supaya kesulitannya sama. */
  fits: string[];
};
/** Alasan memakai cara mengajar di satu lembar. Hanya untuk guru. */
export type Reason = { text_en: string; text_id: string; references: Reference[] };

/** Soal yang dikirim ke browser siswa: tanpa kunci, langkah, atau nama dasar. */
export type StudentQuestion = {
  id: string;
  text_en: string;
  text_id: string;
  figure?: Figure;
  options: { id: string; text_en: string; text_id: string }[];
};

export type Answers = Record<string, string>;

/** Isi lembar jembatan yang ditampilkan: isi bawaan, atau versi yang sudah diubah guru. */
export type Sheet = { text_en: string; text_id: string; blocks: Block[] };

/** Lembar yang dikirim ke HP siswa, beserta soal ceknya tanpa kunci. */
export type StudentSheet = { skill: string; sheet: Sheet; checks: StudentQuestion[] };

/** Balasan server ke halaman siswa (kuis dan jembatan). `quiz`: siswa perlu mengerjakan kuis dulu. */
export type SaveReply =
  | { ok: true; finished: boolean; skill?: string }
  | { ok: false; reason: "gone" | "closed" | "taken" | "none" | "quiz" | "invalid" | "server" };
