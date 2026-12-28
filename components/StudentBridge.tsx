"use client";

import { useEffect, useRef, useState } from "react";
import { holdMath, pick, useLang } from "@/lib/i18n";
import { nextStop } from "@/lib/quiz-steps";
import { useSync } from "@/lib/quiz-sync";
import { noteAfter, sheetScreens } from "@/lib/screens";
import { reopenAt } from "@/lib/stage";
import type { StudentNote, StudentSheet } from "@/lib/types";
import { FigureView } from "./FigureView";
import { Fractions } from "./Fractions";
import { Lines, SheetBody, useBlockTitle, useStudent } from "./SheetBody";
import { Cheer, DemoNext, NetStatus, Question, Rest, Review, Sending, StudentTop, useScreen, type Demo } from "./StudentParts";

type Props = {
  code: string; demo: Demo | null; studentId: string; name: string; sheets: StudentSheet[];
  topicOf: (id: string) => string;
  /** Langsung ke dua soal terakhir begitu latihannya terbuka. Hanya di demo. */
  skip: boolean;
  /** Guru menutup lembar latihan sebelum siswa ini membukanya. */
  onClosed: () => void;
  /** Siswa ini perlu mengerjakan kuis dulu, misalnya karena guru meminta kuisnya diulang. */
  onQuiz: () => void;
  onAgain: () => void;
  /** Latihannya baru saja terkirim. */
  onDone: () => void;
};

/** Penjelasan dari jawaban siswa ini di kuis. Selalu setelah contoh yang benar, dan tanpa nilai. */
function Note({ note }: { note: StudentNote }) {
  const t = useStudent();
  const { lang } = useLang();
  return (
    <aside className="sq-why">
      <h2>{t("noteTitle")}</h2>
      {note.figure && <FigureView figure={note.figure} />}
      <p><Lines text={pick(note, "text", lang)} /></p>
      <p><b><Fractions text={holdMath(t("yourAnswer", { answer: pick(note, "answer", lang) }))} /></b></p>
      <p><Fractions text={holdMath(pick(note, "why", lang))} /></p>
    </aside>
  );
}

