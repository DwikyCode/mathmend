// Aturan tingkat bantuan, titik mulai, dan cek ulang.
// Semua perbandingan persentase memakai bilangan bulat supaya nilai batasnya tepat.

export type Level = "help" | "monitor" | "ready";
export type Outcome = "ready" | "other" | "teacher";
export type Doubt = "blank" | "left" | "slow";
export type Tally = { correct: number; of: number };
export type SkillTally = Tally & { skill: string };

/** Selisih dua dasar di bawah angka ini (poin persentase) dianggap berdekatan. */
const CLOSE = 10;

/**
 * Tingkat bantuan dari nilai total: di bawah 50%, 50% sampai di bawah 85%, dan 85% ke atas.
 * Untuk 9 soal hasilnya sama dengan 0-4, 5-7, dan 8-9 benar.
 */
export function supportLevel({ correct, of }: Tally): Level {
  if (of < 1) throw new RangeError("a quiz needs at least one question");
  if (correct * 100 < of * 50) return "help";
  if (correct * 100 < of * 85) return "monitor";
  return "ready";
}

/** Kesimpulan kelas baru tampil setelah minimal setengah siswa selesai. */
export const enoughFinished = (finished: number, students: number) => finished > 0 && finished * 2 >= students;

/** Negatif jika persentase a lebih rendah dari b. */
const byShare = (a: Tally, b: Tally) => a.correct * b.of - b.correct * a.of;

/** Dasar dari persentase benar terendah ke tertinggi. Kalau sama, urutan di kuis dipertahankan. */
export function rankSkills(tallies: SkillTally[]): SkillTally[] {
  return [...tallies].sort(byShare);
}

/** Titik mulai kelas, dan dasar lain yang hasilnya berdekatan. */
export type Start = { skill: string | null; near: string[] };

/**
 * Titik mulai kelas: dasar terendah; kalau sama persis, yang urutannya lebih dulu di bab.
 * `near` berisi dasar lain yang selisihnya dengan dasar terendah kurang dari 10 poin, dimulai dari pilihan berikutnya.
 * Pilihan guru (`chosen`) hanya berlaku selama dasar itu masih berdekatan.
 */
export function classStart(tallies: SkillTally[], chosen?: string | null): Start {
  const ranked = rankSkills(tallies);
  const low = ranked[0];
  // Belum ada hasil, atau semua jawaban benar: tidak ada yang perlu dimulai.
  if (!low || low.of === 0 || low.correct === low.of) return { skill: null, near: [] };
  const close = ranked.filter((t) => byShare(t, low) * 100 < CLOSE * low.of * t.of).map((t) => t.skill);
  const at = Math.max(0, close.indexOf(chosen ?? ""));
  return { skill: close[at], near: [...close.slice(at + 1), ...close.slice(0, at)] };
}

/** Urutan dasar untuk memutus nilai seri: titik mulai kelas dulu, lalu dari persentase kelas terendah. */
export function classOrder(tallies: SkillTally[], start: string | null): string[] {
  const order = rankSkills(tallies).map((t) => t.skill);
  return start && order.includes(start) ? [start, ...order.filter((s) => s !== start)] : order;
}

/** Urutan dasar untuk satu siswa: nilai terendah dulu; kalau seri, ikuti urutan kelas. */
export function studentOrder(scores: SkillTally[], order: string[]): string[] {
  const place = (s: SkillTally) => (order.includes(s.skill) ? order.indexOf(s.skill) : order.length);
  return [...scores].sort((a, b) => byShare(a, b) || place(a) - place(b)).map((s) => s.skill);
}

/** Cek setelah jembatan: 2 benar = siap lanjut, 1 benar = coba dasar lain, 0 benar = perlu guru. */
export function recheckOutcome({ correct, of }: Tally): Outcome {
  if (correct <= 0) return "teacher";
  return correct >= of ? "ready" : "other";
}

export type Step = { outcome: Outcome | null; sheet: string | null };

/**
 * Langkah siswa sekarang: hasil cek terakhir dan lembar jembatan berikutnya (null = tidak ada).
 * `order` dari studentOrder, `checks` semua cek yang sudah dikirim dari yang paling awal.
 */
export function nextStep(level: Level | null, order: string[], checks: SkillTally[]): Step {
  const last = checks.at(-1);
  if (!last) return { outcome: null, sheet: level === "ready" ? null : (order[0] ?? null) };
  const outcome = recheckOutcome(last);
  if (outcome !== "other") return { outcome, sheet: null };
  const sheet = order.find((s) => !checks.some((c) => c.skill === s));
  // Semua dasar di kuis sudah dicoba, jadi langkah berikutnya bersama guru.
  return sheet ? { outcome, sheet } : { outcome: "teacher", sheet: null };
}

const SLOW_TIMES = 3;
const SLOW_SECONDS = 10 * 60;
const SLOW_NEEDS = 5;

/** Alasan hasil ditandai "belum pasti". Ini bukan bukti kecurangan. */
export function doubts(one: { blank: number; left: number; seconds: number | null }, classSeconds: number[]): Doubt[] {
  const found: Doubt[] = [];
  if (one.blank >= 2) found.push("blank");
  if (one.left > 0) found.push("left");
  if (one.seconds !== null && one.seconds > SLOW_SECONDS && classSeconds.length >= SLOW_NEEDS) {
    const sorted = [...classSeconds].sort((a, b) => a - b);
    const usual = sorted[Math.floor((sorted.length - 1) / 2)];
    if (one.seconds > usual * SLOW_TIMES) found.push("slow");
  }
  return found;
}
