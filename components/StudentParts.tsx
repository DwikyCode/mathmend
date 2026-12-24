"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { LangToggle } from "./LangToggle";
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

type Pick = {
  title: string; before: string; warning?: string; ready: boolean;
  students: { id: string; name: string }[]; picked: string | null; onPick: (id: string) => void; onStart: () => void;
  heading: RefObject<HTMLHeadingElement | null>;
  /** Diisi jika belum atau tidak lagi dibuka guru. */
  closed?: { title: string; text: string };
  children: ReactNode;
};

/** Layar pertama siswa: penjelasan singkat lalu memilih nama. */
export function PickName({ title, before, warning, ready, students, picked, onPick, onStart, heading, closed, children }: Pick) {
  const t = useStudent();
  const chosen = students.find((s) => s.id === picked);
  return (
    <main className="sq">
      <StudentTop title={title} />
      <div className="sq-body">
        <p className="sq-note">{before}</p>
        <h1 ref={heading} tabIndex={-1}>{closed?.title ?? title}</h1>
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
