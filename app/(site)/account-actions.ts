"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect, RedirectType, unstable_rethrow } from "next/navigation";
import { after } from "next/server";
import { looksLikeEmail, MAX_PASSWORD, MIN_PASSWORD, type AccountResult } from "@/lib/account";
import {
  adminAccess, authClient, checkPassword, dropSession, endMySession, endSession, keepSession, myIp, readAccount, safeNext, teacherAccess, userDb, type Account,
} from "@/lib/auth";
import { isId, offeredClasses, takeOldClasses } from "@/lib/data";
import { rememberNotMine } from "@/lib/device";
import { limitKey, takeAttempt } from "@/lib/limits";
import { readToken } from "@/lib/session";
import { db, must } from "@/lib/supabase";

const line = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const mail = (v: unknown) => (typeof v === "string" && v.length <= 254 && looksLikeEmail(v.trim()) ? v.trim().toLowerCase() : null);
const secret = (v: unknown) => (typeof v === "string" && v.length <= MAX_PASSWORD ? v : "");

/** Kata sandi dan email tidak pernah ditulis ke log; hanya kode kesalahannya. */
async function attempt(work: () => Promise<AccountResult>): Promise<AccountResult> {
  try {
    return await work();
  } catch (e) {
    unstable_rethrow(e);
    console.error("Account action failed:", e instanceof Error ? e.message : "unknown");
    return { problem: "offline" };
  }
}

const off = (): AccountResult => ({ problem: "off", contact: process.env.ADMIN_CONTACT_EMAIL || undefined });

/** Menyimpan sesi, lalu memeriksa apakah akunnya boleh dipakai. */
async function open(session: { access_token: string; refresh_token: string }): Promise<Account | null> {
  const me = (must(await userDb(session.access_token).rpc("my_account")) as Account[])[0];
  if (!me?.active) {
    await endSession(session.access_token, "local");
    return null;
  }
  await keepSession(session);
  revalidatePath("/", "layout");
  return me;
}

export async function signUp(input: { name: string; email: string; password: string }): Promise<AccountResult> {
  return attempt(async () => {
    const [name, email, password] = [line(input?.name, 80), mail(input?.email), secret(input?.password)];
    if (!name) return { problem: "name" };
    if (!email) return { problem: "email" };
    if (password.length < MIN_PASSWORD) return { problem: "short" };
    const limit = await takeAttempt("signUp", limitKey("signUp", await myIp()));
    if (limit.now) return { problem: "wait", wait: limit.now };
    const auth = await authClient();
    // Ditandai terkonfirmasi supaya langsung bisa masuk. Bukti bahwa email ini miliknya dicatat terpisah di profiles.email_proven_at.
    const { error } = await auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } });
    if (error?.code === "email_exists") return { problem: "taken" };
    if (error?.code === "weak_password") return { problem: "short" };
    if (error?.code === "email_address_invalid" || error?.code === "validation_failed") return { problem: "email" };
    if (error) throw new Error(`Sign up failed ${error.code ?? error.status}`);
    const { data, error: failed } = await auth.signInWithPassword({ email, password });
    if (!data.session) throw new Error(`Sign in after sign up failed ${failed?.code ?? failed?.status}`);
    await open(data.session);
    redirect("/classes/new", RedirectType.replace);
  });
}

export async function signIn(input: { email: string; password: string; next?: string }): Promise<AccountResult> {
  return attempt(async () => {
    const [email, password] = [mail(input?.email), secret(input?.password)];
    if (!email) return { problem: "email" };
    if (!password) return { problem: "password" };
    const { session, ...failed } = await checkPassword(email, password, "wrong");
    if (!session) return failed;
    const me = await open(session);
    if (!me) return off();
    const next = safeNext(input.next);
    if (me.role === "admin") redirect(next && /^\/(admin|account)/.test(next) ? next : "/admin", RedirectType.replace);
    // Kelas lama di browser ini ditawarkan sekali saat masuk; sesudahnya ada pemberitahuan di Kelas saya.
    const target = next && !next.startsWith("/admin") ? next : "/classes";
    redirect(target === "/classes" && (await offeredClasses(me.user_id)).length ? "/move-classes" : target, RedirectType.replace);
  });
}

export async function signOut(): Promise<AccountResult> {
  return attempt(async () => {
    await endMySession();
    revalidatePath("/", "layout");
    redirect("/sign-in", RedirectType.replace);
  });
}

export async function forgotPassword(input: string): Promise<AccountResult> {
  return attempt(async () => {
    if (process.env.PASSWORD_RESET_EMAIL !== "on") return { problem: "offline" };
    const email = mail(input);
    if (!email) return { problem: "email" };
    const ip = await myIp();
    for (const [limit, key] of [["forgot", limitKey("forgot", email, ip)], ["forgotNetwork", limitKey("forgotNetwork", ip)]] as const) {
      const { now } = await takeAttempt(limit, key);
      if (now) return { problem: "wait", wait: now };
    }
    const auth = await authClient();
    const origin = (await headers()).get("origin") ?? "";
    // Dikirim setelah halaman menjawab, supaya lamanya jawaban tidak membocorkan email yang terdaftar.
    after(async () => {
      const { error } = await auth.resetPasswordForEmail(email, { redirectTo: `${origin}/new-password` });
      if (error) console.error("Reset email failed", error.code ?? error.status);
    });
    return {};
  });
}

