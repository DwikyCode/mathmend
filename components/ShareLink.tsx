"use client";

import { useEffect, useState } from "react";
import type { SiteKey } from "@/lib/site-text";
import { CopyButton } from "./CopyButton";

/** Link untuk siswa yang bisa dibaca, dengan tombol salin di dalam kotaknya. `main`: menyalinnya adalah tindakan utama. */
export function ShareLink({ path, label, main, copy = "quiz.copy" }: { path: string; label: string; main: boolean; copy?: SiteKey }) {
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  return (
    <div className="share-link">
      <input className="inline-input" readOnly value={origin && origin + path} aria-label={label} onFocus={(e) => e.target.select()} />
      <CopyButton path={path} label={copy} className={main ? "copy-icon main" : "copy-icon"} icon />
    </div>
  );
}