/** Latihan soal satu siswa, terbuka tanpa memilih nama lagi. */
export function StudentBridge({ code, demo, studentId, name: student, sheets, topicOf, skip, onClosed, onQuiz, onAgain, onDone }: Props) {
  const t = useStudent();
  const { lang } = useLang();
  const blockTitle = useBlockTitle();
  const { state, net, refused, update, retry } = useSync("bridge", code);
  const [back, setBack] = useState(false);
  /** Benar setelah siswa memilih nomor dari layar periksa. */
  const [checking, setChecking] = useState(false);
  /** Layar latihan yang jawabannya sudah dibuka. */
  const [shown, setShown] = useState<number[]>([]);
  const [skipping, setSkipping] = useState(skip);

  const asked = useRef(false);
  useEffect(() => {
    if (!state || asked.current) return;
    asked.current = true;
    // Siswa baru di HP ini, atau lembar terakhirnya sudah selesai: server menentukan lembar berikutnya.
    if (state.studentId !== studentId || state.done) return update({ studentId, skill: null, note: null, answers: {}, index: 0, finish: false, done: false }, 0);
    const kept = sheets.find((s) => s.skill === state.skill);
    const index = kept && !state.finish ? reopenAt(state, sheetScreens(kept.sheet.blocks).length) : state.index;
    if (index !== state.index) update({ index });
  }, [state, studentId, sheets, update]);
  useEffect(() => {
    if (refused === "closed") onClosed();
    if (refused === "quiz") onQuiz();
  }, [refused, onClosed, onQuiz]);

  const mine = sheets.find((s) => s.skill === state?.skill);
  const screens = mine ? sheetScreens(mine.sheet.blocks) : [];
  const checks = mine?.checks ?? [];
  const parts = screens.length;
  const total = parts + checks.length;
  const answered = checks.map((q) => Boolean(state?.answers[q.id]));
  useEffect(() => {
    if (!skipping || !mine || state?.done) return;
    setSkipping(false);
    if (checks.length) update({ index: parts });
  }, [skipping, mine, state?.done, checks.length, parts, update]);
  // Nomor setelah soal terakhir berarti layar periksa, yang hanya ada selama belum semua soal terisi.
  const last = checks.length > 0 && answered.every(Boolean) ? total - 1 : total;
  const index = Math.min(state?.index ?? 0, last);
  // Urutan layar: bagian lembar, soal cek, periksa jawaban kalau ada yang kosong, terkirim.
  const step = refused === "taken" || refused === "goneName" || refused === "none" ? "stop"
    : state?.done ? "done"
    : state?.finish ? "sending"
    : !mine || skipping ? "opening"
    : index < parts ? "part"
    : index < total ? "check"
    : checks.length ? "review" : "end";
  const heading = useScreen(`${step}:${step === "part" || step === "check" ? index : ""}`, true);
  const name = mine ? t("sheetFor", { topic: topicOf(mine.skill) }) : t("sheetTitle");
  useEffect(() => {
    if (step === "done") onDone();
  }, [step, onDone]);

  if (step === "stop") {
    return (
      <Rest title={name} head={t("sheetBlocked")} heading={heading} onAgain={onAgain}>
        <p>{t(refused === "none" ? "sheetNone" : refused === "taken" ? "taken" : "goneName")}</p>
      </Rest>
    );
  }
  if (step === "done") {
    return (
      <Rest title={name} head={t("great", { name: student })} heading={heading} cheer={<Cheer />} onAgain={demo ? undefined : onAgain}>
        <p>{t("sheetDone")}</p>
        {demo ? <DemoNext demo={demo} onAgain={onAgain} /> : <p>{t("sheetDoneText")}</p>}
      </Rest>
    );
  }
  if (step === "sending") return <Sending title={name} net={net} heading={heading} onRetry={retry} />;
  if (step === "opening") {
    return (
      <main className="sq">
        <StudentTop title={name} />
        <div className="sq-body">
          <h1 ref={heading} tabIndex={-1}>{t("sheetOpening")}</h1>
          {net === "offline" && <p role="status">{t("sheetOpeningText")}</p>}
          {net === "paused" && <p role="status">{t("paused")}</p>}
        </div>
        {(net === "offline" || net === "paused") && <div className="sq-foot"><button type="button" className="btn" onClick={retry}>{t("retry")}</button></div>}
      </main>
    );
  }

  const go = (to: number) => {
    setBack(to < index);
    update({ index: to });
  };
  const finish = () => update({ finish: true }, 0);
  if (step === "end") {
    return (
      <main className="sq">
        <StudentTop title={name} onBack={() => go(parts - 1)} />
        <div className="sq-body sq-slide">
          <h1 ref={heading} tabIndex={-1}>{t("sheetEnd")}</h1>
          <p>{t("sheetEndText")}</p>
        </div>
      </main>
    );
  }

  const answers = state!.answers;
  if (step === "review") {
    return <Review title={name} questions={checks} answers={answers} net={net} heading={heading} onGo={(n) => { setChecking(true); go(parts + n); }} onFinish={finish} />;
  }

  // Semua layar dihitung dalam satu urutan, termasuk dua soal terakhir.
  const progress = (
    <>
      <p className="sq-count"><strong>{t("progress", { n: index + 1, total })}</strong></p>
      <div className="sq-bar" aria-hidden="true"><i style={{ transform: `scaleX(${(index + 1) / total})` }} /></div>
    </>
  );
  if (step === "check") {
    const at = index - parts;
    const next = nextStop(answered, at, checking);
    return (
      <main className="sq">
        <StudentTop title={name} onBack={() => go(index - 1)} />
        <div className="sq-body">
          {progress}
          <div key={index} className={back ? "sq-slide prev" : "sq-slide"}>
            {at === 0 && <p className="sq-note sq-goal">{t("checkIntro")}</p>}
            <Question q={checks[at]} answers={answers} onChange={(given) => update({ answers: given })} heading={heading} />
          </div>
        </div>
        <div className="sq-foot">
          <NetStatus net={net} />
          <button type="button" className="btn" onClick={() => (next === "finish" ? finish() : go(next === "review" ? total : parts + next))}>
            {t(next === "finish" ? "finish" : "next")}
          </button>
        </div>
      </main>
    );
  }

  const [first, ...examples] = screens[index];
  const note = state!.note;
  const at = note ? noteAfter(screens, note) : null;
  const noteHere = (n: number) => at?.screen === index && at.block === n && <Note note={note!} />;
  const hidden = first.kind === "try" && !shown.includes(index);
  return (
    <main className="sq">
      <StudentTop title={name} onBack={index > 0 ? () => go(index - 1) : undefined} />
      <div className="sq-body">
        {progress}
        <div key={index} className={back ? "sq-slide prev" : "sq-slide"}>
          {index === 0 && <p className="sq-note sq-goal">{pick(mine!.sheet, "text", lang)} {t("sheetStart")}</p>}
          <h1 ref={heading} tabIndex={-1}>{blockTitle(first)}</h1>
          {first.kind === "try" && <p className="sq-note">{t("tryHint")}</p>}
          <SheetBody block={first} answer={!hidden} />
          {hidden && pick(first, "answer", lang) && (
            <button type="button" className="btn light sq-show" onClick={() => setShown([...shown, index])}>{t("showAnswer")}</button>
          )}
          {noteHere(0)}
          {examples.map((b, i) => <section key={i}><h2>{blockTitle(b)}</h2><SheetBody block={b} answer />{noteHere(i + 1)}</section>)}
        </div>
      </div>
      <div className="sq-foot">
        <button type="button" className="btn" onClick={() => go(index + 1)}>{t("next")}</button>
      </div>
    </main>
  );
}