/** Dari link di email. Tokennya berasal dari link itu, bukan dari sesi yang sedang masuk. */
export async function newPassword(input: { access: string; refresh: string; password: string }): Promise<AccountResult> {
  return attempt(async () => {
    const password = secret(input?.password);
    if (password.length < MIN_PASSWORD) return { problem: "short" };
    if (typeof input.access !== "string" || typeof input.refresh !== "string") return { problem: "expired" };
    const how = readToken(input.access).amr;
    // Sesi yang dibuat dengan kata sandi harus lewat "Ganti kata sandi", yang meminta kata sandi sekarang.
    if (!Array.isArray(how) || how.some((a) => a?.method === "password")) return { problem: "expired" };
    const auth = await authClient();
    const { data, error } = await auth.setSession({ access_token: input.access, refresh_token: input.refresh });
    if (!data.session || !data.user) {
      if (error && (error.status ?? 500) >= 500) throw new Error("Reset session failed");
      return { problem: "expired" };
    }
    const changed = await auth.updateUser({ password });
    if (changed.error?.code === "same_password") return { problem: "same" };
    if (changed.error) throw new Error(`Password change failed ${changed.error.code}`);
    await endSession(data.session.access_token, "others");
    // Link ini hanya sampai ke kotak surat itu, jadi emailnya sekarang terbukti miliknya.
    must(await db().from("profiles").update({ email_proven_at: new Date().toISOString() }).eq("user_id", data.user.id));
    return (await open(data.session)) ? {} : off();
  });
}

export async function changePassword(input: { now: string; next: string }): Promise<AccountResult> {
  return attempt(async () => {
    const me = await readAccount();
    if (!me?.active) redirect("/sign-in?next=/account/password");
    const [now, next] = [secret(input?.now), secret(input?.next)];
    if (!now) return { problem: "password" };
    if (next.length < MIN_PASSWORD) return { problem: "short" };
    const { session, ...failed } = await checkPassword(me.email, now, "wrongNow");
    if (!session) return failed;
    const auth = await authClient();
    await auth.setSession(session);
    const { error } = await auth.updateUser({ password: next });
    if (error) {
      await endSession(session.access_token, "local");
      if (error.code === "same_password") return { problem: "same" };
      throw new Error(`Password change failed ${error.code}`);
    }
    // Browser ini memakai sesi yang baru; semua sesi lain berakhir.
    await endSession(session.access_token, "others");
    await keepSession(session);
    return {};
  });
}

export async function deleteMyAccount(input: string): Promise<AccountResult> {
  return attempt(async () => {
    const found = await teacherAccess();
    if (!found) redirect("/sign-in?next=/account/delete");
    const password = secret(input);
    if (!password) return { problem: "password" };
    const { session, ...failed } = await checkPassword(found.me.email, password, "wrongNow");
    if (!session) return failed;
    // Kelas, siswa, kuis, dan jawabannya ikut terhapus di database.
    const { error } = await (await authClient()).admin.deleteUser(found.me.user_id);
    if (error) throw new Error(`Delete account failed ${error.code}`);
    await dropSession();
    revalidatePath("/", "layout");
    redirect("/account-deleted", RedirectType.replace);
  });
}

export async function moveClasses(ids: string[]): Promise<AccountResult> {
  return attempt(async () => {
    const found = await teacherAccess();
    if (!found) redirect("/sign-in?next=/move-classes");
    const chosen = Array.isArray(ids) ? ids.filter(isId).slice(0, 200) : [];
    if (!chosen.length) return { problem: "pick" };
    const moved = await takeOldClasses(found.me.user_id, chosen);
    if (!moved) return { problem: "offline" };
    return {};
  });
}

/** Kelas lama di browser ini milik orang lain: pemberitahuannya hilang di akun ini saja, kelasnya tidak dihapus. */
export async function notMyClasses(): Promise<AccountResult> {
  return attempt(async () => {
    const found = await teacherAccess();
    if (!found) redirect("/sign-in?next=/classes");
    await rememberNotMine(found.me.user_id);
    revalidatePath("/classes");
    return {};
  });
}

export async function setTeacherActive(teacher: string, active: boolean): Promise<AccountResult> {
  return attempt(async () => {
    const found = await adminAccess();
    if (!found || !isId(teacher)) return { problem: "offline" };
    const done = must(await found.via.rpc("admin_set_active", { p_teacher: teacher, p_active: active === true }));
    return done ? {} : { problem: "offline" };
  });
}

export async function deleteTeacher(teacher: string, input: string): Promise<AccountResult> {
  return attempt(async () => {
    const found = await adminAccess();
    if (!found || !isId(teacher)) return { problem: "offline" };
    const password = secret(input);
    if (!password) return { problem: "password" };
    const { session, ...failed } = await checkPassword(found.me.email, password, "wrongNow");
    if (!session) return failed;
    await endSession(session.access_token, "local");
    // Daftar ini hanya berisi guru, jadi akun admin tidak bisa ikut terhapus.
    const teachers = must(await found.via.rpc("admin_teachers")) as { user_id: string }[];
    if (!teachers.some((t) => t.user_id === teacher)) return { problem: "offline" };
    const { error } = await (await authClient()).admin.deleteUser(teacher);
    if (error) throw new Error(`Delete teacher failed ${error.code}`);
    return {};
  });
}
