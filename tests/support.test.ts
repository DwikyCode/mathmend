import { describe, expect, it } from "vitest";
import { scoreAnswers } from "@/lib/scoring";
import { classOrder, classStart, doubts, enoughFinished, nextStep, recheckOutcome, studentOrder, supportLevel, type SkillTally } from "@/lib/support";

/** [a, b, c] benar dari `of` soal per dasar. */
const tally = (correct: number[], of = 3): SkillTally[] => correct.map((n, i) => ({ skill: "abc"[i], correct: n, of }));

describe("tingkat bantuan", () => {
  it.each([
    [0, "help"], [4, "help"], [5, "monitor"], [7, "monitor"], [8, "ready"], [9, "ready"],
  ] as const)("%i dari 9 benar", (correct, level) => {
    expect(supportLevel({ correct, of: 9 })).toBe(level);
  });
  it.each([
    // Jumlah soal lain memakai persentase: 50% masuk pantau, 85% masuk siap lanjut.
    [9, 20, "help"], [10, 20, "monitor"], [16, 20, "monitor"], [17, 20, "ready"],
    [1, 3, "help"], [2, 3, "monitor"], [3, 3, "ready"],
    [2, 6, "help"], [3, 6, "monitor"], [5, 6, "monitor"], [6, 6, "ready"],
    [5, 12, "help"], [6, 12, "monitor"], [10, 12, "monitor"], [11, 12, "ready"],
  ] as const)("%i dari %i benar", (correct, of, level) => {
    expect(supportLevel({ correct, of })).toBe(level);
  });
  it("soal kosong dihitung salah", () => {
    const quiz = Array.from({ length: 9 }, (_, i) => ({ id: `q${i}`, skill: "abc"[i % 3], answer: "a" }));
    const filled = (n: number) => Object.fromEntries(quiz.slice(0, n).map((q) => [q.id, "a"]));
    const four = scoreAnswers(quiz, filled(4));
    expect([four.total, four.blank, supportLevel({ correct: four.total, of: 9 })]).toEqual([4, 5, "help"]);
    const none = scoreAnswers(quiz, {});
    expect([none.total, none.blank, supportLevel({ correct: none.total, of: 9 })]).toEqual([0, 9, "help"]);
  });
  it("menolak kuis tanpa soal", () => expect(() => supportLevel({ correct: 0, of: 0 })).toThrow());
});

describe("kesimpulan kelas", () => {
  it("tampil mulai dari setengah siswa selesai", () => {
    expect([11, 12, 24].map((n) => enoughFinished(n, 24))).toEqual([false, true, true]);
    // Setengah dari 25 adalah 12,5, jadi perlu 13.
    expect([12, 13].map((n) => enoughFinished(n, 25))).toEqual([false, true]);
    expect(enoughFinished(1, 2)).toBe(true);
  });
  it("tidak pernah tampil tanpa hasil", () => expect([enoughFinished(0, 24), enoughFinished(0, 0)]).toEqual([false, false]));
});

describe("titik mulai kelas", () => {
  it("dasar dengan persentase terendah", () => {
    expect(classStart(tally([20, 9, 25], 30))).toEqual({ skill: "b", near: [] });
  });
  it("kalau sama persis, website memilih yang urutannya lebih dulu di bab", () => {
    expect(classStart(tally([15, 15, 28], 30))).toEqual({ skill: "a", near: ["b"] });
    expect(classStart(tally([28, 15, 15], 30))).toEqual({ skill: "b", near: ["c"] });
  });
  it("selisih kurang dari 10 poin: tetap satu pilihan, dan yang berdekatan boleh dipilih guru", () => {
    expect(classStart(tally([18, 25, 16], 30))).toEqual({ skill: "c", near: ["a"] });
  });
  it("selisih tepat 10 poin tidak dianggap berdekatan", () => {
    expect(classStart(tally([15, 18, 30], 30))).toEqual({ skill: "a", near: [] });
    expect(classStart(tally([18, 21, 30], 30))).toEqual({ skill: "a", near: [] });
  });
  it("semua dasar yang berdekatan bisa dipilih bergiliran", () => {
    const all = tally([12, 13, 12], 30);
    expect(classStart(all)).toEqual({ skill: "a", near: ["c", "b"] });
    expect(classStart(all, "c")).toEqual({ skill: "c", near: ["b", "a"] });
    expect(classStart(all, "b")).toEqual({ skill: "b", near: ["a", "c"] });
  });
  it("pilihan guru diabaikan kalau dasarnya tidak berdekatan atau tidak ada di kuis", () => {
    expect(classStart(tally([18, 25, 16], 30), "b")).toEqual({ skill: "c", near: ["a"] });
    expect(classStart(tally([18, 25, 16], 30), "tidak-ada")).toEqual({ skill: "c", near: ["a"] });
  });
  it("kosong jika belum ada hasil atau semua benar", () => {
    for (const none of [tally([0, 0, 0], 0), tally([30, 30, 30], 30), []]) expect(classStart(none, "a")).toEqual({ skill: null, near: [] });
  });
  it("kuis dengan satu dasar", () => expect(classStart(tally([12], 30))).toEqual({ skill: "a", near: [] }));
  it("titik mulai menjadi yang pertama saat memutus nilai seri siswa", () => {
    const all = tally([18, 25, 16], 30);
    expect(classOrder(all, null)).toEqual(["c", "a", "b"]);
    expect(classOrder(all, "a")).toEqual(["a", "c", "b"]);
    expect(classOrder(all, "tidak-ada")).toEqual(["c", "a", "b"]);
  });
});

