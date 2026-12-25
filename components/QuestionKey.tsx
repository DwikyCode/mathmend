"use client";

import { fill, pick, useLang } from "@/lib/i18n";
import { useSite } from "@/lib/site-text";
import type { Item } from "@/lib/types";
import { NumberLine } from "./NumberLine";
import { Boxed, Lines, studentDicts } from "./SheetBody";

/** Satu soal dengan jawabannya langsung terlihat, hanya untuk guru. Cara mengerjakannya dibuka kalau perlu. */
export function QuestionKey({ q, number, topic }: { q: Item; number: number; topic?: string }) {
  const t = useSite();
  const { lang } = useLang();
  const correct = q.options?.find((o) => o.id === q.answer);
  return (
    <li>
      {topic && <span className="muted small">{topic}</span>}
      <p><b>{number}. <Boxed text={pick(q, "text", lang)} fill={correct && pick(correct, "text", lang)} /></b></p>
      {q.figure && <NumberLine figure={q.figure} label={fill(studentDicts[lang].figure, q.figure)} />}
      <ul className="opts">
        {q.options?.map((o) => (
          <li key={o.id} className={o.id === q.answer ? "key" : undefined}>
            {o.id.toUpperCase()}. {pick(o, "text", lang)}{o.id === q.answer && <span className="small"> ✓ {t("quiz.answer")}</span>}
          </li>
        ))}
      </ul>
      <details className="fold">
        <summary>{t("quiz.how")}</summary>
        {q.solution_steps?.map((s) => <p key={s.expr}><Lines text={pick(s, "text", lang)} /></p>)}
      </details>
    </li>
  );
}
