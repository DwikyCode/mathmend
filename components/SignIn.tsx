"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { clock, looksLikeEmail, type AccountResult } from "@/lib/account";
import { useSite } from "@/lib/site-text";
import { EmailField, PasswordField, Problem, safely, useWait } from "./AccountParts";

type Props = { send: (input: { email: string; password: string; next?: string }) => Promise<AccountResult>; first?: AccountResult; /** Tujuan setelah masuk. */ next?: string };

export function SignIn({ send, first, next }: Props) {
  const t = useSite();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState(first?.problem);
  const [contact, setContact] = useState(first?.contact);
  const [left, setLeft] = useWait(first?.wait);
  const [busy, start] = useTransition();
  const waiting = left > 0;
  // Pesan hilang begitu isiannya diperbaiki; pesan menunggu tetap sampai waktunya habis.
  const edit = (set: (v: string) => void) => (v: string) => { set(v); if (!waiting) setProblem(undefined); };

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!looksLikeEmail(email.trim())) return setProblem("email");
    if (!password) return setProblem("password");
    setProblem(undefined);
    start(async () => {
      const r = await safely(() => send({ email: email.trim(), password, next }));
      setProblem(r.problem);
      setContact(r.contact);
      if (r.wait) setLeft(r.wait);
    });
  }

  const general = problem && !["email", "password"].includes(problem) && (problem !== "wait" || waiting) ? problem : undefined;
  return (
    // method="post": kalau ditekan sebelum halaman siap, kata sandi tidak ikut tertulis di alamat.
    <form className="account rise" method="post" noValidate onSubmit={submit}>
      <div>
        <h1>{t("signIn.title")}</h1>
        <p className="muted">{t("signIn.lead")}</p>
      </div>
      <EmailField value={email} onChange={edit(setEmail)} problem={problem === "email" ? problem : undefined} />
      <PasswordField value={password} onChange={edit(setPassword)} problem={problem === "password" ? problem : undefined} />
      <Problem problem={general} contact={contact} />
      <button className="btn" disabled={busy || waiting}>{waiting ? t("account.waiting", { time: clock(left) }) : busy ? t("signIn.busy") : t("signIn.button")}</button>
      <Link href="/forgot-password" className="account-link">{t("signIn.forgot")}</Link>
      <p className="account-other">{t("signIn.new")} <Link href={next ? `/sign-up?next=${encodeURIComponent(next)}` : "/sign-up"}>{t("signIn.toSignUp")}</Link></p>
    </form>
  );
}
