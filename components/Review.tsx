"use client";

import { useEffect, useRef, useState, useTransition, type RefObject } from "react";
import { saveMapStatus, saveMark, type ReviewResult } from "@/app/(site)/review/actions";
import { holdMath, pick, useDict, useLang } from "@/lib/i18n";
import type { Mark } from "@/lib/review";
import type { Chapter, Item, Skill } from "@/lib/types";
import en from "@/messages/review.en.json";
import id from "@/messages/review.id.json";
import { FigureView } from "./FigureView";
import { Fractions } from "./Fractions";
import { Lines, SheetBody, useBlockTitle } from "./SheetBody";

export type ReviewChapter = { chapter: Chapter; skills: { skill: Skill; items: Item[] }[] };
type Key = keyof typeof en;
const dicts = { en, id };
const useReview = () => useDict<Key>(dicts);

/** Nomor butir seperti yang tertulis di layar, misalnya 2 atau 2B untuk versi B. */
const numberOf = (item: Item) => `${item.order ?? 1}${item.version ?? ""}`;

/** Satu layar: daftar materi dasar sebuah bab, atau satu butir isi. */
type Step = { id: string; chapter: Chapter; skills: Skill[]; /** Materi yang belum punya soal. */ empty?: string[]; item?: Item; done: boolean };

const stepsOf = ({ chapter, skills }: ReviewChapter): Step[] => [
  { id: chapter.id, chapter, skills: skills.map((s) => s.skill), empty: skills.filter((s) => !s.items.length).map((s) => s.skill.id), done: chapter.map_status === "approved" },
  ...skills.flatMap(({ skill, items }) => items.map((item) => ({ id: item.id, chapter, skills: [skill], item, done: item.status === "human_reviewed" || item.status === "needs_fix" }))),
];

function Question({ item }: { item: Item }) {
  const t = useReview();
  const { lang } = useLang();
  return (
    <>
      <p className="review-ask"><Fractions text={holdMath(pick(item, "text", lang))} /></p>
      {item.figure && <FigureView figure={item.figure} />}
      <ul className="review-opts">
        {item.options?.map((o) => (
          <li key={o.id} className={o.id === item.answer ? "key" : undefined}>
            <span>{o.id.toUpperCase()}. <Fractions text={pick(o, "text", lang)} /></span>
            {o.id === item.answer && <b>✓ {t("key")}</b>}
          </li>
        ))}
      </ul>
      <p className="muted"><Lines text={item.solution_steps?.map((s) => pick(s, "text", lang)).join("\n") ?? ""} /></p>
    </>
  );
}

function Sheet({ item }: { item: Item }) {
  const { lang } = useLang();
  const title = useBlockTitle();
  return (
    <>
      <p className="muted">{pick(item, "text", lang)}</p>
      {item.blocks?.map((b, i) => <section key={i}><h3>{title(b)}</h3><SheetBody block={b} answer /></section>)}
    </>
  );
}

const Arrow = ({ label, to, onGo }: { label: string; to?: Step; onGo: (id: string) => void }) => (
  <button type="button" className="btn light" aria-label={label} title={label} disabled={!to} onClick={() => to && onGo(to.id)}>
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </button>
);

type CardProps = { step: Step; prev?: Step; next?: Step; heading: RefObject<HTMLHeadingElement | null>; onGo: (id: string) => void; onMarked: () => void };

