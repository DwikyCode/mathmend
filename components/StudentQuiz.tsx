"use client";

import { useState } from "react";
import { pick, useLang } from "@/lib/i18n";
import { useSync } from "@/lib/quiz-sync";
import type { StudentQuestion } from "@/lib/types";
import { NumberLine } from "./NumberLine";
import { useStudent } from "./SheetBody";
import { PickName, StudentTop, useScreen } from "./StudentParts";

type Props = {
  code: string; isOpen: boolean; title: { title_en: string; title_id: string };
  students: { id: string; name: string }[]; questions: StudentQuestion[];
};

export function StudentQuiz({ code, isOpen, title, students, questions }: Props) {
  const t = useStudent();
  const { lang } = useLang();
  const { state, net, refused, setRefused, update, retry, restart } = useSync("quiz", code);
  const [picked, setPicked] = useState<string | null>(null);
  const [back, setBack] = useState(false);

  const step = !state?.studentId ? "name" : state.done ? "done" : state.finish ? "sending" : state.index >= questions.length ? "review" : "question";
  const index = state?.index ?? 0;
  const heading = useScreen(`${step}:${step === "question" ? index : ""}`);

  const go = (to: number) => {
    setBack(to < index);
    update({ index: to });
  };
  const top = (onBack?: () => void) => <StudentTop title={t("title")} onBack={onBack} />;
  const status = <p className={net === "offline" ? "sq-net off" : "sq-net"} role="status">{t(net)}</p>;

  if (step === "name") {
    return (
      <PickName
        title={t("title")} before={t("before", { chapter: pick(title, "title", lang) })} heading={heading} ready={state !== null}
        warning={refused && refused !== "none" ? t(refused) : undefined}
        students={students} picked={picked} onPick={setPicked}
        onStart={() => { setRefused(null); update({ studentId: picked, index: 0 }, 0); }}
        closed={!isOpen && !state?.finish ? { title: t("closedTitle"), text: t("closedAsk") } : undefined}
      >
        <p>{t("intro", { n: questions.length, m: Math.max(1, Math.round((questions.length * 5) / 9)) })}</p>
        <p>{t("introStay")}</p>
      </PickName>
    );
  }

  if (step === "done" || step === "sending") {
    const done = step === "done";
    return (
      <main className="sq">
        {top()}
        <div className="sq-body">
          <h1 ref={heading} tabIndex={-1}>{t(done ? "done" : "sending")}</h1>
          <p role="status">{t(done ? "doneText" : net === "offline" ? "sendingText" : "saving")}</p>
        </div>
        <div className="sq-foot">
          {done ? (
            <button type="button" className="btn light" onClick={() => { setPicked(null); restart(); }}>{t("again")}</button>
          ) : (
            net === "offline" && <button type="button" className="btn" onClick={retry}>{t("retry")}</button>
          )}
        </div>
      </main>
    );
  }

  const answers = state!.answers;
  if (step === "review") {
    const blank = questions.filter((q) => !answers[q.id]).length;
    return (
      <main className="sq">
        {top(() => go(questions.length - 1))}
        <div className="sq-body sq-slide">
          <h1 ref={heading} tabIndex={-1}>{t("review")}</h1>
          <p>{blank ? t("someBlank", { n: blank }) : t("allAnswered")}</p>
          <div className="sq-review">
            {questions.map((q, n) => (
              <button key={q.id} type="button" className={answers[q.id] ? "" : "blank"} aria-label={`${t("goto", { n: n + 1 })}. ${t(answers[q.id] ? "answered" : "blank")}`} onClick={() => go(n)}>
                {n + 1}<small>{t(answers[q.id] ? "answered" : "blank")}</small>
              </button>
            ))}
          </div>
        </div>
        <div className="sq-foot">
          {status}
          <button type="button" className="btn" onClick={() => update({ finish: true }, 0)}>{t("finish")}</button>
        </div>
      </main>
    );
  }

  const q = questions[index];
  return (
    <main className="sq">
      {top(index > 0 ? () => go(index - 1) : undefined)}
      <div className="sq-body">
        <p className="sq-count">{t("question")}<strong>{index + 1}/{questions.length}</strong></p>
        <div className="sq-bar" aria-hidden="true"><i style={{ transform: `scaleX(${(index + 1) / questions.length})` }} /></div>
        <div key={q.id} className={back ? "sq-slide prev" : "sq-slide"}>
          <div className="sq-card">
            <h1 ref={heading} tabIndex={-1} style={{ margin: 0, font: "inherit", outline: "none", boxShadow: "none" }}>{pick(q, "text", lang)}</h1>
            {q.figure && <NumberLine figure={q.figure} label={t("figure", q.figure)} />}
          </div>
          <div className="sq-opts">
            {q.options.map((o) => {
              const on = answers[q.id] === o.id;
              return (
                <button
                  key={o.id} type="button" aria-pressed={on}
                  onClick={() => {
                    const next = { ...answers };
                    // Ketuk lagi untuk mengosongkan jawaban.
                    if (on) delete next[q.id];
                    else next[q.id] = o.id;
                    update({ answers: next });
                  }}
                >
                  <span aria-hidden="true">{o.id.toUpperCase()}</span>{pick(o, "text", lang)}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="sq-foot">
        {status}
        <button type="button" className="btn" onClick={() => go(index + 1)}>{t("next")}</button>
      </div>
    </main>
  );
}
