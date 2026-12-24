"use client";

import { useState, useTransition, type ReactNode } from "react";
import { openDemo } from "@/app/actions";
import { useSite } from "@/lib/site-text";

/** Membuka kelas contoh milik pengunjung ini, atau membuat salinan baru (`fresh`). */
export function DemoButton({ fresh = false, className = "btn", children }: { fresh?: boolean; className?: string; children: ReactNode }) {
  const t = useSite();
  const [busy, begin] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <>
      <button
        type="button" className={className} disabled={busy} aria-busy={busy}
        onClick={() => {
          setFailed(false);
          begin(async () => setFailed(Boolean((await openDemo(fresh))?.problem)));
        }}
      >
        {children}
      </button>
      {busy && <span className="small" role="status">{t("demo.opening")}</span>}
      {failed && <span className="problem" role="alert">{t("demo.failed")}</span>}
    </>
  );
}
