import "server-only";
import { originalSheet } from "@/lib/bridge";
import { getBridge, getChecks } from "@/lib/content";
import { listBridgeEdits, type QuizRow } from "@/lib/data";
import type { Item, Sheet } from "@/lib/types";

export type QuizSheet = { skill: string; sheet: Sheet; edited: boolean; reviewed: boolean; checks: Item[] };

/** Semua lembar jembatan untuk satu kuis, dengan perubahan guru jika ada. Berisi kunci soal cek: jangan dikirim utuh ke siswa. */
export async function quizSheets(quiz: QuizRow): Promise<QuizSheet[]> {
  const edits = await listBridgeEdits(quiz.id);
  return quiz.skill_ids.flatMap((skill) => {
    const item = getBridge(skill, quiz.chapter_id);
    if (!item) return [];
    const edit = edits.find((e) => e.skill_id === skill);
    const checks = getChecks(skill, quiz.chapter_id);
    return [{
      skill, checks, sheet: edit?.content ?? originalSheet(item), edited: edit !== undefined,
      reviewed: [item, ...checks].every((i) => i.status === "human_reviewed"),
    }];
  });
}
