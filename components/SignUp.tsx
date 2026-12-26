"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { clock, looksLikeEmail, MIN_PASSWORD, type AccountProblem, type AccountResult } from "@/lib/account";
import { useSite } from "@/lib/site-text";
import { EmailField, PasswordField, Problem, safely, useWait } from "./AccountParts";

type Input = { name: string; email: string; password: string };
type Props = { send: (input: Input) => Promise<AccountResult>; /** Tujuan kalau ternyata sudah punya akun. */ next?: string };

/** Dua layar: isi data, lalu lihat emailnya sekali lagi, karena belum ada email konfirmasi. */
export function SignUp({ send, next: after }: Props) {
  const t = useSite();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState<AccountProblem>();
  const [left, setLeft] = useWait();
  const [busy, start] = useTransition();
  const waiting = left > 0;
  const signInPath = after ? `/sign-in?next=${encodeURIComponent(after)}` : "/sign-in";
  // Pesan hilang begitu isian yang salah diperbaiki.
  const edit = (set: (v: string) => void, own: AccountProblem) => (v: string) => { set(v); if (problem === own) setProblem(undefined); };

  const title = useRef<HTMLHeadingElement>(null);
  const found = !name.trim() ? "name" : !looksLikeEmail(email.trim()) ? "email" : password.length < MIN_PASSWORD ? "short" : undefined;

  // Tombol kembali di HP atau browser membawa guru ke isiannya. Isiannya hanya ada di halaman yang sedang
  // terbuka ini; kata sandi tidak pernah ditulis ke penyimpanan atau riwayat browser.
  useEffect(() => {
    const move = (e: PopStateEvent) => {
      setProblem(undefined);
      setChecking(e.state?.checkEmail === true && !found);
    };
    window.addEventListener("popstate", move);
    return () => window.removeEventListener("popstate", move);
  }, [found]);
  useEffect(() => {
    if (checking) title.current?.focus();
  }, [checking]);

  function next(e: FormEvent) {
    e.preventDefault();
    setProblem(found);
    if (found) return;
    window.history.pushState({ checkEmail: true }, "");
    setChecking(true);
  }

  function create(e: FormEvent) {
    e.preventDefault();
    setProblem(undefined);
    start(async () => {
      const r = await safely(() => send({ name: name.trim(), email: email.trim(), password }));
      setProblem(r.problem);
      if (r.wait) setLeft(r.wait);
    });
  }

  if (checking) {
    const general = problem && (problem !== "wait" || waiting) ? problem : undefined;
    return (
      <form key="check" className="account rise" method="post" onSubmit={create}>
        <h1 tabIndex={-1} ref={title}>{t("signUp.check")}</h1>
        <p className="account-email">{email.trim()}</p>
        <p className="muted">{t("signUp.checkText")}</p>
        <Problem problem={general} />
        {/* Email yang sudah terdaftar pasti gagal lagi, jadi yang ditawarkan adalah masuk. */}
        {general === "taken"
          ? <Link href={signInPath} className="btn">{t("signIn.button")}</Link>
          : <button className="btn" disabled={busy || waiting}>{waiting ? t("account.waiting", { time: clock(left) }) : busy ? t("signUp.busy") : t("signUp.button")}</button>}
        <button type="button" className="btn light" disabled={busy} onClick={() => window.history.back()}>{t("signUp.fix")}</button>
      </form>
    );
  }

  return (
    <form key="fill" className="account rise" method="post" noValidate onSubmit={next}>
      <div>
        <h1>{t("signUp.title")}</h1>
        <p className="muted">{t("signUp.lead")}</p>
      </div>
      <div className="field">
        <label htmlFor="name">{t("signUp.name")}</label>
        <input id="name" name="name" autoComplete="name" maxLength={80} value={name} onChange={(e) => edit(setName, "name")(e.target.value)} aria-invalid={problem === "name"} aria-describedby="name-note" />
        {problem === "name" && <p className="field-problem" id="name-note" role="alert">{t("account.name")}</p>}
      </div>
      <EmailField value={email} onChange={edit(setEmail, "email")} problem={problem === "email" ? problem : undefined} hint={t("signUp.emailHint")} />
      <PasswordField value={password} onChange={edit(setPassword, "short")} problem={problem === "short" ? problem : undefined} hint={t("signUp.passwordHint")} isNew />
      <button className="btn">{t("signUp.next")}</button>
      <p className="account-other">{t("signUp.have")} <Link href={signInPath}>{t("signIn.button")}</Link></p>
    </form>
  );
}
