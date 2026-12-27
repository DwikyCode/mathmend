"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";
import { holdMath, pick, useLang } from "@/lib/i18n";
import type { Net } from "@/lib/quiz-sync";
import type { Task } from "@/lib/results";
import type { Answers, StudentQuestion } from "@/lib/types";
import { LangToggle } from "./LangToggle";
import { FigureView } from "./FigureView";
import { Fractions } from "./Fractions";
import { Boxed, useStudent } from "./SheetBody";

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

/** Saat pindah layar: kembali ke atas dan beri tahu pembaca layar lewat judulnya. `late` untuk tahap yang muncul setelah tahap lain. */
export function useScreen(place: string, late = false): RefObject<HTMLHeadingElement | null> {
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(late ? "" : place);
  useEffect(() => {
    if (first.current === place) return;
    first.current = place;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [place]);
  return heading;
}

/** Kelas demo: alamat halaman gurunya, kalau kelas itu memang milik pengunjung ini. */
export type Demo = { teacher?: string };
/** `task` hanya diisi di kelas demo, untuk nama yang tampil di layar pilih nama; kelas sungguhan tidak menampilkan keadaan siswa lain. */
export type StudentName = { id: string; name: string; task?: Task; /** Materi latihannya. */ skill?: string | null };

type PickProps = {
  title: string; head: string; before: string; start?: string; warning?: string; ready: boolean;
  students: StudentName[]; picked: string | null; onPick: (id: string) => void; onStart: () => void;
  heading: RefObject<HTMLHeadingElement | null>;
  /** Diisi jika belum atau tidak lagi dibuka guru. */
  closed?: { title: string; text: string };
  /** Penjelasan untuk nama yang dipilih, di bawah daftarnya supaya daftarnya tidak bergeser. */
  about?: ReactNode;
  children: ReactNode;
};

/** Layar pertama siswa: penjelasan singkat lalu memilih nama. */
export function PickName({ title, head, before, start, warning, ready, students, picked, onPick, onStart, heading, closed, about, children }: PickProps) {
  const t = useStudent();
  const chosen = students.find((s) => s.id === picked);
  return (
    <main className="sq">
      <StudentTop title={title} />
      <div className="sq-body">
        {closed && <p className="sq-note">{before}</p>}
        <h1 ref={heading} tabIndex={-1}>{closed?.title ?? head}</h1>
        {warning && <p className="sq-warn" role="alert">{warning}</p>}
        {closed ? (
          !warning && <p>{closed.text}</p>
        ) : (
          <>
            {children}
            <h2>{t("who")}</h2>
            {students.length === 0 && <p>{t("noStudents")}</p>}
            <div className="sq-names">
              {students.map((s) => (
                <button key={s.id} type="button" disabled={!ready || s.task === "done"} aria-pressed={picked === s.id} onClick={() => onPick(s.id)}>
                  {s.name}{s.task && <small>{t(`task.${s.task}`)}</small>}
                </button>
              ))}
            </div>
            {about}
          </>
        )}
      </div>
      {!closed && (
        <div className="sq-foot">
          <button type="button" className="btn" disabled={!chosen} onClick={onStart}>{chosen ? (start ?? t("startAs", { name: chosen.name })) : t("start")}</button>
        </div>
      )}
    </main>
  );
}

type Heading = RefObject<HTMLHeadingElement | null>;

export function NetStatus({ net }: { net: Net }) {
  const t = useStudent();
  return <p className={net === "offline" || net === "paused" ? "sq-net off" : "sq-net"} role="status">{t(net)}</p>;
}

/** Satu soal dengan pilihan A-D. Ketuk pilihan yang sama lagi untuk mengosongkannya. */
export function Question({ q, answers, onChange, heading }: { q: StudentQuestion; answers: Answers; onChange: (next: Answers) => void; heading: Heading }) {
  const t = useStudent();
  const { lang } = useLang();
  const text = pick(q, "text", lang);
  // Soal panjang dengan pilihan pendek: di layar pendek, pilihannya berjajar dua kolom supaya D tidak tersembunyi.
  const tight = (q.figure || text.length > 90) && q.options.every((o) => pick(o, "text", lang).length <= 8);
  return (
    <>
      <div className="sq-card">
        <h1 ref={heading} tabIndex={-1} style={{ margin: 0, font: "inherit", outline: "none", boxShadow: "none" }}><Boxed text={holdMath(text)} /></h1>
        {q.figure && <FigureView figure={q.figure} />}
      </div>
      <div className={tight ? "sq-opts tight" : "sq-opts"}>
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
              <span aria-hidden="true">{o.id.toUpperCase()}</span><Fractions text={pick(o, "text", lang)} />
            </button>
          );
        })}
      </div>
    </>
  );
}

