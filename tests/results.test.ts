import { describe, expect, it } from "vitest";
import { fill } from "@/lib/i18n";
import { classResult, groupOf, lastPractice, readersOf } from "@/lib/results";
import siteEn from "@/messages/site.en.json";
import siteId from "@/messages/site.id.json";

const quiz = { skill_ids: ["a", "b", "c"], question_ids: Array.from({ length: 9 }, (_, i) => `q${i}`), start_skill: null as string | null };
const at = (minutes: number) => new Date(Date.UTC(2026, 0, 5, 1, minutes)).toISOString();

type Extra = { blank?: number; left?: number; minutes?: number; open?: boolean };
/** Kelas karangan: nama, lalu jumlah benar di dasar a, b, c. */
function room(list: [string, [number, number, number]?, Extra?][]) {
  const students = list.map(([name]) => ({ id: name, name }));
  const attempts = list.flatMap(([name, s, x = {}]) =>
    s
      ? [{
          student_id: name,
          correct_by_skill: x.open ? null : { a: s[0], b: s[1], c: s[2] },
          total_correct: x.open ? null : s[0] + s[1] + s[2],
          blank_count: x.open ? null : (x.blank ?? 0),
          left_page_count: x.left ?? 0,
          started_at: at(0),
          submitted_at: x.open ? null : at(x.minutes ?? 5),
        }]
      : [],
  );
  return { students, attempts };
}
const result = (list: Parameters<typeof room>[0], start_skill: string | null = null) => {
  const { students, attempts } = room(list);
  return classResult({ ...quiz, start_skill }, students, attempts);
};
const row = (r: ReturnType<typeof result>, name: string) => r.rows.find((x) => x.name === name)!;

