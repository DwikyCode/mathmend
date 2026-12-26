import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { originalSheet } from "@/lib/bridge";
import { forStudent, getBridge, getChecks, getReason } from "@/lib/content";
import { listBridgeEdits, type QuizRow } from "@/lib/data";
import type { Item, Reason, Sheet, StudentSheet } from "@/lib/types";

export type QuizSheet = { skill: string; sheet: Sheet; edited: boolean; reviewed: boolean; checks: Item[]; reason?: Reason };

/** Semua lembar jembatan untuk satu kuis, dengan perubahan guru jika ada. Berisi kunci soal cek dan alasan untuk guru: untuk siswa pakai studentSheets. */
export async function quizSheets(quiz: QuizRow, via?: SupabaseClient): Promise<QuizSheet[]> {
  const edits = await listBridgeEdits(quiz.id, via);
  return quiz.skill_ids.flatMap((skill) => {
    const item = getBridge(skill, quiz.chapter_id);
    if (!item) return [];
    const edit = edits.find((e) => e.skill_id === skill);
    const checks = getChecks(skill, quiz.chapter_id);
    return [{
      skill, checks, sheet: edit?.content ?? originalSheet(item), edited: edit !== undefined, reason: getReason(skill),
      reviewed: [item, ...checks].every((i) => i.status === "human_reviewed"),
    }];
  });
}

/** Lembar untuk HP siswa; null selama guru belum membagikannya. Semuanya ikut dikirim supaya tetap bisa dibaca saat koneksi putus. */
export async function studentSheets(quiz: QuizRow): Promise<StudentSheet[] | null> {
  if (!quiz.bridge_open) return null;
  return (await quizSheets(quiz)).map(({ skill, sheet, checks }) => ({ skill, sheet, checks: checks.map(forStudent) }));
}
