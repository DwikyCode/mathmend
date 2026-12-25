import { describe, expect, it } from "vitest";
import { parseNames } from "@/lib/names";
import { keepAnswers, recordAnswers, scoreAnswers } from "@/lib/scoring";
import reviewEn from "@/messages/review.en.json";
import reviewId from "@/messages/review.id.json";
import siteEn from "@/messages/site.en.json";
import siteId from "@/messages/site.id.json";
import studentEn from "@/messages/student.en.json";
import studentId from "@/messages/student.id.json";

describe("daftar nama", () => {
  it("satu nama per baris, baris kosong dan judul dilewati", () => {
    expect(parseNames("Nama\r\nAyu\r\n\r\n  Bima  \r\nCitra Dewi\r\n")).toEqual(["Ayu", "Bima", "Citra Dewi"]);
  });
  it("kolom Excel dengan nomor urut", () => {
    expect(parseNames("No\tNama\tL/P\n1\tAyu\tP\n2\tBima\tL")).toEqual(["Ayu", "Bima"]);
    expect(parseNames("1. Ayu\n2) Bima")).toEqual(["Ayu", "Bima"]);
  });
  it("nama kembar diberi nomor", () => {
    expect(parseNames("Ayu\nayu\nAyu")).toEqual(["Ayu", "ayu (2)", "Ayu (3)"]);
    expect(parseNames("Bima", ["bima"])).toEqual(["Bima (2)"]);
  });
  it("satu baris dipisah koma, dan nama belakang dengan koma tetap utuh", () => {
    expect(parseNames("Ayu, Bima, Citra")).toEqual(["Ayu", "Bima", "Citra"]);
    expect(parseNames("Putra, Bima")).toEqual(["Putra, Bima"]);
  });
  it("kosong", () => expect(parseNames(" \n\t\n")).toEqual([]));
});

describe("nilai", () => {
  const q = [
    { id: "1", skill: "x", answer: "a" }, { id: "2", skill: "x", answer: "b" },
    { id: "3", skill: "y", answer: "c" }, { id: "4", skill: "y", answer: "d" },
  ];
  it("menghitung benar per dasar; kosong dihitung salah dan dicatat", () => {
    expect(scoreAnswers(q, { "1": "a", "2": "c", "3": "c" })).toEqual({ correctBySkill: { x: 1, y: 1 }, total: 2, blank: 1 });
    expect(scoreAnswers(q, {})).toEqual({ correctBySkill: { x: 0, y: 0 }, total: 0, blank: 4 });
  });
});

describe("jawaban yang dikirim siswa", () => {
  const options = ["a", "b"].map((id) => ({ id, value: 0, text_en: id, text_id: id }));
  const questions = [{ id: "1", options }, { id: "2", options }];
  it("hanya menyimpan pilihan yang ada di soal", () => {
    expect(keepAnswers(questions, { "1": "a", "2": "z", "3": "a" })).toEqual({ "1": "a" });
    for (const bad of [undefined, null, "a", 1, { "1": { id: "a" } }]) expect(keepAnswers(questions, bad)).toEqual({});
  });
  it("soal kosong ikut tercatat", () => {
    expect(recordAnswers(questions, { "1": "a" })).toEqual({ "1": "a", "2": "" });
  });
});

describe("dua bahasa", () => {
  const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
  it.each([["site", siteEn, siteId], ["student", studentEn, studentId], ["review", reviewEn, reviewId]] as const)("%s lengkap di kedua bahasa", (_, en, id) => {
    expect(Object.keys(id).sort()).toEqual(Object.keys(en).sort());
    for (const [key, text] of Object.entries(en)) {
      const other = (id as Record<string, string>)[key];
      expect(other.trim(), key).not.toBe("");
      expect(holes(other), key).toEqual(holes(text));
    }
  });
  it("tidak memakai label lama yang tidak terbukti", () => {
    const all = JSON.stringify([siteEn, siteId, studentEn, studentId]).toLowerCase();
    for (const label of ["celah tersembunyi", "lemah umum", "perlu dicek", "hidden gap", "general weakness"]) expect(all).not.toContain(label);
  });
  it("istilah lama tidak muncul di layar", () => {
    const old = {
      id: /\b(lembar|audit|butir|draf|dasar|jembatan|titik mulai|diagnosis|tingkat bantuan|mulai dari sini|bantu dulu|pantau|siap lanjut(?! ke bab baru)|cek ulang|perlu guru|izinkan|perbarui)\b/i,
      en: /\b(practice sheets?|worksheet|audit|draft|bridge|diagnosis|support level|basic topic|start here|help first|monitor|re-?check)\b/i,
    };
    for (const texts of [siteId, studentId, reviewId]) for (const [key, text] of Object.entries(texts)) expect(text, key).not.toMatch(old.id);
    for (const texts of [siteEn, studentEn, reviewEn]) for (const [key, text] of Object.entries(texts)) expect(text, key).not.toMatch(old.en);
  });
  it("siswa disapa kamu, guru disapa Anda", () => {
    for (const [key, text] of Object.entries(studentId)) expect(text, key).not.toMatch(/\bAnda\b/);
    for (const [key, text] of Object.entries(siteId)) expect(text, key).not.toMatch(/\b(kamu|\w+mu)\b/);
  });
});
