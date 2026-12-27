import "server-only";

/**
 * AI 1 membuat, AI 2 memeriksa. Modelnya sengaja berbeda supaya tidak mudah mengulang kesalahan yang sama, jadi keduanya tidak pernah saling menggantikan.
 * Jatah gratis per model, dicek 28 Desember 2026: 100 permintaan dan 200.000 token per hari, dan 8.000 token per menit. Model Qwen hanya boleh menulis 1.000 token per menit, terlalu sedikit untuk memeriksa.
 */
export const MODELS = { maker: "openai/gpt-oss-120b", checker: "openai/gpt-oss-20b" } as const;

/** Alasan AI tidak bisa dipakai: kuncinya belum ada, jatah gratisnya habis, atau layanannya gagal. */
export class AiError extends Error {
  constructor(readonly reason: "off" | "busy" | "failed", detail = "") {
    super(`AI ${reason} ${detail}`);
  }
}

type Schema = Record<string, unknown>;
/** Bentuk jawaban yang harus diikuti AI: semua bagian wajib ada, tanpa tambahan. */
export const shape = (properties: Record<string, Schema>): Schema => ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
export const list = (items: Schema): Schema => ({ type: "array", items });
export const words: Schema = { type: "string" };
export const oneOf = (...values: string[]): Schema => ({ type: "string", enum: values });

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

type Ask = { role: keyof typeof MODELS; system: string; user: string; answer: Schema; most: number; effort?: "low" | "medium" };

/** Satu pertanyaan ke AI. Kalau jatah per menitnya habis, menunggu paling lama satu menit, tiga kali. */
export async function ask<T>({ role, system, user, answer, most, effort = "low" }: Ask): Promise<T> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new AiError("off");
  const model = MODELS[role];
  let busy = false;
  // Jawaban yang terpotong diulang dengan ruang yang lebih besar.
  let room = most;
  for (let round = 0; round < 4; round++) {
    const reply = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model, reasoning_effort: effort, max_completion_tokens: room, temperature: 0.4,
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
        response_format: { type: "json_schema", json_schema: { name: "answer", strict: true, schema: answer } },
      }),
      signal: AbortSignal.timeout(60_000),
    }).catch(() => null);
    busy = reply?.status === 429;
    if (reply?.ok) {
      const text = ((await reply.json()) as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message?.content;
      try {
        return JSON.parse(text ?? "") as T;
      } catch {
        // Terpotong atau bentuknya salah.
      }
    } else console.error("groq", model, reply?.status ?? "no reply", (await reply?.text().catch(() => ""))?.slice(0, 400));
    if (!busy) room = Math.min(6000, Math.round(room * 1.3));
    const wait = busy ? (Number(reply!.headers.get("retry-after")) || 20) + 1 : 2;
    // Jatah harian yang habis menyuruh menunggu lama; guru tidak perlu ikut menunggu.
    if (wait > 65) break;
    if (round < 3) await pause(wait * 1000);
  }
  throw new AiError(busy ? "busy" : "failed");
}
