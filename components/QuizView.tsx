"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteQuiz, setQuizOpen } from "@/app/actions";
import { fill, pick, useLang } from "@/lib/i18n";
import { useSite } from "@/lib/site-text";
import type { quizLabels } from "@/lib/labels";
import type { Item } from "@/lib/types";
import { Ask } from "./Ask";
import { NumberLine } from "./NumberLine";
import { studentDicts } from "./SheetBody";
import { ShareLink } from "./ShareLink";

type Props = {
  classId: string; className: string; quizId: string; code: string; isOpen: boolean;
  labels: ReturnType<typeof quizLabels>; questions: Item[];
};

export function QuizView({ classId, className, quizId, code, isOpen, labels, questions }: Props) {
  const t = useSite();
  const { lang } = useLang();
  const [busy, start] = useTransition();
  const [failed, setFailed] = useState(false);

  return (
    <div className="rise">
      <Link href={`/classes/${classId}`} className="crumb">← {className}</Link>
      <div className="head">
        <div>
          <h1>{pick(labels, "title", lang)}</h1>
          <p className="muted">{labels.skills.map((s) => pick(s, "name", lang)).join("; ")}</p>
        </div>
        <button
          type="button" className="btn light" disabled={busy}
          onClick={() => start(async () => setFailed(Boolean((await setQuizOpen(classId, quizId, !isOpen)).problem)))}
        >
          {t(isOpen ? "quiz.close" : "quiz.reopen")}
        </button>
      </div>
      {failed && <p className="problem" role="alert">{t("errors.server")}</p>}

      <section className="share">
        <h2>{t("quiz.link")}</h2>
        <p>{t(isOpen ? "quiz.linkText" : "quiz.closedText")}</p>
        <ShareLink path={`/q/${code}`} label={t("quiz.link")} />
        <p className="muted small">{t("quiz.tip")}</p>
      </section>

      <section className="section">
        <h2>{t("quiz.questions")}</h2>
        {questions.some((q) => q.status !== "human_reviewed") && <p className="hint" style={{ margin: "12px 0" }}>{t("quiz.unreviewed")}</p>}
        <ol className="qlist">
          {questions.map((q, n) => {
            const skill = labels.skills.find((s) => s.id === q.skill);
            const answer = q.options?.find((o) => o.id === q.answer);
            return (
              <li key={q.id}>
                {skill && <span className="muted small">{pick(skill, "name", lang)}</span>}
                <p><b>{n + 1}. {pick(q, "text", lang)}</b></p>
                {q.figure && <NumberLine figure={q.figure} label={fill(studentDicts[lang].figure, q.figure)} />}
                <ul className="opts">{q.options?.map((o) => <li key={o.id}>{o.id.toUpperCase()}. {pick(o, "text", lang)}</li>)}</ul>
                <details>
                  <summary>{t("quiz.how")}</summary>
                  {q.solution_steps?.map((s) => <p key={s.expr}>{pick(s, "text", lang)}</p>)}
                  {answer && <p><b>{t("quiz.answer")}: {answer.id.toUpperCase()}. {pick(answer, "text", lang)}</b></p>}
                </details>
              </li>
            );
          })}
        </ol>
      </section>
      <div className="section"><Ask label="quiz.delete" ask="quiz.deleteAsk" yes="quiz.deleteYes" run={() => deleteQuiz(classId, quizId)} className="btn light" /></div>
    </div>
  );
}
