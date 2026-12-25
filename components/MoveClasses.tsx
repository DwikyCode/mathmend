"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { day, type AccountResult } from "@/lib/account";
import { useLang } from "@/lib/i18n";
import { useSite } from "@/lib/site-text";
import { Finished, Problem, SendButton, useSend } from "./AccountParts";
import { many } from "./MyAccount";

export type OldClass = { id: string; name: string; students: number; created_at: string };

/** Kelas lama di browser ini. Namanya tampil dulu, karena laptopnya bisa saja dipakai bersama. */
export function MoveClasses({ classes, send }: { classes: OldClass[]; send: (ids: string[]) => Promise<AccountResult> }) {
  const t = useSite();
  const { lang } = useLang();
  const [off, setOff] = useState<string[]>([]);
  const { problem, setProblem, busy, done, run } = useSend();
  const chosen = classes.filter((c) => !off.includes(c.id)).map((c) => c.id);
  const n = chosen.length;
  if (done) return <Finished title={t(many("move.done", n), { n })} text={t("move.doneText")} href="/classes" label={t("reset.open")} />;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!n) return setProblem("pick");
    run(() => send(chosen));
  }
  return (
    <form className="account rise" onSubmit={submit}>
      <div>
        <h1>{t("move.title")}</h1>
        <p className="muted">{t("move.lead")}</p>
      </div>
      <ul className="move-list">
        {classes.map((c) => (
          <li key={c.id}>
            <label>
              <input type="checkbox" checked={!off.includes(c.id)} onChange={() => { setProblem(undefined); setOff(off.includes(c.id) ? off.filter((id) => id !== c.id) : [...off, c.id]); }} />
              <span><b>{c.name}</b><span className="muted small">{t(c.students === 1 ? "students.one" : "students.count", { n: c.students })}, {t("move.made", { date: day(c.created_at, lang) })}</span></span>
            </label>
          </li>
        ))}
      </ul>
      <p className="muted small">{t("move.after")}</p>
      <Problem problem={problem} />
      <SendButton busy={busy} label={n ? t(many("move.button", n), { n }) : t("move.title")} busyLabel={t("move.busy")} />
      <Link href="/classes" className="btn light">{t("move.later")}</Link>
    </form>
  );
}
