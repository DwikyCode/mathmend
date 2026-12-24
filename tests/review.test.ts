import { describe, expect, it } from "vitest";
import { fingerprint, flaggedByPerson, markItem, markMap, stillReviewed } from "@/lib/review";
import type { ChapterFile, Item } from "@/lib/types";

const file = `{
  "items": [
    { "id": "q1", "text_en": "What is 1 + 1?", "text_id": "Berapa hasil 1 + 1?",
      "status": "auto_passed", "source": "draft" },
    { "id": "q10", "text_en": "Two", "text_id": "Dua",
      "status": "auto_passed", "source": "draft" }
  ]
}`;
const item = (text: string, id: string) => (JSON.parse(text) as ChapterFile).items.find((i) => i.id === id) as Item;

describe("tanda audit di file isi", () => {
  it("hanya mengubah butir yang dimaksud", () => {
    const next = markItem(file, "q1", "human_reviewed", { hash: fingerprint(item(file, "q1")) });
    expect(item(next, "q1").status).toBe("human_reviewed");
    expect(stillReviewed(item(next, "q1"))).toBe(true);
    expect(item(next, "q10")).toEqual(item(file, "q10"));
    expect(markItem(next, "q1", "auto_passed")).toBe(file);
  });
  it("menyimpan catatan apa adanya, termasuk tanda kutip dan dolar", () => {
    const note = 'Ganti "dua" menjadi $& \\ 2';
    const next = markItem(file, "q10", "needs_fix", { note });
    expect(item(next, "q10")).toMatchObject({ status: "needs_fix", review_note: note });
    expect(flaggedByPerson(item(next, "q10"))).toBe(true);
    // Catatan lama diganti, bukan ditumpuk.
    const again = markItem(next, "q10", "needs_fix", { note: "Lain" });
    expect(item(again, "q10").review_note).toBe("Lain");
    expect(markItem(again, "q10", "auto_passed")).toBe(file);
  });
  it("tanda diperiksa gugur jika isinya diubah", () => {
    const next = markItem(file, "q1", "human_reviewed", { hash: fingerprint(item(file, "q1")) });
    expect(stillReviewed(item(next.replace("What is 1 + 1?", "What is 1 + 2?"), "q1"))).toBe(false);
    expect(stillReviewed(item(markItem(file, "q1", "human_reviewed"), "q1"))).toBe(false);
  });
  it("menolak butir atau bab yang tidak ada", () => {
    expect(() => markItem(file, "q2", "auto_passed")).toThrow();
    expect(() => markMap(file, "g7-ch4", "approved")).toThrow();
  });
  it("menyetujui daftar dasar satu bab saja", () => {
    const map = '{ "id": "a", "map_status": "draft" }, { "id": "b", "map_status": "draft" }';
    expect(markMap(map, "b", "approved")).toBe('{ "id": "a", "map_status": "draft" }, { "id": "b", "map_status": "approved" }');
  });
});
