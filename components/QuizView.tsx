"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { deleteQuiz, setQuizOpen } from "@/app/actions";
import { fill, pick, useLang } from "@/lib/i18n";
import { useSite } from "@/lib/site-text";
import type { quizLabels } from "@/lib/labels";
import type { Item } from "@/lib/types";
import studentEn from "@/messages/student.en.json";
import studentId from "@/messages/student.id.json";
import { Ask } from "./Ask";
import { NumberLine } from "./NumberLine";

type Props = {
  classId: string; className: string; quizId: string; code: string; isOpen: boolean;
  labels: ReturnType<typeof quizLabels>; questions: Item[];
};

export function QuizView({ classId, className, quizId, code, isOpen, labels, questions }: Props) {
  const t = useSite();
  const { lang } = useLang();
  const [busy, start] = useTransition();
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => setOrigin(window.location.origin), []);

  const link = `${origin}/q/${code}`;

  async function copy() {
    input.current?.select();
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      document.execCommand("copy");
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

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
        <div className="row">
          <input ref={input} className="inline-input" readOnly value={origin ? link : ""} aria-label={t("quiz.link")} onFocus={(e) => e.target.select()} />
          <button type="button" className="btn" onClick={copy} aria-live="polite">{t(copied ? "quiz.copied" : "quiz.copy")}</button>
          <a className="btn light" href={`/q/${code}`} target="_blank" rel="noreferrer">{t("quiz.preview")}</a>
        </div>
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
                {q.figure && <NumberLine figure={q.figure} label={fill((lang === "en" ? studentEn : studentId).figure, q.figure)} />}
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
