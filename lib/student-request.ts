import "server-only";
import { isId } from "@/lib/data";
import type { SaveReply } from "@/lib/types";

export const reply = (body: SaveReply, status: number) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Membaca permintaan dari halaman siswa. Hasilnya null jika bentuknya salah. */
export async function readStudent(request: Request): Promise<{ studentId: string; key: string; body: Record<string, unknown> } | null> {
  const raw = await request.text();
  if (raw.length > 10_000) return null;
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof body !== "object" || body === null) return null;
  const { studentId, key } = body as Record<string, unknown>;
  if (!isId(studentId) || typeof key !== "string" || !/^[0-9a-f]{32}$/.test(key)) return null;
  return { studentId, key, body: body as Record<string, unknown> };
}
