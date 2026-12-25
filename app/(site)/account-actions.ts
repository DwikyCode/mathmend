"use server";

import type { AccountResult } from "@/lib/account";

// SEMENTARA: tampilan saja. Belum tersambung ke Supabase, dan isian tidak disimpan atau dicatat.
export async function signUp({ email }: { email: string }): Promise<AccountResult> {
  // Saat npm run dev, email ini menampilkan contoh "sudah terdaftar".
  return { problem: process.env.NODE_ENV === "development" && email === "sudah@contoh.test" ? "taken" : "offline" };
}

/** Pura-pura berhasil supaya semua layar bisa dilihat. Tidak menerima dan tidak mengubah apa pun. */
export async function pretend(): Promise<AccountResult> {
  return process.env.NODE_ENV === "development" ? {} : { problem: "offline" };
}

export async function signIn(): Promise<AccountResult> {
  return { problem: "offline" };
}
