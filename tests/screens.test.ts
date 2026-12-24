import { describe, expect, it } from "vitest";
import { originalSheet } from "@/lib/bridge";
import { getBridge, getMap, readySkillIds } from "@/lib/content";
import { sheetScreens } from "@/lib/screens";
import type { Block } from "@/lib/types";

const KINDS = { e: "explain", x: "example", t: "try", n: "next" } as const;
/** Lembar karangan dari huruf: e penjelasan, x contoh, t latihan, n bab baru. */
const blocks = (marks: string) => [...marks].map((m, i): Block => ({ kind: KINDS[m as keyof typeof KINDS], text_en: String(i), text_id: String(i) }));
const split = (marks: string) => sheetScreens(blocks(marks)).map((s) => s.map((b) => b.text_id).join(""));

describe("layar lembar latihan di HP siswa", () => {
  it("penjelasan dan contohnya di satu layar, latihan satu per satu", () => {
    expect(split("exexxtttn")).toEqual(["01", "234", "5", "6", "7", "8"]);
  });
  it("penjelasan baru selalu membuka layar baru", () => expect(split("exxeex")).toEqual(["012", "3", "45"]));
  it("contoh tanpa penjelasan tetap tampil, juga setelah latihan", () => expect(split("xxtxxn")).toEqual(["01", "2", "34", "5"]));
  it("lembar kosong", () => expect(sheetScreens([])).toEqual([]));

  const sheets = getMap(7)!.chapters.flatMap((c) => c.skills.filter((s) => readySkillIds(7).includes(s)).map((s) => [c.id, s] as const));
  it.each(sheets)("%s %s: 6 atau 7 layar, dan semua bagiannya ikut", (chapter, skill) => {
    const { blocks } = originalSheet(getBridge(skill, chapter)!);
    const screens = sheetScreens(blocks);
    expect(screens.length).toBeGreaterThanOrEqual(6);
    expect(screens.length).toBeLessThanOrEqual(7);
    expect(screens.flat()).toEqual(blocks);
  });
});
