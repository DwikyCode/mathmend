import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SheetBody } from "@/components/SheetBody";
import { cleanSheet, originalSheet } from "@/lib/bridge";
import { getBridge } from "@/lib/content";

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
