"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { saveSheet, setBridgeOpen } from "@/app/actions";
import { pick, useLang } from "@/lib/i18n";
import type { quizLabels } from "@/lib/labels";
import type { ClassResult, ResultRow } from "@/lib/results";
import type { QuizSheet } from "@/lib/sheets";
import { useSite } from "@/lib/site-text";
import { Ask } from "./Ask";
import { QuestionKey } from "./QuestionKey";
import { SheetBody, useBlockTitle } from "./SheetBody";
import { SheetEditor } from "./SheetEditor";
import { ShareLink } from "./ShareLink";

type Ids = { classId: string; quizId: string };
type Props = Ids & {
  className: string; code: string; isOpen: boolean;
  labels: ReturnType<typeof quizLabels>; result: ClassResult; sheets: QuizSheet[];
};

const names = (rows: ResultRow[]) => rows.map((r) => r.name).join(", ");

function SheetCard({ classId, quizId, title, item, isStart, rows }: Ids & { title: string; item: QuizSheet; isStart: boolean; rows: ResultRow[] }) {
  const t = useSite();
  const { lang } = useLang();
  const blockTitle = useBlockTitle();
  const [mode, setMode] = useState<"closed" | "read" | "edit">("closed");
  return (
    <li className="sheet-card">
      <div className="head">
        <div>
          <h3>{title}{isStart && <mark>{t("results.start")}</mark>}{item.edited && <span className="tag">{t("bridge.edited")}</span>}</h3>
          <p className="muted">{rows.length ? t("bridge.for", { n: rows.length, names: names(rows) }) : t("bridge.forNone")}</p>
        </div>
        {mode !== "edit" && (
          <div className="row head-actions">
            <button type="button" className="btn light" aria-expanded={mode === "read"} onClick={() => setMode(mode === "read" ? "closed" : "read")}>{t(mode === "read" ? "bridge.hide" : "bridge.view")}</button>
            <button type="button" className="btn light" onClick={() => setMode("edit")}>{t("bridge.edit")}</button>
          </div>
        )}
      </div>
      {mode === "read" && (
        <div className="sheet-read rise">
          <p className="muted">{pick(item.sheet, "text", lang)}</p>
          {item.sheet.blocks.map((b, i) => <section key={i}><h4>{blockTitle(b)}</h4><SheetBody block={b} answer /></section>)}
          <section>
            <h4>{t("bridge.checks")}</h4>
            <p className="muted">{t("bridge.checksText")}</p>
            <ol className="qlist">{item.checks.map((q, n) => <QuestionKey key={q.id} q={q} number={n + 1} />)}</ol>
          </section>
        </div>
      )}
      {mode === "edit" && <SheetEditor classId={classId} quizId={quizId} skill={item.skill} sheet={item.sheet} onClose={() => setMode("read")} />}
      {item.edited && mode === "read" && (
        <Ask label="bridge.restore" ask="bridge.restoreAsk" yes="bridge.restoreYes" className="link" run={() => saveSheet(classId, quizId, item.skill, null)} />
      )}
    </li>
  );
}

export function Bridges({ classId, className, quizId, code, isOpen, labels, result, sheets }: Props) {
  const t = useSite();
  const { lang } = useLang();
  const [busy, begin] = useTransition();
  const [failed, setFailed] = useState(false);
  const share = (open: boolean) => begin(async () => setFailed(Boolean((await setBridgeOpen(classId, quizId, open)).problem)));
  const { rows, start } = result;
  const ready = rows.filter((r) => !r.sheet && (r.step.outcome ?? r.result?.level) === "ready");
  const teacher = rows.filter((r) => !r.sheet && r.step.outcome === "teacher");
  // Titik mulai kelas di atas (yang terendah dulu), lalu urutan di kuis.
  const place = (skill: string) => (start.includes(skill) ? start.indexOf(skill) : start.length);
  const ordered = [...sheets].sort((a, b) => place(a.skill) - place(b.skill));

  return (
    <div className="rise">
      <Link href={`/classes/${classId}`} className="crumb">← {className}</Link>
      <div className="head">
        <div>
          <h1>{pick(labels, "title", lang)}</h1>
          <p className="muted">{t("bridge.intro")}</p>
        </div>
      </div>
      <section className="share">
        <h2>{t("bridge.shareTitle")}</h2>
        <p>{t(isOpen ? "bridge.openText" : "bridge.closedText")}</p>
        {isOpen && <ShareLink path={`/b/${code}`} label={t("bridge.shareTitle")} copyLabel="bridge.copy" />}
        {failed && <p className="problem" role="alert">{t("errors.server")}</p>}
        <div className="row"><button type="button" className={isOpen ? "link" : "btn"} disabled={busy} onClick={() => share(!isOpen)}>{t(isOpen ? "bridge.close" : "bridge.open")}</button></div>
      </section>
      <section className="section">
        <h2>{t("bridge.sheets")}</h2>
        {sheets.some((s) => !s.reviewed) && <p className="hint" style={{ margin: "12px 0" }}>{t("bridge.unreviewed")}</p>}
        <ul>
          {ordered.map((s) => {
            const skill = labels.skills.find((x) => x.id === s.skill);
            return (
              <SheetCard
                key={s.skill} classId={classId} quizId={quizId} item={s} isStart={start.includes(s.skill)}
                title={skill ? pick(skill, "name", lang) : s.skill} rows={rows.filter((r) => r.sheet === s.skill)}
              />
            );
          })}
        </ul>
        {teacher.length > 0 && <p className="muted section-note">{t("bridge.teacher", { names: names(teacher) })}</p>}
        {ready.length > 0 && <p className="muted section-note">{t("bridge.ready", { names: names(ready) })}</p>}
      </section>
    </div>
  );
}
