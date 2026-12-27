import "server-only";
import { createHmac } from "node:crypto";
import { db, must } from "@/lib/supabase";

/** Lama menunggu dalam detik setelah percobaan yang salah: 1, 2, 5, 10, lalu paling lama 15 menit. */
const LADDER = [60, 120, 300, 600, 900];

export const LIMITS = {
  /** Satu orang: gabungan email dan jaringan. */
  person: { free: 5, waits: LADDER },
  /** Satu jaringan, longgar karena guru satu sekolah memakai WiFi yang sama, dan tunggunya tidak naik. */
  network: { free: 50, waits: [60] },
  signUp: { free: 40, waits: [300] },
  forgot: { free: 3, waits: [60, 300, 900] },
  forgotNetwork: { free: 20, waits: [300] },
  /** Soal dari AI. Jatah Groq gratis 100 permintaan per hari untuk setiap model, dan satu kuis memakai sekitar 4 sampai 7. */
  ai: { free: 4, waits: [900] },
  aiAll: { free: 10, waits: [900] },
  aiTopic: { free: 6, waits: [3600] },
} as const;
export type Limit = keyof typeof LIMITS;

/**
 * Sidik email dan alamat jaringan. Memakai HMAC dengan kunci rahasia server, karena alamat jaringan jumlahnya
 * terbatas dan hash biasa bisa ditebak balik.
 */
export function limitKey(limit: Limit, ...parts: string[]): string {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("Supabase settings are missing");
  return createHmac("sha256", secret).update(JSON.stringify(["mathmend-limits", limit, ...parts])).digest("hex");
}

/** Mencatat satu percobaan. `now` lebih dari 0 berarti belum boleh; `next` adalah tunggunya kalau percobaan ini salah. */
export async function takeAttempt(limit: Limit, key: string): Promise<{ now: number; next: number }> {
  const { free, waits } = LIMITS[limit];
  const [row] = must(await db().rpc("auth_try", { p_key: key, p_free: free, p_waits: waits })) as { wait_now: number; wait_next: number }[];
  return { now: row.wait_now, next: row.wait_next };
}

export async function passAttempt(person: string, network: string) {
  must(await db().rpc("auth_passed", { p_person: person, p_network: network }));
}
