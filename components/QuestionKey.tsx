"use client";

import { fill, pick, useLang } from "@/lib/i18n";
import { useSite } from "@/lib/site-text";
import type { Item } from "@/lib/types";
import { NumberLine } from "./NumberLine";
import { studentDicts } from "./SheetBody";

/** Satu soal beserta kunci dan cara mengerjakannya, hanya untuk guru. */
export function QuestionKey({ q, number, topic, open = false }: { q: Item; number: number; topic?: string; open?: boolean }) {
  const t = useSite();
  const { lang } = useLang();
  const answer = q.options?.find((o) => o.id === q.answer);
  return (
    <li>
      {topic && <span className="muted small">{topic}</span>}
      <p><b>{number}. {pick(q, "text", lang)}</b></p>
      {q.figure && <NumberLine figure={q.figure} label={fill(studentDicts[lang].figure, q.figure)} />}
      <ul className="opts">{q.options?.map((o) => <li key={o.id}>{o.id.toUpperCase()}. {pick(o, "text", lang)}</li>)}</ul>
      <details open={open}>
        <summary>{t("quiz.how")}</summary>
        {q.solution_steps?.map((s) => <p key={s.expr}>{pick(s, "text", lang)}</p>)}
        {answer && <p><b>{t("quiz.answer")}: {answer.id.toUpperCase()}. {pick(answer, "text", lang)}</b></p>}
      </details>
    </li>
  );
}