describe("hasil kelas", () => {
  it("menghitung status, tingkat bantuan, dan titik mulai", () => {
    const r = result([["Ayu", [3, 0, 1]], ["Bima", [3, 1, 3]], ["Citra", [3, 2, 3]], ["Dewi", [0, 0, 0], { open: true }], ["Eko"]]);
    expect(r.counts).toEqual({ finished: 3, working: 1, none: 1 });
    expect(r.groups).toEqual({ help: 1, practice: 1, ready: 1, unfinished: 2 });
    expect(r.topics).toEqual([{ skill: "a", correct: 9, of: 9 }, { skill: "b", correct: 3, of: 9 }, { skill: "c", correct: 7, of: 9 }]);
    expect(r.start).toEqual({ skill: "b", near: [] });
    expect(row(r, "Ayu").result).toMatchObject({ level: "help", correct: 4, start: { skill: "b", correct: 0, of: 3 } });
    expect(row(r, "Bima").result?.start).toEqual({ skill: "b", correct: 1, of: 3 });
    expect(row(r, "Citra").result?.start).toBeNull();
    expect(row(r, "Dewi")).toMatchObject({ status: "working", result: null });
    expect(row(r, "Eko")).toMatchObject({ status: "none", result: null });
  });

  it("kesimpulan kelas menunggu setengah siswa selesai; hasil per siswa tidak", () => {
    const few = result([["Ayu", [1, 1, 1]], ["Bima"], ["Citra"], ["Dewi", [0, 0, 0], { open: true }]]);
    expect(few.enough).toBe(false);
    expect(row(few, "Ayu").result).toMatchObject({ level: "help", correct: 3 });
    expect(result([["Ayu", [1, 1, 1]], ["Bima", [1, 1, 1]], ["Citra"], ["Dewi"]]).enough).toBe(true);
  });

  it("yang paling perlu dibantu di atas, yang belum selesai di bawah", () => {
    const r = result([["Eko"], ["Dewi", [0, 0, 0], { open: true }], ["Citra", [3, 3, 3]], ["Bima", [2, 2, 1]], ["Ayu", [1, 1, 1]], ["Fajar", [0, 1, 0]]]);
    expect(r.rows.map((x) => x.name)).toEqual(["Fajar", "Ayu", "Bima", "Citra", "Dewi", "Eko"]);
  });

  it("nilai seri mengikuti titik mulai kelas", () => {
    const r = result([["Ayu", [1, 1, 1]], ["Bima", [3, 3, 0]], ["Citra", [3, 3, 1]]]);
    expect(r.start.skill).toBe("c");
    expect(row(r, "Ayu").result?.start?.skill).toBe("c");
  });

  it("dua dasar berdekatan: website memilih satu, lalu nilai seri mengikuti pilihan guru", () => {
    const list: Parameters<typeof room>[0] = [["Ayu", [1, 1, 3]], ["Bima", [1, 1, 3]], ["Citra", [1, 2, 3]], ["Dewi", [2, 1, 3]]];
    const open = result(list);
    expect(open.start).toEqual({ skill: "a", near: ["b"] });
    expect(row(open, "Ayu").result?.start?.skill).toBe("a");
    const picked = result(list, "b");
    expect(picked.start).toEqual({ skill: "b", near: ["a"] });
    expect(row(picked, "Ayu").result?.start?.skill).toBe("b");
    // Nilai siswa sendiri tetap lebih penting daripada pilihan untuk kelas.
    expect(row(picked, "Citra").result?.start?.skill).toBe("a");
  });

  it("pilihan guru diabaikan jika kedua dasar tidak lagi berdekatan", () => {
    const r = result([["Ayu", [3, 0, 3]], ["Bima", [3, 0, 3]]], "a");
    expect(r.start).toEqual({ skill: "b", near: [] });
  });

  it("menandai belum pasti tanpa mengubah tingkat bantuan", () => {
    const calm = ["Bima", "Citra", "Dewi", "Eko"].map((n): [string, [number, number, number]] => [n, [2, 2, 2]]);
    const r = result([["Ayu", [2, 2, 1], { blank: 2, left: 1, minutes: 30 }], ...calm]);
    expect(row(r, "Ayu").result).toMatchObject({ level: "monitor", blank: 2, doubts: ["blank", "left", "slow"] });
    expect(row(r, "Bima").result?.doubts).toEqual([]);
  });

  it("menentukan lembar jembatan setiap siswa", () => {
    const { students, attempts } = room([["Ayu", [3, 0, 1]], ["Bima", [1, 2, 3]], ["Citra", [3, 3, 3]], ["Dewi"], ["Eko", [2, 0, 2]], ["Fajar", [2, 0, 1]]]);
    const sheet = (student_id: string, skill_id: string, correct: number | null) =>
      ({ student_id, skill_id, correct, question_count: correct === null ? null : 2, submitted_at: correct === null ? null : at(20) });
    const r = classResult(quiz, students, attempts, [sheet("Bima", "b", null), sheet("Eko", "b", 1), sheet("Fajar", "b", 0)]);
    expect(r.start.skill).toBe("b");
    expect(row(r, "Ayu")).toMatchObject({ sheet: "b", sheets: [] });
    // Lembar yang sudah dibuka tidak berganti di tengah jalan.
    expect(row(r, "Bima")).toMatchObject({ sheet: "b", sheets: [{ skill: "b", check: null }], step: { sheet: "a" } });
    expect(row(r, "Citra").sheet).toBeNull();
    expect(row(r, "Dewi").sheet).toBe("b");
    // Dasar a dan c sama-sama 2 dari 3 untuk Eko; hasil kelas di c lebih rendah.
    expect(row(r, "Eko")).toMatchObject({ sheet: "c", step: { outcome: "other" }, sheets: [{ skill: "b", check: { correct: 1, of: 2 } }] });
    expect(row(r, "Fajar")).toMatchObject({ sheet: null, step: { outcome: "teacher" } });
    expect(r.outcomes).toEqual({ ready: 0, other: 1, teacher: 1 });
    // Tingkat bantuan dari kuis tidak berubah oleh hasil cek ulang.
    expect(row(r, "Fajar").result?.level).toBe("help");
  });

  it("setiap siswa hanya punya satu kelompok; hasil latihan terakhir menggantikan hasil kuis", () => {
    expect([groupOf("help", null), groupOf("monitor", null), groupOf("ready", null), groupOf(null, null)]).toEqual(["help", "practice", "ready", "unfinished"]);
    for (const level of ["help", "monitor", null] as const) {
      expect([groupOf(level, "ready"), groupOf(level, "other"), groupOf(level, "teacher")]).toEqual(["ready", "practice", "help"]);
    }
  });

  it("siswa pindah kelompok setelah latihan: 2 benar siap, 1 benar materi berikutnya, 0 benar perlu dibantu", () => {
    const { students, attempts } = room([["Ayu", [2, 0, 1]], ["Bima", [2, 0, 1]], ["Citra", [3, 0, 3]], ["Dewi", [3, 0, 3]], ["Eko", [3, 3, 3]], ["Fajar"]]);
    const check = (student_id: string, correct: number) => ({ student_id, skill_id: "b", correct, question_count: 2, submitted_at: at(20) });
    const before = classResult(quiz, students, attempts);
    expect(before.groups).toEqual({ help: 2, practice: 2, ready: 1, unfinished: 1 });
    const after = classResult(quiz, students, attempts, [check("Ayu", 2), check("Bima", 1), check("Citra", 0)]);
    expect(Object.fromEntries(after.rows.map((r) => [r.name, r.group]))).toEqual({ Ayu: "ready", Bima: "practice", Citra: "help", Dewi: "practice", Eko: "ready", Fajar: "unfinished" });
    expect(row(after, "Bima").sheet).toBe("c");
    expect(after.groups).toEqual({ help: 1, practice: 2, ready: 2, unfinished: 1 });
    // Urutan di layar mengikuti kelompok yang baru.
    expect(after.rows.map((r) => r.group)).toEqual(["help", "practice", "practice", "ready", "ready", "unfinished"]);
  });

  it("siswa yang belum selesai kuis belum terdaftar di lembar mana pun, kecuali kuisnya sudah ditutup", () => {
    const { rows } = result([["Ayu", [3, 0, 1]], ["Bima"], ["Citra", [0, 0, 0], { open: true }]]);
    expect(readersOf(rows, "b", true).map((r) => r.name)).toEqual(["Ayu"]);
    expect(readersOf(rows, "b", false).map((r) => r.name).sort()).toEqual(["Ayu", "Bima", "Citra"]);
    expect(readersOf(rows, "a", false)).toEqual([]);
  });

  it("kelas tanpa hasil, dan jawaban siswa yang sudah dihapus dari kelas", () => {
    expect(result([["Ayu"]])).toMatchObject({ start: { skill: null, near: [] }, counts: { finished: 0, working: 0, none: 1 } });
    const { attempts } = room([["Ayu", [0, 0, 0]]]);
    expect(classResult(quiz, [], attempts)).toMatchObject({ rows: [], start: { skill: null, near: [] }, counts: { finished: 0 } });
  });
});

