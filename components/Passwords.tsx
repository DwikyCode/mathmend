"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { looksLikeEmail, MIN_PASSWORD, type AccountProblem, type AccountResult } from "@/lib/account";
import { useSite } from "@/lib/site-text";
import { EmailField, Finished, PasswordField, Problem, SendButton, useSend } from "./AccountParts";

const only = (problem: AccountProblem | undefined, own: AccountProblem) => (problem === own ? problem : undefined);

/** `ready` baru benar setelah layanan email dipasang. */
export function ForgotPassword({ send, ready }: { send: (email: string) => Promise<AccountResult>; ready: boolean }) {
  const t = useSite();
  const [email, setEmail] = useState("");
  const { problem, setProblem, left, busy, done, run } = useSend();
  if (!ready) return <Finished title={t("forgot.off")} text={t("forgot.offText")} href="/sign-in" label={t("forgot.back")} />;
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

/** Dibuka dari link di email. */
export function NewPassword({ send, email }: { send: (password: string) => Promise<AccountResult>; /** Kosong kalau link-nya sudah tidak berlaku. */ email?: string }) {
  const t = useSite();
  const [password, setPassword] = useState("");
  const { problem, setProblem, left, busy, done, run } = useSend();
  if (!email) return <Finished title={t("reset.expired")} text={t("reset.expiredText")} href="/forgot-password" label={t("reset.again")} />;
  if (done) return <Finished title={t("reset.done")} text={t("reset.doneText")} href="/classes" label={t("reset.open")} />;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < MIN_PASSWORD) return setProblem("short");
    run(() => send(password));
  }
  return (
    <form className="account rise" method="post" noValidate onSubmit={submit}>
      <div>
        <h1>{t("reset.title")}</h1>
        <p className="muted">{t("reset.lead", { email })}</p>
      </div>
      <PasswordField value={password} onChange={(v) => { setPassword(v); setProblem(undefined); }} problem={only(problem, "short")} label={t("account.newLabel")} hint={t("signUp.passwordHint")} isNew />
      <Problem problem={problem === "short" ? undefined : problem} />
      <p className="muted small">{t("reset.others")}</p>
      <SendButton busy={busy} left={left} label={t("reset.button")} busyLabel={t("saving")} />
    </form>
  );
}

/** Diganti dari "Akun saya", jadi kata sandi sekarang ikut diminta. */
export function ChangePassword({ send, first }: { send: (input: { now: string; next: string }) => Promise<AccountResult>; first?: AccountResult }) {
  const t = useSite();
  const [now, setNow] = useState("");
  const [next, setNext] = useState("");
  const { problem, setProblem, left, busy, done, run } = useSend(first);
  if (done) return <Finished title={t("reset.done")} text={t("reset.doneText")} href="/account" label={t("me.back")} />;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!now) return setProblem("password");
    if (next.length < MIN_PASSWORD) return setProblem("short");
    run(() => send({ now, next }));
  }
  const nowProblem = only(problem, "password") ?? only(problem, "wrongNow");
  return (
    <form className="account rise" method="post" noValidate onSubmit={submit}>
      <div>
        <Link href="/account" className="crumb">← {t("me.title")}</Link>
        <h1>{t("me.password")}</h1>
      </div>
      <PasswordField id="now" label={t("account.now")} value={now} onChange={(v) => { setNow(v); if (nowProblem) setProblem(undefined); }} problem={nowProblem} />
      <PasswordField label={t("account.newLabel")} value={next} onChange={(v) => { setNext(v); if (problem === "short") setProblem(undefined); }} problem={only(problem, "short")} hint={t("signUp.passwordHint")} isNew />
      <Problem problem={nowProblem || problem === "short" ? undefined : problem} />
      <p className="muted small">{t("reset.others")}</p>
      <SendButton busy={busy} left={left} label={t("reset.button")} busyLabel={t("saving")} />
    </form>
  );
}
