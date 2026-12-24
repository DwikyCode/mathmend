"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteQuiz, setQuizOpen } from "@/app/actions";
import { pick, useLang } from "@/lib/i18n";
import { useSite } from "@/lib/site-text";
import type { quizLabels } from "@/lib/labels";
import type { Item } from "@/lib/types";
import { Ask } from "./Ask";
import { QuestionKey } from "./QuestionKey";
import { ShareLink } from "./ShareLink";

type Props = {
  classId: string; className: string; quizId: string; code: string; isOpen: boolean;
  labels: ReturnType<typeof quizLabels>; questions: Item[];
};

/** Halaman setelah kuis dibuat: satu tombol utama untuk menyalin link. Soal dan kuncinya tertutup. */
export function QuizView({ classId, className, quizId, code, isOpen, labels, questions }: Props) {
  const t = useSite();
  const { lang } = useLang();
  const [busy, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const setOpen = (open: boolean) => start(async () => setFailed(Boolean((await setQuizOpen(classId, quizId, open)).problem)));

  return (
    <div className="rise">
      <Link href={`/classes/${classId}`} className="crumb">← {className}</Link>
      <div className="head">
        <div>
          <h1>{pick(labels, "title", lang)}</h1>
          <p className="muted">{labels.skills.map((s) => pick(s, "short", lang)).join(", ")}</p>
        </div>
      </div>

      <section className="share">
        {isOpen && <h2>{t("quiz.link")}</h2>}
        <p>{t(isOpen ? "quiz.linkText" : "quiz.closedText")}</p>
        {isOpen ? (
          <>
            <ShareLink path={`/q/${code}`} label={t("quiz.link")} copyLabel="quiz.copy" />
            <p className="muted small">{t("quiz.once")} {t("quiz.tip")}</p>
          </>
        ) : (
          <div className="row"><button type="button" className="btn" disabled={busy} onClick={() => setOpen(true)}>{t("quiz.reopen")}</button></div>
        )}
        {failed && <p className="problem" role="alert">{t("errors.server")}</p>}
      </section>

      <details className="fold key-fold">
        <summary>{t("quiz.questions")}</summary>
        {questions.some((q) => q.status !== "human_reviewed") && <p className="muted small">{t("quiz.unreviewed")}</p>}
        <ol className="qlist">
          {questions.map((q, n) => {
            const skill = labels.skills.find((s) => s.id === q.skill);
            return <QuestionKey key={q.id} q={q} number={n + 1} topic={skill && pick(skill, "short", lang)} />;
          })}
        </ol>
      </details>
      <div className="row quiet">
        {isOpen && <button type="button" className="link" disabled={busy} onClick={() => setOpen(false)}>{t("quiz.close")}</button>}
        <Ask label="quiz.delete" ask="quiz.deleteAsk" yes="quiz.deleteYes" run={() => deleteQuiz(classId, quizId)} />
      </div>
    </div>
  );
}
