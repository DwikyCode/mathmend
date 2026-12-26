"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { AccountResult } from "@/lib/account";
import { useSite, type SiteKey } from "@/lib/site-text";
import { PasswordField, Problem, SendButton, useSend } from "./AccountParts";

type Me = { name: string; email: string };

export function MyAccount({ me, admin, signOut }: { me: Me; admin?: boolean; signOut: () => Promise<AccountResult> }) {
  const t = useSite();
  const { problem, busy, run } = useSend();
  return (
    <div className="account rise">
      <h1>{t("me.title")}</h1>
      <div className="account-who"><b>{me.name}</b><span className="muted">{me.email}</span></div>
      <Problem problem={problem} />
      <form onSubmit={(e) => { e.preventDefault(); run(signOut); }}>
        <SendButton busy={busy} label={t("me.out")} busyLabel={t("me.outBusy")} />
      </form>
      <Link href="/account/password" className="btn light">{t("me.password")}</Link>
      {/* Akun admin hanya satu dan dikelola lewat terminal. */}
      {!admin && <Link href="/account/delete" className="link red account-link">{t("me.delete")}</Link>}
    </div>
  );
}

export type Loss = { classes: string[]; students: number; quizzes: number };

/** Kunci teks untuk satu dan banyak; bahasa Inggris membedakannya. */
export const many = (key: string, n: number) => (n === 1 ? `${key}One` : key) as SiteKey;

/** Yang hilang ditulis lengkap sebelum tombol hapusnya. */
export function DeleteAccount({ me, loss, send }: { me: Me; loss: Loss; send: (password: string) => Promise<AccountResult> }) {
  const t = useSite();
  const [password, setPassword] = useState("");
  const { problem, setProblem, left, busy, run } = useSend();

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!password) return setProblem("password");
    run(() => send(password));
  }
  const own = problem === "password" || problem === "wrongNow" ? problem : undefined;
  const { classes, students, quizzes } = loss;
  return (
    <form className="account rise" method="post" noValidate onSubmit={submit}>
      <h1>{t("bye.title")}</h1>
      <div className="loss">
        <p>{t("bye.lead")}</p>
        <ul>
          {classes.length > 0 && <li>{t(many("bye.classes", classes.length), { n: classes.length, names: classes.join(", ") })}</li>}
          {students > 0 && <li>{t(many("bye.students", students), { n: students })}</li>}
          {quizzes > 0 && <li>{t(many("bye.quizzes", quizzes), { n: quizzes })}</li>}
          <li>{t("bye.account", { email: me.email })}</li>
        </ul>
      </div>
      <PasswordField label={t("account.now")} value={password} onChange={(v) => { setPassword(v); if (own) setProblem(undefined); }} problem={own} />
      <Problem problem={own ? undefined : problem} />
      <SendButton busy={busy} left={left} label={t("bye.button")} busyLabel={t("bye.busy")} danger />
      <Link href="/account" className="btn light">{t("cancel")}</Link>
    </form>
  );
}
