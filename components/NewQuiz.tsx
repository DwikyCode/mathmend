"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { createQuiz, type Problem } from "@/app/actions";
import { pick, useLang } from "@/lib/i18n";
import { useSite } from "@/lib/site-text";
import type { Chapter, Skill } from "@/lib/types";
import { AiQuiz } from "./AiQuiz";
import { Fractions } from "./Fractions";

const OTHER = "other";
/** Jumlah materi yang dipilihkan, dan paling banyak yang boleh dipilih guru. */
const [CHOSEN, MOST] = [3, 4];
type Props = { classId: string; chapters: Chapter[]; skills: Skill[]; ready: string[]; perSkill: number };

/** Guru cukup memilih bab. Materinya sudah dipilihkan; menggantinya ada di bagian tertutup. */
export function NewQuiz({ classId, chapters, skills, ready, perSkill }: Props) {
  const t = useSite();
  const { lang } = useLang();
  const [choice, setChoice] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const [ticked, setTicked] = useState<string[]>([]);
  const [problem, setProblem] = useState<Problem>();
  const [busy, start] = useTransition();
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    // Di HP, pilihan di bagian bawah membuka isinya di luar layar.
    panel.current?.scrollIntoView({ block: "nearest" });
  }, [choice]);

  const isReady = (id: string) => ready.includes(id);
  const chapterReady = (c: Chapter) => c.skills.slice(0, CHOSEN).every(isReady);
  const chapter = chapters.find((c) => c.id === choice);
  const main = chapter?.skills ?? [];
  const others = ready.filter((id) => !main.includes(id));
  // Urutan mengikuti daftar di layar, bukan urutan mencentang.
  const chosen = [...main, ...others].filter((id) => ticked.includes(id));
  const questions = chosen.length * perSkill;
  const find = (ids: string[]) => ids.map((id) => skills.find((s) => s.id === id)).filter((s) => s !== undefined);

  function choose(id: string) {
    setChoice(id);
    setProblem(undefined);
    const own = chapters.find((c) => c.id === id);
    setTicked(own && chapterReady(own) ? own.skills.slice(0, CHOSEN) : []);
  }

  function create() {
    setProblem(undefined);
    start(async () => {
      const r = await createQuiz({ classId, chapterId: chapter?.id ?? null, customChapter: custom, skillIds: chosen });
      if (r?.problem) setProblem(r.problem);
    });
  }

  const card = (c: Chapter) => (
    <button key={c.id} type="button" className="choice" aria-pressed={choice === c.id} onClick={() => choose(c.id)}>
      <span className="muted small">{t("nq.chapter", { n: c.number })}</span>
      <b>{pick(c, "title", lang)}</b>
      {!chapterReady(c) && <span className="tag">{t("nq.notReady")}</span>}
    </button>
  );

  const example = (s: Skill) => s.example && <span className="muted small"><Fractions text={t("nq.example", { x: (lang === "en" && s.example_en) || s.example })} /></span>;
  const topic = (s: Skill) => {
    const on = ticked.includes(s.id);
    return (
      <label key={s.id} className={isReady(s.id) ? "topic" : "topic off"}>
        <input
          type="checkbox" checked={on} disabled={!isReady(s.id) || (!on && ticked.length >= MOST)}
          onChange={() => setTicked(on ? ticked.filter((x) => x !== s.id) : [...ticked, s.id])}
        />
        <span>
          <b>{pick(s, "short", lang)}</b>
          <span className="muted small">{[...s.sources.map((x) => t(`source.${x}`)), ...(isReady(s.id) ? [] : [t("nq.notReady")])].join(" · ")}</span>
        </span>
      </label>
    );
  };
  const topics = (
    <fieldset aria-label={t("nq.change")}>
      {find(main).map(topic)}
      {main.length > 0 && others.length > 0 && <p className="topic-more">{t("nq.swap")}</p>}
      {find(others).map(topic)}
    </fieldset>
  );

  // Selalu tepat di bawah kelompok yang baru ditekan.
  const bottom = (
    <div className="bottom">
      <p aria-live="polite">{questions ? t("nq.summary", { q: questions, m: Math.max(1, Math.round((questions * 5) / 9)) }) : t("nq.pick")}</p>
      <button type="button" className="btn" disabled={busy || !questions} onClick={create}>{busy ? t("saving") : t("nq.create")}</button>
    </div>
  );
  const failed = problem && <p className="problem" role="alert">{t(`errors.${problem}`)}</p>;
  const details = choice === OTHER ? (
    <section key={choice} ref={panel} className="pick pick-ai rise">
      <AiQuiz classId={classId} chapter={custom} onChapter={setCustom} />
      <details className="fold line"><summary>{t("nq.own")}</summary><p>{t("nq.otherText")}</p>{topics}{failed}{bottom}</details>
    </section>
  ) : choice && (
    <section key={choice} ref={panel} className="pick rise">
      {chapter && chapterReady(chapter) ? (
        <>
          <h2>{t("nq.step2")}</h2>
          <ul className="pick-topics">{find(chosen).map((s) => <li key={s.id}><b>{pick(s, "short", lang)}</b> {example(s)}</li>)}</ul>
          <details className="fold"><summary>{t("nq.change")}</summary>{topics}</details>
        </>
      ) : (
        <>
          <p>{t("nq.noneReady")}</p>
          {topics}
        </>
      )}
      {failed}
      {bottom}
    </section>
  );

  const first = chapters.filter(chapterReady);
  const isFirst = first.some((c) => c.id === choice);
  return (
    <div className="rise">
      <h1>{t("nq.step1")}</h1>
      <p className="muted">{t("nq.step1text")}</p>
      <div className="choices">{first.map(card)}</div>
      {isFirst && details}
      <div className="choices later">
        {chapters.filter((c) => !chapterReady(c)).map(card)}
        <button type="button" className="choice" aria-pressed={choice === OTHER} onClick={() => choose(OTHER)}>
          <b>{t("nq.other")}</b>
          <span className="muted small">{t("nq.otherShort")}</span>
        </button>
      </div>
      {!isFirst && details}
    </div>
  );
}
