"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { clock, MAX_PASSWORD, type AccountProblem, type AccountResult } from "@/lib/account";
import { useSite } from "@/lib/site-text";

type FieldProps = { value: string; onChange: (v: string) => void; problem?: AccountProblem };

const FieldProblem = ({ id, problem }: { id: string; problem?: AccountProblem }) => {
  const t = useSite();
  return problem ? <p className="field-problem" id={id} role="alert">{t(`account.${problem}`)}</p> : null;
};

export function EmailField({ value, onChange, problem, hint }: FieldProps & { hint?: string }) {
  const t = useSite();
  return (
    <div className="field">
      <label htmlFor="email">{t("account.emailLabel")}</label>
      <input
        id="email" name="email" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254}
        value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!problem} aria-describedby="email-note"
      />
      {problem ? <FieldProblem id="email-note" problem={problem} /> : hint && <p className="muted small" id="email-note">{hint}</p>}
    </div>
  );
}

/** Kata sandi bisa dilihat saat diketik, supaya salah ketik mudah ditemukan. */
export function PasswordField({ value, onChange, problem, hint, isNew, id = "password", label }: FieldProps & { hint?: string; isNew?: boolean; id?: string; label?: string }) {
  const t = useSite();
  const [shown, setShown] = useState(false);
  return (
    <div className="field">
      <label htmlFor={id}>{label ?? t("account.passwordLabel")}</label>
      <div className="secret">
        <input
          id={id} name={id} type={shown ? "text" : "password"} autoComplete={isNew ? "new-password" : "current-password"}
          autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={MAX_PASSWORD}
          value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!problem} aria-describedby={`${id}-note`}
        />
        <button type="button" className="link" aria-label={t(shown ? "account.hideLabel" : "account.showLabel")} onClick={() => setShown(!shown)}>
          {t(shown ? "account.hide" : "account.show")}
        </button>
      </div>
      {problem ? <FieldProblem id={`${id}-note`} problem={problem} /> : hint && <p className="muted small" id={`${id}-note`}>{hint}</p>}
    </div>
  );
}

/** Email pengelola dari pengaturan server; tidak tampil selama belum diisi. */
const Contact = ({ email }: { email: string }) => {
  const t = useSite();
  return <p>{t("account.contact")} <a href={`mailto:${email}`}>{email}</a></p>;
};

/** Pesan untuk seluruh formulir, tepat di atas tombolnya. */
export function Problem({ problem, contact }: { problem?: AccountProblem; contact?: string }) {
  const t = useSite();
  if (!problem) return null;
  return (
    <p className="problem" role="alert">
      {t(`account.${problem}`)}
      {problem === "off" && contact && <> {t("account.contact")} <a href={`mailto:${contact}`}>{contact}</a></>}
    </p>
  );
}

/** Hitung mundur sampai boleh mencoba lagi. */
export function useWait(start = 0): [number, (seconds: number) => void] {
  const [until, setUntil] = useState<number>();
  const [left, setLeft] = useState(start);
  useEffect(() => {
    if (left <= 0) return;
    const end = until ?? Date.now() + left * 1000;
    if (until === undefined) setUntil(end);
    const timer = setTimeout(() => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 1000);
    return () => clearTimeout(timer);
  }, [left, until]);
  return [left, (seconds) => { setUntil(undefined); setLeft(seconds); }];
}

/** Internet putus menjadi pesan biasa; pengalihan halaman setelah berhasil diteruskan ke Next. */
export async function safely(work: () => Promise<AccountResult>): Promise<AccountResult> {
  try {
    return (await work()) ?? {};
  } catch (e) {
    unstable_rethrow(e);
    return { problem: "offline" };
  }
}

/** Mengirim formulir akun: satu masalah, satu hitungan tunggu, dan satu keadaan selesai. */
export function useSend(first?: AccountResult) {
  const [problem, setProblem] = useState(first?.problem);
  const [contact, setContact] = useState(first?.contact);
  const [left, setLeft] = useWait(first?.wait);
  const [done, setDone] = useState(false);
  const [busy, start] = useTransition();
  const run = (work: () => Promise<AccountResult>) => {
    setProblem(undefined);
    start(async () => {
      const r = await safely(work);
      setProblem(r.problem);
      setContact(r.contact);
      if (r.wait) setLeft(r.wait);
      setDone(!r.problem);
    });
  };
  return { problem, setProblem, contact, left, busy, done, run };
}

export function SendButton({ busy, left = 0, label, busyLabel, danger }: { busy: boolean; left?: number; label: string; busyLabel: string; danger?: boolean }) {
  const t = useSite();
  return <button className={danger ? "btn danger" : "btn"} disabled={busy || left > 0}>{left > 0 ? t("account.waiting", { time: clock(left) }) : busy ? busyLabel : label}</button>;
}

/** Layar penutup: apa yang sudah terjadi dan satu tombol ke tempat berikutnya. */
export function Finished({ title, text, href, label, contact }: { title: string; text?: string; href: string; label: string; contact?: string }) {
  return (
    <div className="account rise" role="status">
      <h1>{title}</h1>
      {text && <p>{text}</p>}
      {contact && <Contact email={contact} />}
      <Link href={href} className="btn">{label}</Link>
    </div>
  );
}
