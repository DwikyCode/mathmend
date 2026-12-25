"use client";

import { useEffect, useState } from "react";
import { useSite } from "@/lib/site-text";

/** Link untuk siswa yang bisa dibaca dan disalin sendiri, dengan tautan untuk mencobanya. */
export function ShareLink({ path, label }: { path: string; label: string }) {
  const t = useSite();
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  return (
    <div className="row share-link">
      <input className="inline-input" readOnly value={origin && origin + path} aria-label={label} onFocus={(e) => e.target.select()} />
      <a className="link" href={path} target="_blank" rel="noreferrer">{t("quiz.preview")}</a>
    </div>
  );
}
