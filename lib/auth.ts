import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { AccountResult } from "@/lib/account";
import { limitKey, passAttempt, takeAttempt } from "@/lib/limits";
import { ACCESS, cookieOptions, forwarded, REFRESH, visitorIp, type Tokens } from "@/lib/session";

export type Account = { user_id: string; name: string; email: string; role: "teacher" | "admin"; active: boolean };

const options = { auth: { persistSession: false, autoRefreshToken: false } };
const setting = (name: "NEXT_PUBLIC_SUPABASE_URL" | "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY" | "SUPABASE_SECRET_KEY") => {
  const value = process.env[name];
  if (!value) throw new Error("Supabase settings are missing");
  return value;
};

/** Koneksi dengan izin guru ini saja: database menolak kelas milik orang lain. */
export const userDb = (token: string): SupabaseClient =>
  createClient(setting("NEXT_PUBLIC_SUPABASE_URL"), setting("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), { ...options, accessToken: async () => token });

export const myIp = async () => visitorIp(await headers());

/** Koneksi baru untuk satu urusan akun. Jangan memakai db() untuk masuk, karena sesinya akan menempel di sana. */
export const authClient = async () =>
  createClient(setting("NEXT_PUBLIC_SUPABASE_URL"), setting("SUPABASE_SECRET_KEY"), { ...options, global: { headers: forwarded(await myIp()) } }).auth;

const accessToken = async () => (await cookies()).get(ACCESS)?.value;

/** Pemilik sesi ini, juga kalau akunnya nonaktif. Sesi yang sudah dikeluarkan ditolak database. */
export const readAccount = cache(async (): Promise<Account | null> => {
  const token = await accessToken();
  if (!token) return null;
  const { data, error } = await userDb(token).rpc("my_account");
  // Token habis atau rusak sama dengan belum masuk; gangguan lain jangan disamarkan.
  if (error && !/^PGRST30/.test(error.code)) throw new Error(`Database error ${error.code}: ${error.message}`);
  return (data as Account[] | null)?.[0] ?? null;
});

/** Guru yang sedang masuk dan aktif, beserta koneksinya. */
export const teacherAccess = cache(async (): Promise<{ me: Account; via: SupabaseClient } | null> => {
  const me = await readAccount();
  return me?.active && me.role === "teacher" ? { me, via: userDb((await accessToken())!) } : null;
});

export const adminAccess = cache(async (): Promise<{ me: Account; via: SupabaseClient } | null> => {
  const me = await readAccount();
  return me?.active && me.role === "admin" ? { me, via: userDb((await accessToken())!) } : null;
});

/** Hanya alamat di dalam website, supaya link masuk tidak bisa mengirim guru ke website lain. */
export const safeNext = (next: unknown): string | null =>
  typeof next === "string" && /^\/(classes|account|admin|move-classes)(\/[\w-]+)*$/.test(next) ? next : null;

export const gate = (page: "/sign-in" | "/sign-up", next: string) => `${page}?next=${encodeURIComponent(next)}`;

export async function requireAccount(next: string): Promise<Account> {
  const me = await readAccount();
  if (!me?.active) redirect(gate("/sign-in", next));
  return me;
}

/** Yang belum masuk dibawa ke Masuk (atau Daftar), lalu kembali ke tujuannya. */
export async function requireTeacher(next: string, page: "/sign-in" | "/sign-up" = "/sign-in") {
  const found = await teacherAccess();
  if (found) return found;
  redirect((await adminAccess()) ? "/admin" : gate(page, next));
}

export async function requireAdmin(next: string) {
  const found = await adminAccess();
  if (found) return found;
  if ((await readAccount())?.active) notFound();
  redirect(gate("/sign-in", next));
}

export async function keepSession({ access_token, refresh_token }: Tokens) {
  const jar = await cookies();
  jar.set(ACCESS, access_token, cookieOptions);
  jar.set(REFRESH, refresh_token, cookieOptions);
}

export async function dropSession() {
  const jar = await cookies();
  jar.delete(ACCESS);
  jar.delete(REFRESH);
}

/** Mengakhiri sesi di Supabase: sesi ini saja, semua yang lain, atau semuanya. */
export async function endSession(token: string, scope: "local" | "others" | "global") {
  const { error } = await (await authClient()).admin.signOut(token, scope);
  if (error) console.error("Sign out failed", error.code);
}

export async function endMySession() {
  const token = await accessToken();
  if (token) await endSession(token, "local");
  await dropSession();
}

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/**
 * Memeriksa kata sandi dengan batas percobaan. Jawaban yang gagal selalu datang setelah waktu yang sama,
 * karena Supabase menjawab lebih cepat untuk email yang tidak terdaftar.
 */
export async function checkPassword(email: string, password: string, wrong: "wrong" | "wrongNow"): Promise<{ session: Tokens } | (AccountResult & { session?: undefined })> {
  const steady = pause(900);
  const ip = await myIp();
  const [person, network] = [limitKey("person", email.toLowerCase(), ip), limitKey("network", ip)];
  const mine = await takeAttempt("person", person);
  if (mine.now) return { problem: "wait", wait: mine.now };
  const shared = await takeAttempt("network", network);
  if (shared.now) return { problem: "wait", wait: shared.now };
  const { data, error } = await (await authClient()).signInWithPassword({ email, password });
  if (data.session) {
    await passAttempt(person, network);
    return { session: data.session };
  }
  await steady;
  if (error?.code === "invalid_credentials") {
    const wait = Math.max(mine.next, shared.next);
    return wait ? { problem: "wait", wait } : { problem: wrong };
  }
  if (error?.status === 429) return { problem: "wait", wait: 60 };
  console.error("Sign in failed", error?.code ?? error?.status);
  await passAttempt(person, network);
  return { problem: "offline" };
}
