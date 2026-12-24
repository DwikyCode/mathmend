"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { holdBrackets, pick, useLang } from "@/lib/i18n";
import type { Net } from "@/lib/quiz-sync";
import type { Answers, StudentQuestion } from "@/lib/types";
import { LangToggle } from "./LangToggle";
import { NumberLine } from "./NumberLine";
import { useStudent } from "./SheetBody";

export function StudentTop({ title, onBack }: { title: string; onBack?: () => void }) {
  const t = useStudent();
  return (
    <header className="sq-top">
      {onBack && (
        <button type="button" className="sq-back" aria-label={t("back")} onClick={onBack}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      )}
      <b>{title}</b>
      <LangToggle label={t("lang.label")} />
    </header>
  );
}

/** Saat pindah layar: kembali ke atas dan beri tahu pembaca layar lewat judulnya. */
export function useScreen(place: string): RefObject<HTMLHeadingElement | null> {
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(place);
  useEffect(() => {
    if (first.current === place) return;
    first.current = place;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [place]);
  return heading;
}

type PickProps = {
  title: string; before: string; warning?: string; ready: boolean;
  students: { id: string; name: string }[]; picked: string | null; onPick: (id: string) => void; onStart: () => void;
  heading: RefObject<HTMLHeadingElement | null>;
  /** Diisi jika belum atau tidak lagi dibuka guru. */
  closed?: { title: string; text: string };
  /** Kelas contoh: hanya siswa yang masih bisa dicoba yang ditampilkan. */
  isSample?: boolean;
  children: ReactNode;
};

/** Layar pertama siswa: penjelasan singkat lalu memilih nama. */
export function PickName({ title, before, warning, ready, students, picked, onPick, onStart, heading, closed, isSample = false, children }: PickProps) {
  const t = useStudent();
  const chosen = students.find((s) => s.id === picked);
  return (
    <main className="sq">
      <StudentTop title={title} />
      <div className="sq-body">
        <p className="sq-note">{isSample && <><b className="sq-sample">{t("sample")}</b>{" "}</>}{before}</p>
        <h1 ref={heading} tabIndex={-1}>{closed?.title ?? title}</h1>
        {warning && <p className="sq-warn" role="alert">{warning}</p>}
        {closed ? (
          !warning && <p>{closed.text}</p>
        ) : (
          <>
            {children}
            <h2>{t("who")}</h2>
            {isSample ? <p className="sq-note sq-goal">{t(students.length ? "sampleNames" : "sampleDone")}</p> : students.length === 0 && <p>{t("noStudents")}</p>}
            <div className="sq-names">
              {students.map((s) => (
                <button key={s.id} type="button" disabled={!ready} aria-pressed={picked === s.id} onClick={() => onPick(s.id)}>{s.name}</button>
              ))}
            </div>
          </>
        )}
      </div>
      {!closed && (
        <div className="sq-foot">
          <button type="button" className="btn" disabled={!chosen} onClick={onStart}>{chosen ? t("startAs", { name: chosen.name }) : t("start")}</button>
        </div>
      )}
    </main>
  );
}

type Heading = RefObject<HTMLHeadingElement | null>;

export function NetStatus({ net }: { net: Net }) {
  const t = useStudent();
  return <p className={net === "offline" ? "sq-net off" : "sq-net"} role="status">{t(net)}</p>;
}

/** Satu soal dengan pilihan A-D. Ketuk pilihan yang sama lagi untuk mengosongkannya. */
export function Question({ q, answers, onChange, heading }: { q: StudentQuestion; answers: Answers; onChange: (next: Answers) => void; heading: Heading }) {
  const t = useStudent();
  const { lang } = useLang();
  return (
    <>
      <div className="sq-card">
        <h1 ref={heading} tabIndex={-1} style={{ margin: 0, font: "inherit", outline: "none", boxShadow: "none" }}>{holdBrackets(pick(q, "text", lang))}</h1>
        {q.figure && <NumberLine figure={q.figure} label={t("figure", q.figure)} />}
      </div>
      <div className="sq-opts">
        {q.options.map((o) => {
          const on = answers[q.id] === o.id;
          return (
            <button
              key={o.id} type="button" aria-pressed={on}
              onClick={() => {
                const { [q.id]: _, ...rest } = answers;
                onChange(on ? rest : { ...rest, [q.id]: o.id });
              }}
            >
              <span aria-hidden="true">{o.id.toUpperCase()}</span>{pick(o, "text", lang)}
            </button>
          );
        })}
      </div>
    </>
  );
}

type Asked = { questions: StudentQuestion[]; answers: Answers };

/** Nomor soal yang sudah dan belum terisi. Selalu tampil di laptop; di HP dibuka dengan tombol. */
export function QuestionNumbers({ questions, answers, index, onGo }: Asked & { index: number; onGo: (n: number) => void }) {
  const t = useStudent();
  const [open, setOpen] = useState(false);
  const total = questions.length;
  const filled = t("filled", { n: questions.filter((q) => answers[q.id]).length, total });
  const jump = (n: number) => {
    setOpen(false);
    if (n !== index) onGo(n);
  };
  return (
    <>
      <div className="sq-head">
        <p className="sq-count">{t("question")}<strong>{index + 1}/{total}</strong></p>
        <p className="sq-filled">{filled}</p>
        <button type="button" className="sq-more" aria-expanded={open} aria-controls="sq-nums" onClick={() => setOpen(!open)}>
          {filled}
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>
      <nav id="sq-nums" className={open ? "sq-nums open" : "sq-nums"} aria-label={t("numbers")}>
        {questions.map((q, n) => (
          <button key={q.id} type="button" className={answers[q.id] ? "full" : undefined} aria-current={n === index ? "step" : undefined} aria-label={`${t("goto", { n: n + 1 })}. ${t(answers[q.id] ? "answered" : "blank")}`} onClick={() => jump(n)}>{n + 1}</button>
        ))}
        <button type="button" className="to-end" onClick={() => jump(total)}>{t("toEnd")}</button>
      </nav>
      <div className="sq-bar" aria-hidden="true"><i style={{ transform: `scaleX(${(index + 1) / total})` }} /></div>
    </>
  );
}

/** Layar sebelum mengirim: soal mana yang sudah terisi dan mana yang kosong. */
export function Review({ title, questions, answers, net, heading, onGo, onFinish }: Asked & { title: string; net: Net; heading: Heading; onGo: (n: number) => void; onFinish: () => void }) {
  const t = useStudent();
  const blank = questions.filter((q) => !answers[q.id]).length;
  return (
    <main className="sq">
      <StudentTop title={title} onBack={() => onGo(questions.length - 1)} />
      <div className="sq-body sq-slide">
        <h1 ref={heading} tabIndex={-1}>{t("review")}</h1>
        <p>{blank ? t("someBlank", { n: blank }) : t("allAnswered")}</p>
        <div className="sq-review">
          {questions.map((q, n) => (
            <button key={q.id} type="button" className={answers[q.id] ? "" : "blank"} aria-label={`${t("goto", { n: n + 1 })}. ${t(answers[q.id] ? "answered" : "blank")}`} onClick={() => onGo(n)}>
              {n + 1}<small>{t(answers[q.id] ? "answered" : "blank")}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="sq-foot">
        <NetStatus net={net} />
        <button type="button" className="btn" onClick={onFinish}>{t("finish")}</button>
      </div>
    </main>
  );
}

/** Layar akhir: sedang mengirim, atau sudah terkirim. Tidak pernah menampilkan nilai. */
export function Sent({ title, text, done, net, heading, onAgain, onRetry }: { title: string; text: string; done: boolean; net: Net; heading: Heading; onAgain: () => void; onRetry: () => void }) {
  const t = useStudent();
  return (
    <main className="sq">
      <StudentTop title={title} />
      <div className="sq-body">
        <h1 ref={heading} tabIndex={-1}>{t(done ? "done" : "sending")}</h1>
        <p role="status">{done ? text : t(net === "offline" ? "sendingText" : "saving")}</p>
      </div>
      <div className="sq-foot">
        {done ? (
          <button type="button" className="btn light" onClick={onAgain}>{t("again")}</button>
        ) : (
          net === "offline" && <button type="button" className="btn" onClick={onRetry}>{t("retry")}</button>
        )}
      </div>
    </main>
  );
}