function Card({ step, prev, next, heading, onGo, onMarked }: CardProps) {
  const t = useReview();
  const { lang } = useLang();
  const { item, chapter } = step;
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState(item?.review_note ?? "");
  const [problem, setProblem] = useState<ReviewResult["problem"]>();
  const [busy, begin] = useTransition();
  const save = (run: () => Promise<ReviewResult>, stay = false) =>
    begin(async () => {
      const r = await run().catch((): ReviewResult => ({ problem: "failed" }));
      setProblem(r.problem);
      if (r.problem) return;
      setWriting(false);
      if (!stay) onMarked();
    });
  const mark = (to: Mark, text?: string) => item && save(() => saveMark(item.id, to, text), to === "auto_passed");

  return (
    <article>
      <div className="review-card">
        <div>
          <p className="muted small">{item ? pick(step.skills[0], "name", lang) : t("chapter", { n: chapter.number, title: pick(chapter, "title", lang) })}</p>
          <div className="row">
            <h2 ref={heading} tabIndex={-1}>{item ? t(item.type, { n: numberOf(item) }) : t("list")}</h2>
            {step.done && <span className={`level ${item?.status === "needs_fix" ? "help" : "ready"}`}>{t(item?.status === "needs_fix" ? "fix" : item ? "okay" : "approved")}</span>}
            {step.done && <button type="button" className="link" disabled={busy} onClick={() => (item ? mark("auto_passed") : save(() => saveMapStatus(chapter.id, false), true))}>{t("undo")}</button>}
          </div>
        </div>
        {item?.review_note && !writing && <p className="hint">{item.review_note}</p>}
        {!item && <ol className="review-topics">{step.skills.map((s) => <li key={s.id}>{pick(s, "name", lang)}{step.empty?.includes(s.id) && <span className="muted small"> ({t("noItems")})</span>}</li>)}</ol>}
        {item && (item.type === "bridge" ? <Sheet item={item} /> : <Question item={item} />)}
      </div>
      <div className="review-bar">
        {problem && <p className="problem" role="alert">{t(problem === "note" ? "errorNote" : "errorFailed")}</p>}
        {writing ? (
          <form onSubmit={(e) => { e.preventDefault(); mark("needs_fix", note); }}>
            <label className="field"><b>{t("note")}</b><textarea rows={2} maxLength={600} autoFocus value={note} onChange={(e) => setNote(e.target.value)} style={{ minHeight: 76 }} /></label>
            <button type="button" className="btn light" onClick={() => setWriting(false)}>{t("cancel")}</button>
            <button className="btn" disabled={busy}>{t(busy ? "saving" : "save")}</button>
          </form>
        ) : (
          <div className="review-act">
            <Arrow label={t("prev")} to={prev} onGo={onGo} />
            {item ? (
              <>
                <button type="button" className="btn light" disabled={busy} onClick={() => setWriting(true)}>{t("fix")}</button>
                <button type="button" className="btn" disabled={busy} onClick={() => mark("human_reviewed")}>{t("okay")}</button>
              </>
            ) : (
              <button type="button" className="btn wide" disabled={busy} onClick={() => save(() => saveMapStatus(chapter.id, true))}>{t("approve")}</button>
            )}
            <Arrow label={t("next")} to={next} onGo={onGo} />
          </div>
        )}
      </div>
    </article>
  );
}

/** Satu butir per layar. Setelah ditandai, langsung pindah ke butir berikutnya yang belum ditandai. */
export function Review({ chapters }: { chapters: ReviewChapter[] }) {
  const t = useReview();
  const { lang } = useLang();
  const groups = chapters.filter((c) => c.skills.some((s) => s.items.length)).map((c) => ({ chapter: c.chapter, steps: stepsOf(c) }));
  const steps = groups.flatMap((g) => g.steps);
  const items = steps.filter((s) => s.item);
  const [at, setAt] = useState(() => steps.find((s) => !s.done)?.id ?? "end");
  const index = steps.findIndex((s) => s.id === at);
  const step = steps[index];
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(at);
  useEffect(() => {
    if (shown.current === at) return;
    shown.current = at;
    window.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
  }, [at]);

  const here = groups.find((g) => g.steps.includes(step)) ?? groups[0];
  const firstOf = (list: Step[]) => (list.find((s) => !s.done) ?? list[0]).id;
  const onMarked = () => setAt([...steps.slice(index + 1), ...steps.slice(0, index)].find((s) => !s.done)?.id ?? "end");
  const count = (status: Item["status"]) => items.filter((s) => s.item?.status === status).length;
  return (
    <div className="review rise">
      <div className="review-top">
        <h1>{t("title")}</h1>
        {groups.map((g) => (
          <button key={g.chapter.id} type="button" className="chip" aria-pressed={g === here} title={pick(g.chapter, "title", lang)} onClick={() => setAt(firstOf(g.steps))}>{t("chapterShort", { n: g.chapter.number })}</button>
        ))}
        <p><b>{t("progress", { n: items.filter((s) => s.done).length, total: items.length })}</b></p>
      </div>
      <p className="muted small">{t("guide")}</p>
      <ol className="review-steps">
        {here.steps.map((s, n) => {
          const name = s.item ? `${n}. ${pick(s.skills[0], "name", lang)}, ${t(s.item.type, { n: numberOf(s.item) })}` : t("list");
          const state = !s.done ? "" : s.item?.status === "needs_fix" ? "fix" : "okay";
          return (
            <li key={s.id}>
              <button type="button" className={state} title={name} aria-label={state ? `${name}, ${t(state === "fix" ? "fix" : s.item ? "okay" : "approved")}` : name} aria-current={s.id === at ? "step" : undefined} onClick={() => setAt(s.id)}>{s.item ? n : t("listShort")}</button>
            </li>
          );
        })}
      </ol>
      {step ? (
        <Card key={step.id} step={step} prev={steps[index - 1]} next={steps[index + 1]} heading={heading} onGo={setAt} onMarked={onMarked} />
      ) : (
        <div className="review-card">
          <h2 ref={heading} tabIndex={-1}>{t("end")}</h2>
          <p>{t("endText", { ok: count("human_reviewed"), fix: count("needs_fix") })}</p>
        </div>
      )}
    </div>
  );
}
