"use client";

import { useLang } from "@/lib/i18n";

export function LangToggle({ label }: { label: string }) {
  const { lang, setLang } = useLang();
  return (
    <div className="lang" role="group" aria-label={label}>
      <button type="button" lang="en" aria-pressed={lang === "en"} onClick={() => setLang("en")} title="English">
        EN
      </button>
      <button type="button" lang="id" aria-pressed={lang === "id"} onClick={() => setLang("id")} title="Bahasa Indonesia">
        ID
      </button>
    </div>
  );
}