type Asked = { questions: StudentQuestion[]; answers: Answers };

/** Nomor semua soal, selalu terlihat: biru kalau sudah terisi, bergaris putus-putus kalau kosong. */
export function QuestionNumbers({ questions, answers, index, onGo }: Asked & { index: number; onGo: (n: number) => void }) {
  const t = useStudent();
  const total = questions.length;
  return (
    <>
      <p className="sq-at">{t("question")} <strong>{index + 1}/{total}</strong></p>
      {/* Satu baris untuk kuis 9 soal; kuis yang lebih panjang dibagi dua baris. */}
      <nav className="sq-nums" style={{ "--n": total > 9 ? Math.ceil(total / 2) : total } as CSSProperties} aria-label={t("numbers")}>
        {questions.map((q, n) => (
          <button key={q.id} type="button" className={answers[q.id] ? "full" : undefined} aria-current={n === index ? "step" : undefined} aria-label={`${t("goto", { n: n + 1 })}. ${t(answers[q.id] ? "answered" : "blank")}`} onClick={() => n !== index && onGo(n)}>{n + 1}</button>
        ))}
      </nav>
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
        <p>{t("someBlank", { n: blank })}</p>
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

/** Jawaban sedang dikirim. Kalau internet putus, siswa tetap di layar ini sampai jawabannya sampai. */
export function Sending({ title, net, heading, onRetry }: { title: string; net: Net; heading: Heading; onRetry: () => void }) {
  const t = useStudent();
  return (
    <main className="sq">
      <StudentTop title={title} />
      <div className="sq-body">
        <h1 ref={heading} tabIndex={-1}>{t("sending")}</h1>
        <p role="status">{t(net === "offline" ? "sendingText" : net === "paused" ? "paused" : "saving")}</p>
      </div>
      <div className="sq-foot">{(net === "offline" || net === "paused") && <button type="button" className="btn" onClick={onRetry}>{t("retry")}</button>}</div>
    </main>
  );
}

/** Ucapan setelah menyelesaikan sesuatu: centang yang digambar sebentar. Sama untuk semua siswa. */
export const Cheer = () => (
  <svg className="sq-cheer" viewBox="0 0 120 120" aria-hidden="true">
    {["M60 4v12", "M104 26l-9 8", "M112 74l-12-3", "M16 26l9 8", "M8 74l12-3"].map((d, i) => <path key={d} className="ray" d={d} stroke={i % 2 ? "#3f9a75" : "#ffd34d"} />)}
    <circle cx="60" cy="64" r="36" fill="#17694a" />
    <path className="tick" d="M43 65l12 12 23-25" pathLength="1" />
  </svg>
);

/** Tombol di kelas demo setelah satu siswa selesai. */
export function DemoNext({ demo, onAgain }: { demo: Demo; onAgain: () => void }) {
  const t = useStudent();
  return (
    <div className="sq-acts">
      {demo.teacher && <a className="btn" href={demo.teacher}>{t("toTeacher")}</a>}
      <button type="button" className={demo.teacher ? "btn light" : "btn"} onClick={onAgain}>{t("tryAnother")}</button>
    </div>
  );
}

/** Layar tanpa soal, dengan pesan dan tombolnya di tengah. Tidak pernah menampilkan nilai. */
export function Rest({ title, head, heading, onAgain, cheer, children }: { title: string; head: string; heading: Heading; onAgain?: () => void; cheer?: ReactNode; children: ReactNode }) {
  const t = useStudent();
  return (
    <main className="sq">
      <StudentTop title={title} />
      <div className="sq-body sq-center">
        {cheer}
        <h1 ref={heading} tabIndex={-1}>{head}</h1>
        {children}
      </div>
      {onAgain && <div className="sq-foot"><button type="button" className="sq-again" onClick={onAgain}>{t("again")}</button></div>}
    </main>
  );
}
