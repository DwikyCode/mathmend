"use client";

import { useActionState, type ReactNode } from "react";
import { openDemo } from "@/app/actions";
import { useSite } from "@/lib/site-text";

/**
 * Membuka kelas demo milik pengunjung ini, atau membuat salinan baru (`fresh`).
 * Berupa formulir supaya tetap bekerja kalau ditekan sebelum halamannya siap, misalnya di internet lambat.
 */
export function DemoButton({ fresh = false, className = "btn", children }: { fresh?: boolean; className?: string; children: ReactNode }) {
  const t = useSite();
  const [result, open, busy] = useActionState(openDemo, {});
  return (
    <form action={open} className="demo-form">
      {fresh && <input type="hidden" name="fresh" value="1" />}
      <button className={className} disabled={busy} aria-busy={busy}>{children}</button>
      {busy && <span className="small" role="status">{t("demo.opening")}</span>}
      {!busy && result.problem && <span className="problem" role="alert">{t("demo.failed")}</span>}
    </form>
  );
}
