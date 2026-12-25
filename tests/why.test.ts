import { describe, expect, it } from "vitest";
import references from "@/content/references.json";
import why from "@/content/why.json";
import { originalSheet } from "@/lib/bridge";
import { getBridge, getReason, readySkillIds } from "@/lib/content";

describe("alasan cara mengajar di setiap lembar", () => {
  // Paling banyak 2 kalimat, kecuali yang teksnya ditentukan sendiri oleh pemilik proyek.
  const longer: Record<string, number> = { "integer-operations": 3 };
  it.each(readySkillIds(7))("%s: penjelasan singkat dalam dua bahasa, dengan sumbernya", (skill) => {
    const reason = getReason(skill)!;
    for (const text of [reason.text_en, reason.text_id]) {
      const sentences = text.split(/[.:](?=\s|$)/).filter((s) => s.trim());
      expect(sentences.length, text).toBeGreaterThanOrEqual(1);
      expect(text.match(/\.(?=\s|$)/g)!.length, text).toBeLessThanOrEqual(longer[skill] ?? 2);
    }
    expect(reason.references.length).toBeGreaterThan(0);
    for (const r of reason.references) expect(r.url).toMatch(/^https:\/\//);
  });
  it("tidak menyebut lembarnya terbukti atau tervalidasi", () => {
    expect(JSON.stringify(why.reasons)).not.toMatch(/terbukti|tervalidasi|proven|validated|menjamin|guarantee/i);
  });
  it("setiap sumber mencatat bagian mana yang terbaca", () => {
    for (const r of Object.values(references)) expect(["full", "part", "abstract"]).toContain(r.read);
  });
  it("tidak ikut dikirim ke siswa", () => {
    for (const skill of readySkillIds(7)) {
      const sheet = JSON.stringify(originalSheet(getBridge(skill, null)!));
      for (const secret of ["references", "doi.org", getReason(skill)!.text_id]) expect(sheet).not.toContain(secret);
    }
  });
  it("dasar tanpa alasan tidak menampilkan apa pun", () => expect(getReason("tidak-ada")).toBeUndefined());
});
