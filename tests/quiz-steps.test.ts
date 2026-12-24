import { describe, expect, it } from "vitest";
import { nextStop } from "@/lib/quiz-steps";

/** 1 = terisi, 0 = kosong. */
const quiz = (marks: string) => [...marks].map((m) => m === "1");

describe("tombol di bawah soal kuis", () => {
  it("ke soal berikutnya, juga kalau soal ini dikosongkan", () => {
    expect(nextStop(quiz("000000000"), 0, false)).toBe(1);
    expect(nextStop(quiz("111111111"), 3, false)).toBe(4);
  });
  it("di soal terakhir langsung selesai kalau semua terisi", () => expect(nextStop(quiz("111111111"), 8, false)).toBe("finish"));
  it("di soal terakhir ke layar periksa kalau ada yang kosong", () => {
    expect(nextStop(quiz("111111110"), 8, false)).toBe("review");
    expect(nextStop(quiz("011111111"), 8, false)).toBe("review");
  });
  it("dari layar periksa, melompat ke soal kosong berikutnya", () => {
    expect(nextStop(quiz("110111011"), 2, true)).toBe(6);
    expect(nextStop(quiz("111111011"), 2, true)).toBe(6);
  });
  it("dari layar periksa, selesai begitu semua terisi, di soal mana pun", () => expect(nextStop(quiz("111111111"), 2, true)).toBe("finish"));
  it("dari layar periksa, kembali ke layar itu kalau sisanya tetap dikosongkan", () => {
    expect(nextStop(quiz("110111111"), 2, true)).toBe("review");
    expect(nextStop(quiz("011111111"), 8, true)).toBe("review");
  });
  it("kuis satu soal", () => {
    expect(nextStop(quiz("1"), 0, false)).toBe("finish");
    expect(nextStop(quiz("0"), 0, false)).toBe("review");
  });
});
