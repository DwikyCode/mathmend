"use client";

import { useState, useTransition } from "react";
import { saveMapStatus, saveMark, type ReviewResult } from "@/app/(site)/review/actions";
import { LangProvider, pick, useDict, useLang } from "@/lib/i18n";
import type { Mark } from "@/lib/review";
import type { Chapter, Item, Lang, Skill } from "@/lib/types";
import en from "@/messages/review.en.json";
import id from "@/messages/review.id.json";
import { QuestionKey } from "./QuestionKey";
import { SheetBody, useBlockTitle } from "./SheetBody";

export type ReviewChapter = { chapter: Chapter; skills: { skill: Skill; items: Item[] }[] };
type Key = keyof typeof en;
const dicts = { en, id };
const useReview = () => useDict<Key>(dicts);
const STATUSES = ["auto_passed", "needs_fix", "human_reviewed"] as const satisfies readonly Mark[];
const TONE = { auto_passed: "monitor", unchecked: "monitor", needs_fix: "help", human_reviewed: "ready" } as const;

function Bridge({ item }: { item: Item }) {
  const { lang } = useLang();
  const title = useBlockTitle();
  return (
    <div className="review-sheet">
      <p className="muted">{pick(item, "text", lang)}</p>
      {item.blocks?.map((b, i) => <section key={i}><h4>{title(b)}</h4><SheetBody block={b} answer /></section>)}
    </div>
  );
}

/** Satu butir dalam satu bahasa, apa pun bahasa yang dipilih di atas. */
function Side({ item, lang, name }: { item: Item; lang: Lang; name: string }) {
  return (
    <div lang={lang}>
      <p className="muted small">{name}</p>
      <LangProvider initial={lang}>
        {item.type === "bridge" ? <Bridge item={item} /> : <ol className="qlist"><QuestionKey q={item} number={item.order ?? 1} open /></ol>}
      </LangProvider>
    </div>
  );
}

function ItemCard({ item }: { item: Item }) {
  const t = useReview();
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState(item.review_note ?? "");
  const [problem, setProblem] = useState<ReviewResult["problem"]>();
  const [busy, begin] = useTransition();
  const mark = (to: Mark, text?: string) =>
    begin(async () => {
      const r = await saveMark(item.id, to, text).catch((): ReviewResult => ({ problem: "failed" }));
      setProblem(r.problem);
      if (!r.problem) setWriting(false);
    });
  const marked = item.status === "human_reviewed" || Boolean(item.review_note);
  return (
    <li className="review-item">
      <div className="row">
        <h4>{t(item.type, { n: item.order ?? 1 })}</h4>
        <span className={`level ${TONE[item.status]}`}>{t(item.status)}</span>
        <code className="muted small">{item.id}</code>
      </div>
      {item.review_note && <p className="hint">{item.review_note}</p>}
      <div className="review-sides">
        <Side item={item} lang="id" name="Bahasa Indonesia" />
        <Side item={item} lang="en" name="English" />
      </div>
      {writing ? (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); mark("needs_fix", note); }}>
          <label className="field"><b>{t("note")}</b><textarea rows={3} maxLength={600} autoFocus value={note} onChange={(e) => setNote(e.target.value)} style={{ minHeight: 90 }} /></label>
          <div className="row">
            <button className="btn" disabled={busy}>{t(busy ? "saving" : "save")}</button>
            <button type="button" className="btn light" onClick={() => setWriting(false)}>{t("cancel")}</button>
          </div>
        </form>
      ) : (
        <div className="row">
          {item.status !== "human_reviewed" && <button type="button" className="btn" disabled={busy} onClick={() => mark("human_reviewed")}>{t("okay")}</button>}
          <button type="button" className="btn light" disabled={busy} onClick={() => setWriting(true)}>{t("fix")}</button>
          {marked && <button type="button" className="link" disabled={busy} onClick={() => mark("auto_passed")}>{t("undo")}</button>}
        </div>
      )}
      {problem && <p className="problem" role="alert">{t(problem === "note" ? "errorNote" : "errorFailed")}</p>}
    </li>
  );
}

