"use client";

import { useState, useTransition } from "react";
import type { Result } from "@/app/actions";
import { useSite, type SiteKey } from "@/lib/site-text";
import type { Vars } from "@/lib/i18n";

type Props = { label: SiteKey; ask: SiteKey; yes: SiteKey; vars?: Vars; run: () => Promise<Result>; className?: string };

/** Tombol yang meminta kepastian dulu sebelum menghapus sesuatu. */
export function Ask({ label, ask, yes, vars, run, className = "link red" }: Props) {
  const t = useSite();
  const [open, setOpen] = useState(false);
  const [problem, setProblem] = useState<Result["problem"]>();
  const [busy, start] = useTransition();
  if (!open) return <button type="button" className={className} onClick={() => setOpen(true)}>{t(label)}</button>;
  return (
    <div className="ask" role="alertdialog" aria-label={t(label)}>
      <p>{problem ? t(`errors.${problem}`) : t(ask, vars)}</p>
      <button type="button" className="btn light" autoFocus disabled={busy} onClick={() => { setOpen(false); setProblem(undefined); }}>{t("cancel")}</button>
      <button
        type="button" className="btn danger" disabled={busy}
        onClick={() => start(async () => {
          const r = await run();
          if (r?.problem) setProblem(r.problem);
          else setOpen(false);
        })}
      >
        {busy ? t("saving") : t(yes)}
      </button>
    </div>
  );
}
