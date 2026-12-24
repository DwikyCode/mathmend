"use client";

import { useEffect, useRef, useState } from "react";
import { useSite, type SiteKey } from "@/lib/site-text";

/** Link untuk siswa: bisa disalin, atau dibuka seperti siswa melihatnya. */
export function ShareLink({ path, label, copyLabel }: { path: string; label: string; copyLabel: SiteKey }) {
  const t = useSite();
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => setOrigin(window.location.origin), []);

  async function copy() {
    input.current?.select();
    try {
      await navigator.clipboard.writeText(origin + path);
    } catch {
      document.execCommand("copy");
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="row">
      <input ref={input} className="inline-input" readOnly value={origin && origin + path} aria-label={label} onFocus={(e) => e.target.select()} />
      <button type="button" className="btn" onClick={copy} aria-live="polite">{t(copied ? "quiz.copied" : copyLabel)}</button>
      <a className="btn light" href={path} target="_blank" rel="noreferrer">{t("quiz.preview")}</a>
    </div>
  );
}
