"use client";

import { useEffect, useState } from "react";
import { MAX_PASSWORD, type AccountProblem } from "@/lib/account";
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
export function PasswordField({ value, onChange, problem, hint, isNew }: FieldProps & { hint?: string; isNew?: boolean }) {
  const t = useSite();
  const [shown, setShown] = useState(false);
  return (
    <div className="field">
      <label htmlFor="password">{t("account.passwordLabel")}</label>
      <div className="secret">
        <input
          id="password" name="password" type={shown ? "text" : "password"} autoComplete={isNew ? "new-password" : "current-password"}
          autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={MAX_PASSWORD}
          value={value} onChange={(e) => onChange(e.target.value)} aria-invalid={!!problem} aria-describedby="password-note"
        />
        <button type="button" className="link" aria-label={t(shown ? "account.hideLabel" : "account.showLabel")} onClick={() => setShown(!shown)}>
          {t(shown ? "account.hide" : "account.show")}
        </button>
      </div>
      {problem ? <FieldProblem id="password-note" problem={problem} /> : hint && <p className="muted small" id="password-note">{hint}</p>}
    </div>
  );
}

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
