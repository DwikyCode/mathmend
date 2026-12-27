"use client";

import { useRef, useState } from "react";
import { acceptAiQuiz, planAiQuiz, writeAiTopic, type AiProblem } from "@/app/ai-actions";
import type { Found, Pack, Plan } from "@/lib/ai/make";
import { pick, useLang } from "@/lib/i18n";
import { useSite } from "@/lib/site-text";
import { QuestionKey } from "./QuestionKey";
import { SheetBody, useBlockTitle } from "./SheetBody";

type Made = { pack: Pack; token: string } | null;
type State = { at: "start" } | { at: "working"; plan: Plan | null; done: number } | { at: "check"; plan: Plan; token: string; made: Made[] };

/** Satu jurnal yang dinilai cocok. Judul dan tautannya dari daftar jurnal ERIC, bukan dari AI. */
function JournalRow({ j }: { j: Found }) {
  const t = useSite();
  const { lang } = useLang();
  const uses = [...(j.practice === "yes" ? [t("ai.forPractice")] : []), ...(j.quiz === "yes" ? [t("ai.forQuiz")] : [])].join(t("ai.and"));
  return (
    <li>
      <a href={j.url} target="_blank" rel="noreferrer">{j.title}</a> <span className="muted small">{[j.authors, j.year].filter(Boolean).join(", ")}</span>
      <p><b>{t("ai.fits", { uses })}</b> {pick(j, "reason", lang)}</p>
      <p className="muted small">“{j.quote}”</p>
    </li>
  );
}

export function TopicCheck({ made, name, journals, read, from }: { made: Made; name: string; journals: Found[]; read: number | null; from: number }) {
  const t = useSite();
  const { lang } = useLang();
  const title = useBlockTitle();
  if (!made) return <section className="ai-topic"><h3>{name}</h3><p>{t("ai.dropped")}</p></section>;
  const quiz = made.pack.items.filter((i) => i.type === "quiz");
  const checks = made.pack.items.filter((i) => i.type === "check");
  const sheet = made.pack.items.find((i) => i.type === "bridge");
  return (
    <section className="ai-topic">
      <h3>{name}</h3>
      <ol className="qlist">{quiz.map((q, n) => <QuestionKey key={q.id} q={q} number={from + n} />)}</ol>
      <details className="fold line">
        <summary>{t("ai.practice")}</summary>
        {sheet?.blocks?.map((b, i) => <div key={i} className="ai-block"><h4>{title(b)}</h4><SheetBody block={b} answer /></div>)}
        <ol className="qlist">{checks.map((q, n) => <QuestionKey key={q.id} q={q} number={n + 1} />)}</ol>
      </details>
      <details className="fold line">
        <summary>{t("ai.journals", { n: journals.length })}</summary>
        {journals.length ? <ul className="ai-journals">{journals.map((j) => <JournalRow key={j.id} j={j} />)}</ul> : <p>{t(read === null ? "ai.journalsDown" : "ai.journalsNone")}</p>}
        <p className="muted small">{t("ai.journalsNote")}</p>
      </details>
    </section>
  );
}

/** Kuis untuk bab yang diketik guru: AI menyiapkan, AI lain dan komputer memeriksa, lalu guru yang memutuskan. */
export function AiQuiz({ classId, chapter, onChapter }: { classId: string; chapter: string; onChapter: (name: string) => void }) {
  const t = useSite();
  const { lang } = useLang();
  const [state, setState] = useState<State>({ at: "start" });
  const [problem, setProblem] = useState<AiProblem>();
  const [saving, setSaving] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  async function make() {
    setProblem(undefined);
    setState({ at: "working", plan: null, done: 0 });
    const stop = (p: AiProblem) => {
      setProblem(p);
      setState({ at: "start" });
    };
    try {
      const planned = await planAiQuiz(classId, chapter);
      if ("problem" in planned) return stop(planned.problem);
      const { plan, token } = planned;
      const made: Made[] = [];
      let last: AiProblem | undefined;
      // Satu per satu, supaya jatah AI per menit cukup.
      for (let n = 0; n < plan.topics.length; n++) {
        setState({ at: "working", plan, done: n });
        const one = await writeAiTopic(classId, token, n);
        if ("problem" in one) last = one.problem;
        made.push("problem" in one || !one.pack ? null : one);
      }
      if (!made.some(Boolean)) return stop(last ?? "failed");
      setState({ at: "check", plan, token, made });
      requestAnimationFrame(() => heading.current?.scrollIntoView({ block: "start" }));
    } catch {
      stop("failed");
    }
  }

  async function accept(token: string, made: Made[]) {
    setSaving(true);
    setProblem(undefined);
    const failed = await acceptAiQuiz(classId, token, made.flatMap((m) => (m ? [m.token] : []))).catch((e: unknown) => {
      // Pindah halaman setelah berhasil juga lewat sini, jadi harus diteruskan.
      if (e instanceof Error && "digest" in e && String(e.digest).startsWith("NEXT_REDIRECT")) throw e;
      return { problem: "failed" as const };
    });
    if (failed) {
      setProblem(failed.problem);
      setSaving(false);
    }
  }

  const alert = problem && <p className="problem" role="alert">{t(`ai.problem.${problem}`)}</p>;
  if (state.at === "working") {
    const steps = [t("ai.step1"), ...(state.plan?.topics.map((x) => t("ai.step2", { topic: pick(x, "short", lang) })) ?? [t("ai.step2any")])];
    const now = state.plan ? state.done + 1 : 0;
    return (
      <div role="status">
        <h2>{t("ai.working", { chapter })}</h2>
        <ol className="ai-steps">{steps.map((s, i) => <li key={s} className={i < now ? "done" : i === now ? "now" : undefined}>{s}</li>)}</ol>
        <p className="muted">{t("ai.stay")}</p>
      </div>
    );
  }
  if (state.at === "check") {
    const { plan, token, made } = state;
    const count = made.filter(Boolean).length * 3;
    return (
      <>
        <h2 ref={heading}>{t("ai.check", { chapter })} <span className="tag off">{t("ai.tag")}</span></h2>
        <p>{t("ai.checkText")}</p>
        {plan.topics.map((x, n) => <TopicCheck key={n} made={made[n]} name={pick(x, "name", lang)} journals={x.journals} read={plan.read} from={made.slice(0, n).filter(Boolean).length * 3 + 1} />)}
        {alert}
        <div className="bottom">
          <button type="button" className="btn light" disabled={saving} onClick={make}>{t("ai.again")}</button>
          <button type="button" className="btn" disabled={saving} onClick={() => accept(token, made)}>{saving ? t("saving") : t("ai.use", { n: count })}</button>
        </div>
      </>
    );
  }
  return (
    <form className="ai-start" onSubmit={(e) => { e.preventDefault(); make(); }}>
      <div className="field">
        <label htmlFor="custom">{t("nq.otherHint")}</label>
        <input id="custom" value={chapter} maxLength={120} autoFocus placeholder={t("ai.example")} onChange={(e) => onChapter(e.target.value)} />
      </div>
      <p className="muted">{t("ai.about")}</p>
      {alert}
      <button className="btn" disabled={chapter.trim().length < 3}>{t("ai.make")}</button>
    </form>
  );
}
