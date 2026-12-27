"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { openDemo } from "@/app/actions";
import { useSite } from "@/lib/site-text";

/** Setelah selama ini, pengunjung diberi tahu bahwa demonya masih disiapkan. */
const LONG = 5_000;

/**
 * Membuka kelas demo milik pengunjung ini, atau membuat salinan baru (`fresh`).
 * Berupa formulir supaya tetap bekerja kalau ditekan sebelum halamannya siap, misalnya di internet lambat.
 */
export function DemoButton({ fresh = false, className = "btn", children }: { fresh?: boolean; className?: string; children: ReactNode }) {
  const t = useSite();
  const [result, open, busy] = useActionState(openDemo, {});
  const [long, setLong] = useState(false);
  useEffect(() => {
    setLong(false);
    if (!busy) return;
    const timer = setTimeout(() => setLong(true), LONG);
    return () => clearTimeout(timer);
  }, [busy]);
  return (
    <form action={open} className="demo-form">
      {fresh && <input type="hidden" name="fresh" value="1" />}
      <button className={className} disabled={busy} aria-busy={busy}>{children}</button>
      {/* Keadaannya melayang di bawah tombol, jadi tombol dan isi di sekitarnya tidak pernah bergeser. */}
      {busy && <span className={long ? "demo-state" : "demo-state quiet"} role="status">{t(long ? "demo.long" : "demo.opening")}</span>}
      {!busy && result.problem && <span className="demo-state problem" role="alert">{t("demo.failed")}</span>}
    </form>
  );
}
