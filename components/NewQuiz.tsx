"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { createQuiz, type Problem } from "@/app/actions";
import { pick, useLang } from "@/lib/i18n";
import { useSite } from "@/lib/site-text";
import type { Chapter, Skill } from "@/lib/types";

const OTHER = "other";
type Props = { classId: string; className: string; chapters: Chapter[]; skills: Skill[]; ready: string[]; perSkill: number };

export function NewQuiz({ classId, className, chapters, skills, ready, perSkill }: Props) {
  const t = useSite();
  const { lang } = useLang();
  const [choice, setChoice] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const [ticked, setTicked] = useState<string[]>([]);
  const [problem, setProblem] = useState<Problem>();
  const [busy, start] = useTransition();

  const chapter = chapters.find((c) => c.id === choice);
  const isReady = (id: string) => ready.includes(id);
  const main = chapter ? chapter.skills : [];
  const others = skills.filter((s) => !main.includes(s.id)).sort((a, b) => Number(isReady(b.id)) - Number(isReady(a.id)));

  function choose(id: string) {
    setChoice(id);
    setProblem(undefined);
    // Tiga dasar teratas langsung tercentang.
    setTicked((chapters.find((c) => c.id === id)?.skills ?? []).slice(0, 3).filter(isReady));
  }

  function topic(s: Skill) {
    const on = ticked.includes(s.id);
    return (
      <label key={s.id} className={isReady(s.id) ? "topic" : "topic off"}>
        <input
          type="checkbox" checked={on} disabled={!isReady(s.id) || (!on && ticked.length >= 4)}
          onChange={() => setTicked(on ? ticked.filter((x) => x !== s.id) : [...ticked, s.id])}
        />
        <span>
          <b>{pick(s, "name", lang)}</b>
          <span className="muted small">{s.sources.map((x) => t(`source.${x}`)).join(" · ")}{!isReady(s.id) && `. ${t("nq.notReady")}`}</span>
        </span>
      </label>
    );
  }

  // Urutan mengikuti daftar di layar, bukan urutan mencentang.
  const chosen = [...main, ...others.map((s) => s.id)].filter((id) => ticked.includes(id));
  const questions = chosen.length * perSkill;
  return (
    <div className="rise">
      <Link href={`/classes/${classId}`} className="crumb">← {className}</Link>
      <h1>{t("nq.title")}</h1>
      <section style={{ marginTop: 24 }}>
        <h2>{t("nq.step1")}</h2>
        <div className="choices">
          {chapters.map((c) => (
            <button key={c.id} type="button" className="choice" aria-pressed={choice === c.id} onClick={() => choose(c.id)}>
              <span className="muted small">{t("nq.chapter", { n: c.number })}</span>
              <b>{pick(c, "title", lang)}</b>
              <span className="muted small">{t(c.skills.slice(0, 3).every(isReady) ? "nq.ready" : "nq.notReady")}</span>
            </button>
          ))}
          <button type="button" className="choice" aria-pressed={choice === OTHER} onClick={() => choose(OTHER)}>
            <b>{t("nq.other")}</b>
            <span className="muted small">{t("nq.otherHint")}</span>
          </button>
        </div>
      </section>
      {choice && (
        <section key={choice} className="section stack rise">
          {choice === OTHER && (
            <div className="field">
              <label htmlFor="custom">{t("nq.otherHint")}</label>
              <input id="custom" value={custom} maxLength={120} autoFocus onChange={(e) => setCustom(e.target.value)} />
            </div>
          )}
          <div>
            <h2>{t("nq.step2")}</h2>
            <p className="muted">
              {chapter ? `${t("nq.step2text")} ${t(chapter.map_status === "approved" ? "nq.mapApproved" : "nq.mapDraft")}` : t("nq.otherText")}
            </p>
          </div>
          {chapter && !main.some(isReady) && <p className="hint">{t("nq.noneReady")}</p>}
          <fieldset aria-label={t("nq.step2")}>
            {main.map((id) => skills.find((s) => s.id === id)).filter((s) => s !== undefined).map(topic)}
            <details className="swap" open={!main.some(isReady)}>
              <summary>{t("nq.swap")}</summary>
              {others.map(topic)}
            </details>
          </fieldset>
          {problem && <p className="problem" role="alert">{t(`errors.${problem}`)}</p>}
          <div className="bottom">
            <p aria-live="polite">{questions ? t("nq.summary", { q: questions, m: Math.max(1, Math.round((questions * 5) / 9)) }) : t("nq.pick")}</p>
            <button
              type="button" className="btn" disabled={busy || !questions}
              onClick={() => {
                setProblem(undefined);
                start(async () => {
                  const r = await createQuiz({ classId, chapterId: chapter?.id ?? null, customChapter: custom, skillIds: chosen });
                  if (r?.problem) setProblem(r.problem);
                });
              }}
            >
              {busy ? t("saving") : t("nq.create")}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
