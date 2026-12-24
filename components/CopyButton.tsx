"use client";

import { useState } from "react";
import { useSite, type SiteKey } from "@/lib/site-text";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Tanpa https, misalnya lewat alamat Wi-Fi di laptop, cara di atas tidak tersedia.
    const box = document.createElement("textarea");
    box.value = text;
    box.style.cssText = "position:fixed;opacity:0";
    document.body.append(box);
    box.select();
    const done = document.execCommand("copy");
    box.remove();
    return done;
  }
}

type Props = { path: string; label: SiteKey; className?: string; /** Nama kelas atau bab, untuk pembaca layar. */ name?: string };

/** Menyalin link untuk siswa. Kalau browser menolak, link-nya ditampilkan supaya bisa disalin sendiri. */
export function CopyButton({ path, label, className = "btn", name }: Props) {
  const t = useSite();
  const [copied, setCopied] = useState(false);
  const text = t(copied ? "quiz.copied" : label);

  async function copy() {
    const link = window.location.origin + path;
    if (!(await copyText(link))) return void window.prompt(t(label), link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return <button type="button" className={className} onClick={copy} aria-live="polite" aria-label={name && `${text}: ${name}`}>{text}</button>;
}
