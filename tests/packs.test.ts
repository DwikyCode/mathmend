import { beforeAll, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Pack } from "@/lib/ai/make";
import { getBridge, getChecks, getMistake, getReason, getSkill, getVersions, readySkillIds } from "@/lib/content";
import { classInsight } from "@/lib/insight";
import { studentNote } from "@/lib/note";
import type { Item } from "@/lib/types";

vi.mock("server-only", () => ({}));
beforeAll(() => {
  process.env.SUPABASE_SECRET_KEY = "kunci-tes";
});
const load = () => import("@/lib/packs");

const question = (id: string, type: "quiz" | "check", order: number, add: number): Item => ({
  id, grade: 7, chapter: "ai", skill: "$-1", type, order, text_en: `What is ${add} + 1?`, text_id: `Berapa hasil ${add} + 1?`, answer: "a", status: "auto_passed", source: "ai",
  options: [add + 1, add, add - 1, add + 2].map((value, i) => ({ id: "abcd"[i], value, text_en: String(value), text_id: String(value), ...(i > 0 && { mistake: `${id}-m${i}`, how: String(value) }) })),
});
const ids = [["$-1-q1", "quiz", 1], ["$-1-q2", "quiz", 2], ["$-1-q3", "quiz", 3], ["$-1-c1", "check", 1], ["$-1-c2", "check", 2]] as const;
const items = ids.map(([id, type, order], n) => question(id, type, order, n + 5));
const pack: Pack = {
  skill: { id: "$-1", name_en: "Adding", name_id: "Menjumlahkan", short_en: "Adding", short_id: "Menjumlahkan" },
  items: [...items, { id: "$-1-b1", grade: 7, chapter: "ai", skill: "$-1", type: "bridge", text_en: "Goal", text_id: "Tujuan", blocks: [{ kind: "example", heading_en: "Example", heading_id: "Contoh", text_en: "x", text_id: "x" }], status: "auto_passed", source: "ai" }],
  mistakes: items.flatMap((i) => i.options!.slice(1).map((o) => ({ id: o.mistake!, skill: "$-1", name_en: "n", name_id: "n", teacher_en: "skip one", teacher_id: "melewati satu", question_en: "q", question_id: "q", student_en: "{answer} x", student_id: "{answer} belum tepat", references: [], source_en: "", source_id: "" }))),
  journals: [{ id: "EJ1", title: "A Study", authors: "Ayu", year: 2020, url: "https://eric.ed.gov/?id=EJ1", topic: "yes", practice: "yes", quiz: "no", reason_en: "r", reason_id: "r", quote: "q" }],
};
/** Database menyimpan urutan kuncinya sendiri. */
const reorder = (v: unknown): unknown => (Array.isArray(v) ? v.map(reorder) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, reorder(x)])) : v);
const fake = (packs: unknown) => {
  const chain = { select: () => chain, eq: () => chain, maybeSingle: async () => ({ data: { content: { packs } }, error: null }) };
  return { from: () => chain } as unknown as SupabaseClient;
};

describe("isi soal AI sebuah kuis", () => {
  it("terbaca seperti isi lain setelah dimuat dari database", async () => {
    const { loadPack, packPrefix } = await load();
    const prefix = packPrefix([pack]);
    const skill = `${prefix}-1`;
    const quiz = { id: "k", skill_ids: [skill], question_ids: [1, 2, 3].map((n) => `${skill}-q${n}`), chapter_id: null };
    expect(getVersions(quiz.question_ids)).toEqual([]);
    await loadPack(quiz, fake(reorder([pack])));
    expect(getVersions(quiz.question_ids).map((v) => v.map((q) => q.id))).toEqual(quiz.question_ids.map((id) => [id]));
    expect([getSkill(skill)?.short_id, getChecks(skill, null).length, getBridge(skill, null)?.type, getMistake(`${skill}-q1-m1`)?.teacher_id]).toEqual(["Menjumlahkan", 2, "bridge", "melewati satu"]);
    expect(getReason(skill)?.references[0].url).toBe("https://eric.ed.gov/?id=EJ1");
    // Materi AI milik satu kuis tidak muncul di pilihan materi guru lain.
    expect(readySkillIds(7)).not.toContain(skill);
    const answers = { [quiz.question_ids[0]]: "b" };
    expect(studentNote(quiz, answers, skill)).toMatchObject({ answer_id: "5", why_id: "5 belum tepat" });
    const students = ["a", "b", "c", "d", "e"];
    const { patterns } = classInsight(quiz, students, students.map((student_id) => ({ student_id, answers, submitted_at: "2026-12-28" })), [], skill, true);
    expect(patterns[0]).toMatchObject({ students: 5, example: { text_id: "Soal “Berapa hasil 5 + 1?” dijawab 5." } });
  });
  it("isi yang diubah di database tidak dipakai", async () => {
    const { loadPack, packPrefix } = await load();
    const other = { ...pack, skill: { ...pack.skill, name_id: "Lain" } };
    const prefix = packPrefix([other]);
    await loadPack({ id: "k", skill_ids: [`${prefix}-1`] }, fake([pack]));
    expect(getSkill(`${prefix}-1`)).toBeUndefined();
  });
});

describe("hasil AI yang dititipkan di browser", () => {
  it("dibaca kembali kalau utuh, ditolak kalau diubah", async () => {
    const { seal, unseal } = await load();
    const token = seal({ n: 1 });
    expect(unseal<{ n: number }>(token)?.n).toBe(1);
    const [body, mark] = token.split(".");
    const changed = Buffer.from(JSON.stringify({ n: 2, at: Date.now() })).toString("base64url");
    for (const bad of [`${changed}.${mark}`, `${body}.`, body, "", null, "a.b"]) expect(unseal(bad)).toBeNull();
  });
  it("ditolak setelah 3 jam", async () => {
    const { seal, unseal } = await load();
    const token = seal({ n: 1 });
    vi.useFakeTimers({ now: Date.now() + 3 * 60 * 60 * 1000 + 1 });
    expect(unseal(token)).toBeNull();
    vi.useRealTimers();
  });
});
