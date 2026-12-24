"use client";

import { useEffect, useState } from "react";
import { useSite, type SiteKey } from "@/lib/site-text";
import { CopyButton } from "./CopyButton";

/** Link untuk siswa: bisa disalin, atau dibuka seperti siswa melihatnya. */
export function ShareLink({ path, label, copyLabel }: { path: string; label: string; copyLabel: SiteKey }) {
  const t = useSite();
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  return (
    <div className="row">
      <input className="inline-input" readOnly value={origin && origin + path} aria-label={label} onFocus={(e) => e.target.select()} />
      <CopyButton path={path} label={copyLabel} />
      <a className="btn light" href={path} target="_blank" rel="noreferrer">{t("quiz.preview")}</a>
    </div>
  );
}
