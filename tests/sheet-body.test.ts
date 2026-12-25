import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SheetBody } from "@/components/SheetBody";
import { cleanSheet, originalSheet } from "@/lib/bridge";
import { getBridge, readySkillIds } from "@/lib/content";
import { boxAnswer } from "@/lib/steps";

const sheet = originalSheet(getBridge("whole-add-subtract", null)!);
const show = (sum: string, answer: boolean) => renderToStaticMarkup(createElement(SheetBody, { block: sheet.blocks.find((b) => b.kind === "try" && b.text_en.includes(sum))!, answer })).replaceAll("\u00a0", " ");

describe("susunan ke bawah di jawaban latihan", () => {
  it.each([["285 + 347", "The result is 632."], ["700 − 256", "The result is 444."]])("%s baru terlihat setelah jawabannya dibuka", (sum, result) => {
    expect(show(sum, false)).toContain(sum);
    expect(show(sum, false)).not.toMatch(/colsum|sheet-answer|632|444/);
    expect(show(sum, true)).toContain('role="img"');
    expect(show(sum, true)).toContain(result);
  });
  it("dibuang kalau guru mengganti soalnya, tetap ada kalau hanya jawabannya yang diubah", () => {
    const edited = (from: string, to: string) => {
      const blocks = sheet.blocks.map((b, i) => ({ ...b, from: i, text_en: b.text_en.replace(from, to), text_id: b.text_id.replace(from, to), heading_en: b.heading_en?.replace(from, to), heading_id: b.heading_id?.replace(from, to) }));
      return cleanSheet({ ...sheet, blocks }, sheet)!.blocks;
    };
    const figures = (blocks: typeof sheet.blocks) => [blocks.filter((b) => b.figure).length, blocks.filter((b) => b.answer_figure).length];
    expect(figures(edited("tidak ada", ""))).toEqual([4, 2]);
    expect(figures(edited("285 + 347", "285 + 348"))).toEqual([4, 1]);
    expect(figures(edited("403 − 167", "403 − 168"))).toEqual([3, 2]);
  });
});

describe("kotak isian di soal latihan", () => {
  const tries = originalSheet(getBridge("distributive-property", null)!).blocks.filter((b) => b.kind === "try");
  const html = (n: number, answer: boolean) => renderToStaticMarkup(createElement(SheetBody, { block: tries[n], answer })).replaceAll("\u00a0", " ");
  it("kosong sebelum jawaban dibuka, lalu terisi jawabannya", () => {
    for (const [n, value] of [[0, "6"], [2, "4"]] as const) {
      expect(html(n, false)).toMatch(/class="box" role="img" aria-label="empty box"/);
      expect(html(n, false)).not.toContain("box full");
      expect(html(n, true)).toContain(`<b class="box full">${value}</b>`);
      expect(html(n, true)).not.toContain("empty box");
    }
  });
  it("soal tanpa kotak tidak berubah", () => expect(html(1, true)).not.toContain("box"));
  it("isinya sama dengan hitungan soalnya, di kedua bahasa", () => {
    for (const skill of readySkillIds(7)) for (const b of getBridge(skill, null)!.blocks ?? []) {
      if (b.kind !== "try" || !b.text_en.includes("□")) continue;
      for (const answer of [b.answer_en!, b.answer_id!]) expect(boxAnswer(answer)).toBe(String(b.calc![0].value).replace("-", "−"));
    }
  });
  it("jawaban yang tidak diawali bilangan membiarkan kotaknya kosong", () => {
    expect([boxAnswer("−4, karena"), boxAnswer("2,5 meter"), boxAnswer("Enam"), boxAnswer("")]).toEqual(["−4", "2,5", undefined, undefined]);
  });
});