describe("tulisan setelah latihan dengan 1 dari 2 benar", () => {
  // Bima: a 3, b 1, c 2 dari 3, jadi latihannya b, lalu c, lalu a.
  const sheet = (skill_id: string, correct: number | null) => ({ student_id: "Bima", skill_id, correct, question_count: correct === null ? null : 2, submitted_at: correct === null ? null : at(20) });
  const bima = (...opened: ReturnType<typeof sheet>[]) => {
    const { students, attempts } = room([["Bima", [3, 1, 2]]]);
    return classResult(quiz, students, attempts, opened).rows[0];
  };
  const text = (dict: typeof siteId, key: "line.next" | "do.next" | "after.title", r: ReturnType<typeof bima>) => {
    const done = lastPractice(r.sheets)!;
    return fill(dict[key], { name: r.name, done: done.skill, n: key === "after.title" ? done.of : done.correct, total: done.of, topic: r.sheet! });
  };

  it("satu kali latihan", () => {
    const r = bima(sheet("b", 1));
    expect(r).toMatchObject({ group: "practice", step: { outcome: "other" }, sheet: "c" });
    expect(lastPractice(r.sheets)).toEqual({ skill: "b", correct: 1, of: 2 });
    expect(text(siteId, "line.next", r)).toBe("Latihan selesai, 1 dari 2 benar. Berikutnya: c");
    expect(text(siteEn, "line.next", r)).toBe("Practice done, 1 of 2 correct. Next: c");
    expect(text(siteId, "do.next", r)).toBe("Bima sudah latihan b: 1 dari 2 soal terakhir benar. Minta Bima membuka link yang sama untuk latihan c.");
    expect(text(siteEn, "do.next", r)).toBe("Bima practiced b: 1 of the last 2 questions correct. Ask Bima to open the same link to practice c.");
    expect(text(siteId, "after.title", r)).toBe("Hasil 2 soal terakhir di latihan");
    expect(text(siteEn, "after.title", r)).toBe("Last 2 questions of the practice");
  });

  it("dua kali latihan: yang disebut latihan kedua", () => {
    const r = bima(sheet("b", 1), sheet("c", 1));
    expect(r).toMatchObject({ group: "practice", sheet: "a" });
    expect(lastPractice(r.sheets)).toEqual({ skill: "c", correct: 1, of: 2 });
    expect(text(siteId, "do.next", r)).toBe("Bima sudah latihan c: 1 dari 2 soal terakhir benar. Minta Bima membuka link yang sama untuk latihan a.");
  });

  it("latihan yang masih dikerjakan tidak dihitung", () => {
    expect(lastPractice(bima(sheet("b", null)).sheets)).toBeNull();
    expect(lastPractice(bima(sheet("b", 1), sheet("c", null)).sheets)).toEqual({ skill: "b", correct: 1, of: 2 });
  });
});
