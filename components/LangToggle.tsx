"use client";

import { useLang } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

export function LangToggle({ label, onChange }: { label: string; onChange?: () => void }) {
  const { lang, setLang } = useLang();
  const choose = (l: Lang) => {
    setLang(l);
    onChange?.();
  };
  return (
    <div className="lang" role="group" aria-label={label}>
      <button type="button" lang="en" aria-pressed={lang === "en"} onClick={() => choose("en")} title="English">
        EN
      </button>
      <button type="button" lang="id" aria-pressed={lang === "id"} onClick={() => choose("id")} title="Bahasa Indonesia">
        ID
      </button>
    </div>
  );
}
