import "server-only";
import { originalSheet } from "@/lib/bridge";
import { getBridge } from "@/lib/content";
import { listBridgeEdits, type QuizRow } from "@/lib/data";
import type { Sheet } from "@/lib/types";

export type QuizSheet = { skill: string; sheet: Sheet; edited: boolean; reviewed: boolean };

/** Semua lembar jembatan untuk satu kuis, dengan perubahan guru jika ada. */
export async function quizSheets(quiz: QuizRow): Promise<QuizSheet[]> {
  const edits = await listBridgeEdits(quiz.id);
  return quiz.skill_ids.flatMap((skill) => {
    const item = getBridge(skill, quiz.chapter_id);
    if (!item) return [];
    const edit = edits.find((e) => e.skill_id === skill);
    return [{ skill, sheet: edit?.content ?? originalSheet(item), edited: edit !== undefined, reviewed: item.status === "human_reviewed" }];
  });
}
