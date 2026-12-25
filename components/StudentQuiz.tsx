"use client";

import { useEffect, useState } from "react";
import { pick, useLang } from "@/lib/i18n";
import { nextStop } from "@/lib/quiz-steps";
import { useSync } from "@/lib/quiz-sync";
import type { StudentQuestion } from "@/lib/types";
import { versionsFor } from "@/lib/versions";
import { useStudent } from "./SheetBody";
import { NetStatus, PickName, Question, QuestionNumbers, Review, Sending, StudentTop, useScreen } from "./StudentParts";

export type QuizProps = {
  code: string; isOpen: boolean; isSample: boolean; title: { title_en: string; title_id: string };
  students: { id: string; name: string }[];
  /** Semua versi soal untuk setiap nomor. */
  numbers: StudentQuestion[][];
  /** Lembar latihannya sudah dibagikan guru. */
  sheetOpen: boolean;
  /** Nama yang sudah terpilih sejak awal. */
  suggested: string | null;
  /** Kuis siswa ini sudah selesai, jadi tahap berikutnya lembar latihan. */
  onDone: (studentId: string) => void;
};

export function StudentQuiz({ code, isOpen, isSample, title, students, numbers, sheetOpen, suggested, onDone }: QuizProps) {
  const t = useStudent();
  const { lang } = useLang();
  const { state, net, refused, setRefused, update, retry } = useSync("quiz", code);
  const [chosen, setChosen] = useState<string | null>(null);
  const [back, setBack] = useState(false);
  /** Benar setelah siswa memilih nomor dari layar periksa. */
  const [checking, setChecking] = useState(false);
  const picked = chosen ?? suggested;

  const finished = state?.done ? state.studentId : null;
  useEffect(() => {
    if (finished) onDone(finished);
  }, [finished, onDone]);

  // Sebelum siswa memilih namanya, yang dipakai hanya banyaknya soal.
  const questions = versionsFor(code, state?.studentId ?? "", numbers);
  const answered = questions.map((q) => Boolean(state?.answers[q.id]));
  const total = questions.length;
  // Nomor setelah soal terakhir berarti layar periksa, yang hanya ada selama belum semua soal terisi.
  const full = total > 0 && answered.every(Boolean);
  const reviewing = (state?.index ?? 0) >= total && !full;
  const index = reviewing ? total : Math.min(state?.index ?? 0, total - 1);
  const step = !state?.studentId ? "name" : state.done || state.finish ? "sending" : reviewing ? "review" : "question";
  const heading = useScreen(`${step}:${step === "question" ? index : ""}`);

  const go = (to: number) => {
    setBack(to < index);
    update({ index: to });
  };
  const finish = () => update({ finish: true }, 0);
  if (step === "name") {
    return (
      <PickName
        title={t(isOpen || !sheetOpen ? "title" : "sheetTitle")} before={t("before", { chapter: pick(title, "title", lang) })} heading={heading} ready={state !== null}
        warning={refused === "taken" || refused === "closed" || refused === "goneName" ? t(refused) : undefined}
        isSample={isSample} students={students} picked={picked} onPick={setChosen}
        onStart={() => { setRefused(null); setChecking(false); update({ studentId: picked, index: 0 }, 0); }}
        closed={!isOpen && !sheetOpen && !state?.finish ? { title: t("closedTitle"), text: t("closedAsk") } : undefined}
      >
        <p>{isOpen ? t(sheetOpen ? "introBoth" : "intro", { n: total, m: Math.max(1, Math.round((total * 5) / 9)) }) : t("sheetIntro")}</p>
        {isOpen && <p>{t("introStay")}</p>}
      </PickName>
    );
  }

  if (step === "sending") return <Sending title={t("title")} net={net} heading={heading} onRetry={retry} />;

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