describe("titik mulai siswa", () => {
  const order = ["c", "a", "b"];
  it("dasar dengan nilai terendah", () => {
    expect(studentOrder(tally([2, 0, 3]), order)[0]).toBe("b");
  });
  it("nilai seri mengikuti titik mulai kelas", () => {
    expect(studentOrder(tally([1, 1, 1]), order)).toEqual(["c", "a", "b"]);
    expect(studentOrder(tally([1, 1, 3]), order)).toEqual(["a", "b", "c"]);
    expect(studentOrder(tally([1, 1, 3]), ["b", "c", "a"])[0]).toBe("b");
  });
  it("semua kosong tetap mengikuti titik mulai kelas", () => {
    expect(studentOrder(tally([0, 0, 0]), order)[0]).toBe("c");
  });
});

describe("cek setelah jembatan", () => {
  const order = ["b", "a", "c"];
  const check = (skill: string, correct: number): SkillTally => ({ skill, correct, of: 2 });
  it("2 benar siap lanjut, 1 benar coba dasar lain, 0 benar perlu guru", () => {
    expect([2, 1, 0].map((correct) => recheckOutcome({ correct, of: 2 }))).toEqual(["ready", "other", "teacher"]);
  });
  it("lembar pertama adalah titik mulai; siswa siap lanjut tidak mendapat lembar", () => {
    expect(nextStep("help", order, [])).toEqual({ outcome: null, sheet: "b" });
    expect(nextStep("monitor", order, [])).toEqual({ outcome: null, sheet: "b" });
    expect(nextStep("ready", order, [])).toEqual({ outcome: null, sheet: null });
  });
  it("siswa yang tidak ikut kuis mendapat titik mulai kelas", () => {
    expect(nextStep(null, order, [])).toEqual({ outcome: null, sheet: "b" });
  });
  it("1 benar pindah ke dasar terendah berikutnya", () => {
    expect(nextStep("help", order, [check("b", 1)])).toEqual({ outcome: "other", sheet: "a" });
    expect(nextStep("help", order, [check("b", 1), check("a", 1)])).toEqual({ outcome: "other", sheet: "c" });
  });
  it("yang dipakai adalah cek terakhir", () => {
    expect(nextStep("help", order, [check("b", 1), check("a", 2)])).toEqual({ outcome: "ready", sheet: null });
    expect(nextStep("help", order, [check("b", 1), check("a", 0)])).toEqual({ outcome: "teacher", sheet: null });
  });
  it("semua dasar sudah dicoba berarti perlu guru", () => {
    expect(nextStep("help", order, [check("b", 1), check("a", 1), check("c", 1)])).toEqual({ outcome: "teacher", sheet: null });
  });
});

describe("tanda belum pasti", () => {
  const usual = [200, 240, 260, 300, 320];
  const calm = { blank: 0, left: 0, seconds: 280 };
  it("mulai dari 2 soal kosong", () => {
    expect(doubts({ ...calm, blank: 1 }, usual)).toEqual([]);
    expect(doubts({ ...calm, blank: 2 }, usual)).toEqual(["blank"]);
  });
  it("keluar dari halaman kuis", () => expect(doubts({ ...calm, left: 1 }, usual)).toEqual(["left"]));
  it("jauh lebih lama dari teman sekelas", () => {
    expect(doubts({ ...calm, seconds: 781 }, usual)).toEqual(["slow"]);
    expect(doubts({ ...calm, seconds: 780 }, usual)).toEqual([]);
  });
  it("lama tidak ditandai jika kelasnya memang lama, terlalu sedikit data, atau belum 10 menit", () => {
    expect(doubts({ ...calm, seconds: 1200 }, [900, 950, 1000, 1100, 1200])).toEqual([]);
    expect(doubts({ ...calm, seconds: 1200 }, [200, 240])).toEqual([]);
    expect(doubts({ ...calm, seconds: 590 }, [60, 60, 60, 60, 60])).toEqual([]);
    expect(doubts({ ...calm, seconds: null }, usual)).toEqual([]);
  });
});
