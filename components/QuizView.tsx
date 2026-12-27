"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { deleteQuiz, setQuizOpen } from "@/app/actions";
import { pick, useLang } from "@/lib/i18n";
import type { quizLabels } from "@/lib/labels";
import { stepPath } from "@/lib/next-action";
import type { Progress } from "@/lib/results";
import { useSite } from "@/lib/site-text";
import type { Item } from "@/lib/types";
import { Ask } from "./Ask";
import { Live } from "./Live";
import { Menu } from "./Menu";
import { QuestionKey } from "./QuestionKey";
import { ShareLink } from "./ShareLink";

type Props = {
  classId: string; quizId: string; code: string; isOpen: boolean; finished: number; total: number;
  /** Sudah cukup siswa yang selesai untuk melihat hasil kelas. */
  enough: boolean;
  /** Siswa yang selesai, sedang mengerjakan, dan belum membuka. */
  counts: Progress;
  /** Sidik keadaan kuis ini, untuk status langsung. */
  stamp: string;
  labels: ReturnType<typeof quizLabels>;
  /** Semua versi soal untuk setiap nomor, versi A di depan. */
  numbers: Item[][];
};

/** Langkah 1: menyalin link kuis, lalu melihat hasil setelah cukup siswa selesai. Soal dan kuncinya tertutup. */
export function QuizView({ classId, quizId, code, isOpen, finished, total, enough, counts, stamp, labels, numbers }: Props) {
  const t = useSite();
  const { lang } = useLang();
  const [busy, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const setOpen = (open: boolean) => start(async () => setFailed(Boolean((await setQuizOpen(classId, quizId, open)).problem)));
  // Tombol utamanya menyalin link sampai cukup siswa selesai; sesudah itu, melihat hasil.
  const done = enough || (!isOpen && finished > 0);
  const n = { n: finished, total };
  // Selama kuisnya dibuka, menyalin link ada di kotak link-nya, jadi di sini tinggal melihatnya seperti siswa.
  const link = isOpen
    ? <a key="link" href={`/q/${code}`} className="btn soft">{t("quiz.preview")}</a>
    : <button key="link" type="button" className={done ? "btn light" : "btn"} disabled={busy} onClick={() => setOpen(true)}>{t("quiz.reopen")}</button>;
  const next = <Link key="next" href={stepPath(classId, quizId, 2)} className={done || isOpen ? "btn" : "btn light"}>{t("next.results")}</Link>;

  return (
    <div className="rise">
      <section className="verdict">
        <div className="verdict-text">
          <h1>{enough ? t("share.enough", n) : finished ? t("results.few", n) : t("share.title")}</h1>
          <p>{t(!isOpen ? "quiz.closedText" : enough ? "share.enoughText" : finished ? "share.fewText" : "quiz.linkText")}</p>
          {/* Jumlah yang selesai sudah ada di judulnya. */}
          <Live classId={classId} quizId={quizId} stamp={stamp} quiz={finished < total ? { ...counts, finished: 0 } : null} practice={null} />
          {isOpen && <ShareLink path={`/q/${code}`} label={t("share.title")} main={!done} />}
          {failed && <p className="problem" role="alert">{t("errors.server")}</p>}
        </div>
        <div className="verdict-act">{done || isOpen ? [next, link] : [link, next]}</div>
        <p className="verdict-foot muted small"><b>{t("nq.step2")}:</b> {labels.skills.map((s, i) => (i ? pick(s, "short", lang).toLowerCase() : pick(s, "short", lang))).join(", ")}. {!done && isOpen && `${t("quiz.once")} ${t("quiz.tip")}`}</p>
      </section>

      <details className="fold key-fold">
        <summary>{t("quiz.questions")}</summary>
        {numbers.some((versions) => versions.length > 1) && (
          <div className="versions">
            <p>{t("quiz.versions")}</p>
            <div className="lang">
              {["A", "B"].map((v, n) => <button key={v} type="button" aria-pressed={version === n} onClick={() => setVersion(n)}>{t("quiz.version", { v })}</button>)}
            </div>
          </div>
        )}
        {numbers.flat().some((q) => q.status !== "human_reviewed") && <p className="muted small">{t("quiz.unreviewed")}</p>}
        <ol className="qlist">
          {numbers.map((versions, n) => {
            const q = versions[version] ?? versions[0];
            const skill = labels.skills.find((s) => s.id === q.skill);
            return <QuestionKey key={q.id} q={q} number={n + 1} topic={skill && pick(skill, "short", lang)} />;
          })}
        </ol>
      </details>
      <div className="row quiet">
        <Link href={`${stepPath(classId, quizId, 2)}/print`} className="link">{t("print.title")}</Link>
        {total > 0 && <Link href={`${stepPath(classId, quizId, 2)}/paper`} className="link">{t("paper.title")}</Link>}
        <Menu className="more" label={t("more")}>
          {isOpen && <button type="button" className="link" disabled={busy} onClick={(e) => { e.currentTarget.closest("details")!.open = false; setOpen(false); }}>{t("quiz.close")}</button>}
          <Ask label="quiz.delete" ask="quiz.deleteAsk" yes="quiz.deleteYes" run={() => deleteQuiz(classId, quizId)} />
        </Menu>
      </div>
    </div>
  );
}
