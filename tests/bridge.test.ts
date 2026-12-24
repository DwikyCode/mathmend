import { describe, expect, it } from "vitest";
import { cleanSheet, MAX_BLOCKS, originalSheet } from "@/lib/bridge";
import { forStudent, getBridge, getChecks, readySkillIds } from "@/lib/content";
import type { Sheet } from "@/lib/types";

const figure = { type: "number_line", min: 0, max: 80, parts: 8, label: "A", tick: 5 } as const;
const current: Sheet = {
  text_en: "Goal", text_id: "Tujuan",
  blocks: [
    { kind: "example", heading_en: "Example", heading_id: "Contoh", text_en: "One", text_id: "Satu", figure },
    { kind: "try", text_en: "2 + 2?", text_id: "2 + 2?", answer_en: "4", answer_id: "4" },
  ],
};
const draft = (blocks: unknown[], goal = {}) => ({ text_en: "Goal", text_id: "Tujuan", ...goal, blocks });

describe("lembar jembatan bawaan", () => {
  it("ada untuk setiap dasar yang siap, tanpa data cek otomatis", () => {
    for (const skill of readySkillIds(7)) {
      const item = getBridge(skill, "g7-ch1");
      expect(item?.skill).toBe(skill);
      const sheet = originalSheet(item!);
      expect(sheet.blocks.length).toBeGreaterThan(3);
      expect(JSON.stringify(sheet)).not.toContain('"calc"');
    }
    expect(getBridge("tidak-ada", null)).toBeUndefined();
  });
});

describe("soal cek di akhir jembatan", () => {
  it("ada 2 untuk setiap dasar yang siap, berbeda dari soal kuis, dan tanpa kunci untuk siswa", () => {
    for (const skill of readySkillIds(7)) {
      const checks = getChecks(skill, "g7-ch1");
      expect(checks.map((q) => [q.type, q.skill, q.order])).toEqual([["check", skill, 1], ["check", skill, 2]]);
      const sent = JSON.stringify(checks.map(forStudent));
      for (const secret of ["answer", "solution_steps", "skill", "value"]) expect(sent).not.toContain(`"${secret}"`);
    }
    // Kuis untuk bab lain memakai soal dari bab asalnya.
    expect(getChecks("whole-add-subtract", "bab-lain")).toHaveLength(2);
    expect(getChecks("tidak-ada", null)).toEqual([]);
  });
});

describe("lembar yang diubah guru", () => {
  it("menyimpan teks baru; jenis dan gambar tetap dari lembar lama", () => {
    const got = cleanSheet(draft([{ from: 0, kind: "try", figure: { min: 9 }, heading_en: " New ", heading_id: "Baru", text_en: "Uno", text_id: "Esa" }]), current);
    expect(got?.blocks).toEqual([{ kind: "example", heading_en: "New", heading_id: "Baru", text_en: "Uno", text_id: "Esa", figure }]);
  });
  it("bagian baru menjadi penjelasan", () => {
    expect(cleanSheet(draft([{ from: null, text_en: "More", text_id: "Lagi" }]), current)?.blocks).toEqual([{ kind: "explain", text_en: "More", text_id: "Lagi" }]);
    expect(cleanSheet(draft([{ from: 99, text_en: "More", text_id: "Lagi" }]), current)?.blocks[0].kind).toBe("explain");
  });
  it("teks satu bahasa dipakai untuk kedua bahasa", () => {
    const got = cleanSheet(draft([{ from: 1, text_en: "", text_id: "3 + 3?", answer_id: "6" }], { text_en: " " }), current);
    expect(got).toEqual({ text_en: "Tujuan", text_id: "Tujuan", blocks: [{ kind: "try", text_en: "3 + 3?", text_id: "3 + 3?", answer_en: "6", answer_id: "6" }] });
  });
  it("bagian yang dihapus atau dikosongkan tidak ikut", () => {
    expect(cleanSheet(draft([{ from: 0, text_en: " ", text_id: "" }, { from: 1, text_en: "a", text_id: "b" }]), current)?.blocks).toHaveLength(1);
  });
  it("menolak lembar kosong, terlalu banyak bagian, dan bentuk yang salah", () => {
    const one = { from: null, text_en: "a", text_id: "b" };
    expect(cleanSheet(draft([]), current)).toBeNull();
    expect(cleanSheet(draft([one], { text_en: "", text_id: "" }), current)).toBeNull();
    expect(cleanSheet(draft(Array(MAX_BLOCKS + 1).fill(one)), current)).toBeNull();
    for (const bad of [null, "teks", [], {}, { blocks: "x" }, draft(["x", null])]) expect(cleanSheet(bad, current)).toBeNull();
  });
  it("memotong teks yang terlalu panjang", () => {
    expect(cleanSheet(draft([{ from: null, text_en: "x".repeat(9000), text_id: "y" }]), current)?.blocks[0].text_en).toHaveLength(1500);
  });
});
