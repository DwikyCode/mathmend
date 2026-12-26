"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { looksLikeEmail, MIN_PASSWORD, type AccountProblem, type AccountResult } from "@/lib/account";
import { useSite } from "@/lib/site-text";
import { EmailField, Finished, PasswordField, Problem, SendButton, useSend } from "./AccountParts";

const only = (problem: AccountProblem | undefined, own: AccountProblem) => (problem === own ? problem : undefined);

/** `ready` baru benar setelah layanan email dipasang. */
export function ForgotPassword({ send, ready, contact }: { send: (email: string) => Promise<AccountResult>; ready: boolean; contact?: string }) {
  const t = useSite();
  const [email, setEmail] = useState("");
  const { problem, setProblem, left, busy, done, run } = useSend();
  if (!ready) return <Finished title={t("forgot.off")} text={t("forgot.offText")} href="/sign-in" label={t("forgot.back")} contact={contact} />;
  // Kalimatnya sama untuk email yang terdaftar dan yang tidak.
  if (done) return <Finished title={t("forgot.sent")} text={t("forgot.sentText", { email: email.trim() })} href="/sign-in" label={t("forgot.back")} />;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!looksLikeEmail(email.trim())) return setProblem("email");
    run(() => send(email.trim()));
  }
  return (
    <form className="account rise" method="post" noValidate onSubmit={submit}>
      <div>
        <h1>{t("forgot.title")}</h1>
        <p className="muted">{t("forgot.lead")}</p>
      </div>
      <EmailField value={email} onChange={(v) => { setEmail(v); setProblem(undefined); }} problem={only(problem, "email")} />
      <Problem problem={problem === "email" ? undefined : problem} />
      <SendButton busy={busy} left={left} label={t("forgot.button")} busyLabel={t("forgot.busy")} />
      <Link href="/sign-in" className="account-link">{t("forgot.back")}</Link>
    </form>
  );
}

type FromEmail = { access: string; refresh: string; email: string };

/** Dibuka dari link di email. Tokennya ada di belakang tanda #, jadi tidak pernah ikut terkirim sebagai alamat ke server. */
export function NewPassword({ send }: { send: (input: { access: string; refresh: string; password: string }) => Promise<AccountResult> }) {
  const t = useSite();
  const [link, setLink] = useState<FromEmail | null>();
  const [password, setPassword] = useState("");
  const { problem, setProblem, contact, left, busy, done, run } = useSend();
  useEffect(() => {
    const parts = new URLSearchParams(window.location.hash.slice(1));
    const [access, refresh] = [parts.get("access_token"), parts.get("refresh_token")];
    // Langsung dihapus dari alamat dan riwayat browser.
    if (window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname);
    // Di mode pengembangan efek ini berjalan dua kali; yang kedua sudah tidak punya token.
    setLink((old) => old ?? (access && refresh ? { access, refresh, email: emailIn(access) } : null));
  }, []);
  if (link === undefined) return null;
  if (!link || problem === "expired") return <Finished title={t("reset.expired")} text={t("reset.expiredText")} href="/forgot-password" label={t("reset.again")} />;
  if (done) return <Finished title={t("reset.done")} text={t("reset.doneText")} href="/classes" label={t("reset.open")} />;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < MIN_PASSWORD) return setProblem("short");
    run(() => send({ access: link!.access, refresh: link!.refresh, password }));
  }
  const own = only(problem, "short") ?? only(problem, "same");
  return (
    <form className="account rise" method="post" noValidate onSubmit={submit}>
      <div>
        <h1>{t("reset.title")}</h1>
        <p className="muted">{t("reset.lead", { email: link.email })}</p>
      </div>
      <PasswordField value={password} onChange={(v) => { setPassword(v); setProblem(undefined); }} problem={own} label={t("account.newLabel")} hint={t("signUp.passwordHint")} isNew />
      <Problem problem={own ? undefined : problem} contact={contact} />
      <p className="muted small">{t("reset.others")}</p>
      <SendButton busy={busy} left={left} label={t("reset.button")} busyLabel={t("saving")} />
    </form>
  );
}

/** Email di dalam token, hanya untuk ditampilkan. */
function emailIn(token: string): string {
  try {
    return String(JSON.parse(atob(token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/"))).email ?? "");
  } catch {
    return "";
  }
}

/** Diganti dari "Akun saya", jadi kata sandi sekarang ikut diminta. */
export function ChangePassword({ send }: { send: (input: { now: string; next: string }) => Promise<AccountResult> }) {
  const t = useSite();
  const [now, setNow] = useState("");
  const [next, setNext] = useState("");
  const { problem, setProblem, left, busy, done, run } = useSend();
  if (done) return <Finished title={t("reset.done")} text={t("reset.doneText")} href="/account" label={t("me.back")} />;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!now) return setProblem("password");
    if (next.length < MIN_PASSWORD) return setProblem("short");
    run(() => send({ now, next }));
  }
  const nowProblem = only(problem, "password") ?? only(problem, "wrongNow");
  const nextProblem = only(problem, "short") ?? only(problem, "same");
  return (
    <form className="account rise" method="post" noValidate onSubmit={submit}>
      <div>
        <Link href="/account" className="crumb">← {t("me.title")}</Link>
        <h1>{t("me.password")}</h1>
      </div>
      <PasswordField id="now" label={t("account.now")} value={now} onChange={(v) => { setNow(v); if (nowProblem) setProblem(undefined); }} problem={nowProblem} />
      <PasswordField label={t("account.newLabel")} value={next} onChange={(v) => { setNext(v); if (nextProblem) setProblem(undefined); }} problem={nextProblem} hint={t("signUp.passwordHint")} isNew />
      <Problem problem={nowProblem || nextProblem ? undefined : problem} />
      <p className="muted small">{t("reset.others")}</p>
      <SendButton busy={busy} left={left} label={t("reset.button")} busyLabel={t("saving")} />
    </form>
  );
}
