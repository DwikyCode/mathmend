"use client";

import { useEffect, useRef, useState } from "react";
import { pick, useLang } from "@/lib/i18n";
import { nextStop } from "@/lib/quiz-steps";
import { useSync } from "@/lib/quiz-sync";
import type { StudentQuestion } from "@/lib/types";
import { versionsFor } from "@/lib/versions";
import { useStudent } from "./SheetBody";
import { NetStatus, PickName, Question, QuestionNumbers, Rest, Review, Sending, StudentTop, useScreen, type Demo, type StudentName } from "./StudentParts";

export type QuizProps = {
  code: string; isOpen: boolean; title: { title_en: string; title_id: string; short_en: string; short_id: string };
  /** Hanya untuk kelas demo. */
  demo: Demo | null;
  students: StudentName[];
  /** Semua versi soal untuk setiap nomor. */
  numbers: StudentQuestion[][];
  /** Lembar latihannya sudah dibagikan guru. */
  sheetOpen: boolean;
  /** Nama yang sudah terpilih sejak awal. */
  suggested: string | null;
  /** Kuis siswa ini sudah selesai. */
  onDone: (studentId: string) => void;
  /** Di demo: siswa ini langsung ke latihannya, tanpa kuis. */
  onSheet: (studentId: string) => void;
  topicOf: (id: string) => string;
};

/** Paling lama menunggu jawaban server sebelum soal pertama tampil, supaya internet lambat tidak menahan siswa. */
const PATIENCE = 2500;

export function StudentQuiz({ code, isOpen, demo, title, students, numbers, sheetOpen, suggested, onDone, onSheet, topicOf }: QuizProps) {
  const t = useStudent();
  const { lang } = useLang();
  const { state, net, refused, setRefused, update, retry } = useSync("quiz", code);
  const [chosen, setChosen] = useState<string | null>(null);
  const [back, setBack] = useState(false);
  /** Benar setelah siswa memilih nomor dari layar periksa. */
  const [checking, setChecking] = useState(false);
  const picked = chosen ?? suggested;
  /** Nama baru dipilih, dan server belum memberi tahu apakah kuisnya sudah pernah selesai. */
  const [opening, setOpening] = useState(false);
  const asking = useRef(false);
  useEffect(() => {
    if (!opening) return;
    if (net === "saving") asking.current = true;
    else if (asking.current) setOpening(false);
    const timer = setTimeout(() => setOpening(false), PATIENCE);
    return () => clearTimeout(timer);
  }, [opening, net]);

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
  const step = !state?.studentId ? "name" : state.done || state.finish ? "sending" : opening ? "opening" : reviewing ? "review" : "question";
  const heading = useScreen(`${step}:${step === "question" ? index : ""}`);

  const go = (to: number) => {
    setBack(to < index);
    update({ index: to });
  };
  const finish = () => update({ finish: true }, 0);
  if (step === "name") {
    const before = t("before", { chapter: pick(title, "title", lang) });
    const quizIntro = (
      <>
        <p>{isOpen ? t(sheetOpen ? "introBoth" : "intro", { n: total, m: Math.max(1, Math.round((total * 5) / 9)) }) : t("sheetIntro")}</p>
        {isOpen && <p>{t("introStay")}</p>}
      </>
    );
    // Di demo, hanya nama yang bisa dicoba dan yang baru diselesaikan pengunjung yang tampil.
    // Penjelasannya mengikuti apa yang akan terbuka untuk nama yang dipilih.
    const listed = demo ? students.filter((s) => s.task) : students;
    const one = demo ? listed.find((s) => s.id === picked) : undefined;
    const practice = one?.task === "practice" || one?.task === "next";
    const about = one && (
      <section className="sq-about" aria-live="polite">
        <h3>{practice ? t("sheetFor", { topic: topicOf(one.skill ?? "") }) : before}</h3>
        {practice ? <p>{t("sheetIntro")}</p> : quizIntro}
      </section>
    );
    return (
      <PickName
        title={t(practice || (!isOpen && sheetOpen) ? "sheetTitle" : "title")} before={before} heading={heading} ready={state !== null}
        head={demo ? t("demoPick") : before} about={about}
        start={one && t(practice ? "startSheetAs" : "startQuizAs", { name: one.name })}
        warning={refused === "taken" || refused === "closed" || refused === "goneName" ? t(refused) : undefined}
        students={listed} picked={picked} onPick={setChosen}
        onStart={() => {
          setRefused(null);
          if (practice) return onSheet(one!.id);
          setChecking(false);
          asking.current = false;
          setOpening(true);
          update({ studentId: picked, index: 0 }, 0);
        }}
        closed={!isOpen && !sheetOpen && !state?.finish ? { title: t("closedTitle"), text: t("closedAsk") } : undefined}
      >
        {demo ? <p>{t(listed.some((s) => s.task !== "done") ? "demoPickText" : "demoNone")}</p> : quizIntro}
      </PickName>
    );
  }

  if (step === "opening") return <Rest title={t("title")} head={t("moment")} heading={heading}><p className="sq-wait" aria-hidden="true"><i /><i /><i /></p></Rest>;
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
