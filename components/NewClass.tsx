"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { createClass, type Problem } from "@/app/actions";
import { parseNames } from "@/lib/names";
import { useSite } from "@/lib/site-text";

export function NamesField({ value, onChange, existing }: { value: string; onChange: (v: string) => void; existing?: string[] }) {
  const t = useSite();
  const names = parseNames(value, existing);
  return (
    <div className="field">
      <label htmlFor="names">{t("new.names")}</label>
      <p className="muted small" id="names-hint">{t("new.namesHint")}</p>
      <textarea id="names" aria-describedby="names-hint" value={value} placeholder={t("new.namesExample")} onChange={(e) => onChange(e.target.value)} spellCheck={false} />
      <p className="small" aria-live="polite">{names.length > 0 && <b>{t("new.found", { n: names.length })}</b>}</p>
      {names.length > 0 && <ul className="names">{names.map((n) => <li key={n}>{n}</li>)}</ul>}
    </div>
  );
}

export function NewClass() {
  const t = useSite();
  const [name, setName] = useState("");
  const [names, setNames] = useState("");
  const [problem, setProblem] = useState<Problem>();
  const [busy, start] = useTransition();

  function submit(e: FormEvent) {
    e.preventDefault();
    setProblem(undefined);
    start(async () => {
      const r = await createClass({ name, grade: 7, names }).catch((error) => {
        // Pengalihan halaman setelah berhasil bukan kesalahan.
        if (String(error?.digest ?? "").startsWith("NEXT_REDIRECT")) throw error;
        return { problem: "server" as const };
      });
      if (r?.problem) setProblem(r.problem);
    });
  }

  return (
    <form className="stack rise" onSubmit={submit}>
      <div>
        <Link href="/classes" className="crumb">← {t("nav.classes")}</Link>
        <h1>{t("new.title")}</h1>
      </div>
      <div className="field">
        <label htmlFor="class-name">{t("new.name")}</label>
        <input id="class-name" value={name} maxLength={80} placeholder={t("new.nameHint")} onChange={(e) => setName(e.target.value)} autoComplete="off" />
      </div>
      <div className="field">
        <b>{t("new.grade")}</b>
        <p>{t("grade", { n: 7 })} <span className="muted small">{t("new.gradeSoon")}</span></p>
      </div>
      <NamesField value={names} onChange={setNames} />
      {problem && <p className="problem" role="alert">{t(`errors.${problem}`)}</p>}
      <div className="row"><button className="btn" disabled={busy}>{busy ? t("saving") : t("new.create")}</button></div>
    </form>
  );
}
