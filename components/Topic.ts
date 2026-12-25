"use client";

import { pick, useLang } from "@/lib/i18n";
import type { quizLabels } from "@/lib/labels";

/** Nama materi yang pendek, untuk judul atau di tengah kalimat. */
export function useTopic(labels: ReturnType<typeof quizLabels>) {
  const { lang } = useLang();
  return (id: string, inSentence = false) => {
    const skill = labels.skills.find((s) => s.id === id);
    const name = skill ? pick(skill, "short", lang) : id;
    return inSentence ? name.charAt(0).toLowerCase() + name.slice(1) : name;
  };
}
