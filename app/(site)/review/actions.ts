"use server";

import { revalidatePath } from "next/cache";
import { fingerprint, markItem, markMap, type Mark } from "@/lib/review";

export type ReviewResult = { problem?: "note" | "failed" };

/** Menyimpan tanda audit ke file isi. Tidak berfungsi di website yang sudah online. */
export async function saveMark(id: string, mark: Mark, note = ""): Promise<ReviewResult> {
  if (process.env.NODE_ENV === "development") {
    const { readContent, readText, writeText } = await import("@/lib/review-files");
    const clean = typeof note === "string" ? note.replace(/\s+/g, " ").trim().slice(0, 600) : "";
    if (!["human_reviewed", "needs_fix", "auto_passed"].includes(mark)) return { problem: "failed" };
    if (mark === "needs_fix" && !clean) return { problem: "note" };
    try {
      const { files } = await readContent();
      const file = files.find((f) => f.data.items.some((i) => i.id === id));
      const item = file?.data.items.find((i) => i.id === id);
      if (!file || !item) return { problem: "failed" };
      await writeText(file.name, markItem(await readText(file.name), id, mark, { note: clean, hash: fingerprint(item) }));
      revalidatePath("/review");
      return {};
    } catch (e) {
      console.error(e);
    }
  }
  return { problem: "failed" };
}

export async function saveMapStatus(chapterId: string, approved: boolean): Promise<ReviewResult> {
  if (process.env.NODE_ENV === "development") {
    const { readText, writeText } = await import("@/lib/review-files");
    try {
      await writeText("map.json", markMap(await readText("map.json"), chapterId, approved === true ? "approved" : "draft"));
      revalidatePath("/review");
      return {};
    } catch (e) {
      console.error(e);
    }
  }
  return { problem: "failed" };
}
