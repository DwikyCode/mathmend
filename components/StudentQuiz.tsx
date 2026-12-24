"use client";

import { useState } from "react";
import { pick, useLang } from "@/lib/i18n";
import { nextStop } from "@/lib/quiz-steps";
import { useSync } from "@/lib/quiz-sync";
import type { StudentQuestion } from "@/lib/types";
import { useStudent } from "./SheetBody";
import { NetStatus, PickName, Question, QuestionNumbers, Review, Sent, StudentTop, useScreen } from "./StudentParts";

type Props = {
  code: string; isOpen: boolean; isSample: boolean; title: { title_en: string; title_id: string };
  students: { id: string; name: string }[]; questions: StudentQuestion[];
};

export function StudentQuiz({ code, isOpen, isSample, title, students, questions }: Props) {
  const t = useStudent();
  const { lang } = useLang();
  const { state, net, refused, setRefused, update, retry, restart } = useSync("quiz", code);
  const [picked, setPicked] = useState<string | null>(null);
  const [back, setBack] = useState(false);
  /** Benar setelah siswa memilih nomor dari layar periksa. */
  const [checking, setChecking] = useState(false);

  const answered = questions.map((q) => Boolean(state?.answers[q.id]));
  const total = questions.length;
  // Nomor setelah soal terakhir berarti layar periksa, yang hanya ada selama belum semua soal terisi.
  const full = total > 0 && answered.every(Boolean);
  const reviewing = (state?.index ?? 0) >= total && !full;
  const index = reviewing ? total : Math.min(state?.index ?? 0, total - 1);
  const step = !state?.studentId ? "name" : state.done ? "done" : state.finish ? "sending" : reviewing ? "review" : "question";
  const heading = useScreen(`${step}:${step === "question" ? index : ""}`);

  const go = (to: number) => {
    setBack(to < index);
    update({ index: to });
  };
  const finish = () => update({ finish: true }, 0);
  if (step === "name") {
    return (
      <PickName
        title={t("title")} before={t("before", { chapter: pick(title, "title", lang) })} heading={heading} ready={state !== null}
        warning={refused && refused !== "none" ? t(refused) : undefined}
        isSample={isSample} students={students} picked={picked} onPick={setPicked}
        onStart={() => { setRefused(null); setChecking(false); update({ studentId: picked, index: 0 }, 0); }}
        closed={!isOpen && !state?.finish ? { title: t("closedTitle"), text: t("closedAsk") } : undefined}
      >
        <p>{t("intro", { n: questions.length, m: Math.max(1, Math.round((questions.length * 5) / 9)) })}</p>
        <p>{t("introStay")}</p>
      </PickName>
    );
  }

  if (step === "done" || step === "sending") {
    return <Sent title={t("title")} text={t("doneText")} done={step === "done"} net={net} heading={heading} onAgain={() => { setPicked(null); restart(); }} onRetry={retry} />;
  }

  const answers = state!.answers;
  if (step === "review") {
    return <Review title={t("title")} questions={questions} answers={answers} net={net} heading={heading} onGo={(n) => { setChecking(true); go(n); }} onFinish={finish} />;
  }

  const q = questions[index];
  const next = nextStop(answered, index, checking);
  return (
    <main className="sq">
      <StudentTop title={t("title")} onBack={index > 0 ? () => go(index - 1) : undefined} />
      <div className="sq-body">
        <QuestionNumbers questions={questions} answers={answers} index={index} onGo={go} />
        <div key={q.id} className={back ? "sq-slide prev" : "sq-slide"}>
          <Question q={q} answers={answers} onChange={(given) => update({ answers: given })} heading={heading} />
        </div>
      </div>
      <div className="sq-foot">
        <NetStatus net={net} />
        <button type="button" className="btn" onClick={() => (next === "finish" ? finish() : go(next === "review" ? total : next))}>
          {t(next === "finish" ? "finish" : "next")}
        </button>
      </div>
    </main>
  );
}