function TopicList({ chapter, skills }: ReviewChapter) {
  const t = useReview();
  const { lang } = useLang();
  const [busy, begin] = useTransition();
  const [failed, setFailed] = useState(false);
  const approved = chapter.map_status === "approved";
  return (
    <div className="share">
      <div className="row"><h3>{t("list")}</h3><span className={`level ${approved ? "ready" : "monitor"}`}>{t(approved ? "listApproved" : "listDraft")}</span></div>
      <ol className="review-topics">{skills.map(({ skill, items }) => <li key={skill.id}>{pick(skill, "name", lang)}{items.length === 0 && <span className="muted"> ({t("noItems")})</span>}</li>)}</ol>
      <div className="row">
        <button type="button" className={approved ? "link" : "btn light"} disabled={busy} onClick={() => begin(async () => setFailed(Boolean((await saveMapStatus(chapter.id, !approved)).problem)))}>{t(approved ? "unapprove" : "approve")}</button>
      </div>
      {failed && <p className="problem" role="alert">{t("errorFailed")}</p>}
    </div>
  );
}

export function Review({ chapters }: { chapters: ReviewChapter[] }) {
  const t = useReview();
  const { lang } = useLang();
  const count = (c: ReviewChapter) => c.skills.reduce((n, s) => n + s.items.length, 0);
  const [open, setOpen] = useState(chapters.find((c) => count(c) > 0)?.chapter.id);
  const [status, setStatus] = useState<Mark | null>(null);
  const items = chapters.flatMap((c) => c.skills.flatMap((s) => s.items));
  const here = chapters.find((c) => c.chapter.id === open) ?? chapters[0];
  const inChapter = here.skills.flatMap((s) => s.items);
  const shown = here.skills.map((s) => ({ ...s, items: s.items.filter((i) => !status || i.status === status) })).filter((s) => s.items.length);
  return (
    <div className="rise">
      <div className="head"><div><h1>{t("title")}</h1><p className="muted">{t("progress", { n: items.filter((i) => i.status === "human_reviewed").length, total: items.length })}</p></div></div>
      <p>{t("intro")}</p>
      <p className="hint" style={{ margin: "12px 0 20px" }}>{t("criteria")} {t("fixInfo")}</p>
      <div className="chips">
        {chapters.map((c) => (
          <button key={c.chapter.id} type="button" className="chip" aria-pressed={c.chapter.id === here.chapter.id} onClick={() => setOpen(c.chapter.id)}>
            {t("chapter", { n: c.chapter.number, title: pick(c.chapter, "title", lang) })}{count(c) === 0 && <span className="muted">({t("noItems").toLowerCase()})</span>}
          </button>
        ))}
      </div>
      <TopicList {...here} />
      {inChapter.length > 0 && (
        <div className="chips" style={{ marginTop: 20 }}>
          <span className="muted">{t("show")}:</span>
          <button type="button" className="chip" aria-pressed={status === null} onClick={() => setStatus(null)}>{t("all")} ({inChapter.length})</button>
          {STATUSES.map((s) => <button key={s} type="button" className="chip" aria-pressed={status === s} onClick={() => setStatus(s)}>{t(s)} ({inChapter.filter((i) => i.status === s).length})</button>)}
        </div>
      )}
      {inChapter.length > 0 && shown.length === 0 && <p className="muted">{t("none")}</p>}
      {shown.map(({ skill, items: list }) => (
        <section key={skill.id} className="section">
          <h2>{pick(skill, "name", lang)}</h2>
          <ul>{list.map((i) => <ItemCard key={`${i.id} ${i.status}`} item={i} />)}</ul>
        </section>
      ))}
    </div>
  );
}
