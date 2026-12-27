"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { AiError } from "@/lib/ai/groq";
import { makePlan, makeTopic, type Pack, type Plan } from "@/lib/ai/make";
import { teacherAccess } from "@/lib/auth";
import { ownClass } from "@/lib/data";
import { newQuizCode } from "@/lib/device";
import { limitKey, takeAttempt } from "@/lib/limits";
import { DRAFT, PACK_ROW, packPrefix, seal, unseal } from "@/lib/packs";
import { must } from "@/lib/supabase";

/** Kalimatnya ada di messages/site.*.json bagian "ai.problem". */
export type AiProblem = "gone" | "chapter" | "notMath" | "off" | "busy" | "wait" | "failed" | "old";
type Failed = { problem: AiProblem };
type Sealed = { classId: string; job: string };
type SealedPlan = Sealed & { chapter: string; plan: Plan };
type SealedPack = Sealed & { n: number; pack: Pack };

async function attempt<T>(work: () => Promise<T | Failed>): Promise<T | Failed> {
  try {
    return await work();
  } catch (e) {
    console.error(e);
    return { problem: e instanceof AiError ? e.reason : "failed" };
  }
}

/** Kelas sungguhan milik guru yang sedang masuk. Kelas demo tidak bisa memakai AI, supaya jatah gratisnya tidak habis. */
async function realClass(classId: string) {
  const [owned, found] = await Promise.all([ownClass(classId), teacherAccess()]);
  return owned && !owned.is_sample && found ? { owned, teacher: found.me.user_id } : null;
}

/** Langkah 1: materi lama untuk bab yang diketik guru, beserta jurnal yang dinilai cocok. */
export async function planAiQuiz(classId: string, typed: string): Promise<{ token: string; plan: Plan } | Failed> {
  return attempt(async () => {
    const mine = await realClass(classId);
    if (!mine) return { problem: "gone" };
    const chapter = typeof typed === "string" ? typed.replace(/[<>\s]+/g, " ").trim().slice(0, 120) : "";
    if (chapter.length < 3) return { problem: "chapter" };
    // Dibatasi per guru, lalu untuk semua guru bersama, karena jatah Groq gratis hanya cukup untuk belasan kuis sehari.
    if ((await takeAttempt("ai", limitKey("ai", mine.teacher))).now) return { problem: "wait" };
    if ((await takeAttempt("aiAll", limitKey("aiAll"))).now) return { problem: "busy" };
    const plan = await makePlan(chapter);
    if (!plan) return { problem: "notMath" };
    const job = randomUUID();
    return { plan, token: seal({ classId: mine.owned.id, job, chapter, plan } satisfies SealedPlan) };
  });
}

/** Langkah 2: soal dan latihan untuk satu materi. `pack` kosong kalau soalnya tidak lolos pemeriksaan. */
export async function writeAiTopic(classId: string, token: string, n: number): Promise<{ token: string; pack: Pack } | { pack: null } | Failed> {
  return attempt(async () => {
    const mine = await realClass(classId);
    const planned = unseal<SealedPlan>(token);
    const topic = planned?.plan.topics[n];
    if (!mine) return { problem: "gone" };
    if (!planned || !topic || planned.classId !== mine.owned.id) return { problem: "old" };
    if ((await takeAttempt("aiTopic", limitKey("aiTopic", planned.job))).now) return { problem: "wait" };
    const { pack, tally } = await makeTopic(planned.chapter, topic, `${DRAFT}-${n + 1}`);
    console.log("ai topic", JSON.stringify(tally));
    return pack ? { pack, token: seal({ classId: mine.owned.id, job: planned.job, n, pack } satisfies SealedPack) } : { pack: null };
  });
}

/** Langkah 3: guru sudah melihat soalnya dan memilih memakainya. Isinya disimpan bersama kuis dan tidak berubah lagi. */
export async function acceptAiQuiz(classId: string, planToken: string, packTokens: string[]): Promise<Failed | undefined> {
  let path = "";
  const failed = await attempt(async (): Promise<Failed | null> => {
    const mine = await realClass(classId);
    if (!mine) return { problem: "gone" };
    const planned = unseal<SealedPlan>(planToken);
    const sealed = (Array.isArray(packTokens) ? packTokens.slice(0, 3) : []).map((x) => unseal<SealedPack>(x));
    const fits = sealed.every((s) => s && planned && s.classId === mine.owned.id && s.job === planned.job);
    if (!planned || planned.classId !== mine.owned.id || !sealed.length || !fits || new Set(sealed.map((s) => s!.n)).size !== sealed.length) return { problem: "old" };
    const packs = sealed.map((s) => s!.pack);
    const prefix = packPrefix(packs);
    const real = (id: string) => id.replace(DRAFT, prefix);
    const { owned } = mine;
    // Diselang-seling antarmateri, seperti kuis lainnya.
    const quiz = [1, 2, 3].flatMap((order) => packs.map((p) => p.items.find((i) => i.type === "quiz" && i.order === order)!.id));
    const row = must(
      await owned.via.from("quizzes")
        .insert({ class_id: owned.id, code: newQuizCode(), chapter_id: null, custom_chapter: planned.chapter, skill_ids: packs.map((p) => real(p.skill.id)), question_ids: quiz.map(real) })
        .select("id").single(),
    ) as { id: string };
    const { error } = await owned.via.from("bridge_edits").insert({ quiz_id: row.id, skill_id: PACK_ROW, content: { packs }, updated_at: new Date().toISOString() });
    if (error) {
      await owned.via.from("quizzes").delete().eq("id", row.id);
      throw new Error(error.message);
    }
    revalidatePath(`/classes/${owned.id}`, "layout");
    path = `/classes/${owned.id}/quizzes/${row.id}/share`;
    return null;
  });
  if (failed) return failed;
  redirect(path);
}
