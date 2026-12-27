"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { holdMath, pick, useLang } from "@/lib/i18n";
import { stepPath } from "@/lib/next-action";
import { useSite } from "@/lib/site-text";
import type { StudentQuestion } from "@/lib/types";
import { AnswerTable } from "./AnswerTable";
import { FigureView } from "./FigureView";
import { Fractions } from "./Fractions";
import { Boxed } from "./SheetBody";

/** Tinggi isi satu halaman A4 dengan pinggir 12 mm, dikurangi sedikit karena pembulatan printer. */
const PAGE = 297 - 24 - 5;

/** Pilihan pendek berjajar empat, yang panjang satu per baris, selain itu dua kolom. */
const shape = (lengths: number[]) => { const most = Math.max(...lengths); return most <= 6 ? "row4" : most > 16 ? "wide" : undefined; };

/** Rasio seperti 12 : 20 juga tidak dipotong di ujung baris. */
const hold = (text: string) => holdMath(text).replace(/(?<=\d) : (?=\d)/g, "\u00a0:\u00a0");

type Props = { classId: string; quizId: string; code: string; title: { title_en: string; title_id: string }; /** Versi A, tanpa kunci. */ questions: StudentQuestion[] };

/** Kuis untuk dicetak: soal versi A, lalu tabel jawaban yang disilang siswa. */
export function PrintQuiz({ classId, quizId, code, title, questions }: Props) {
  const t = useSite();
  const { lang } = useLang();
  const name = pick(title, "title", lang);
  const all = useRef<HTMLDivElement>(null);
  const mm = useRef<HTMLSpanElement>(null);
  const [apart, setApart] = useState(false);
  // Kalau semuanya tidak muat di satu halaman, tabel jawabannya pindah utuh ke halaman sendiri.
  useLayoutEffect(() => {
    const measure = () => {
      const [text, table] = all.current!.children;
      setApart(text.scrollHeight + table.scrollHeight > PAGE * (mm.current!.offsetWidth / 100));
    };
    measure();
    let gone = false;
    document.fonts.ready.then(() => !gone && measure());
    return () => { gone = true; };
  }, [lang, questions]);

  return (
    <div className="print-page">
      <div className="print-help">
        <h1>{t("print.title")}</h1>
        <p>{t("print.lead")}</p>
        <ul>
          <li>{t("print.paper")}</li>
          <li>{t(apart ? "print.pagesMore" : "print.pagesOne")}</li>
          <li>{t("print.seats")}</li>
        </ul>
        <div className="row">
          <button type="button" className="btn" onClick={() => window.print()}>{t("print.button")}</button>
          <Link href={`${stepPath(classId, quizId, 2)}/paper`} className="btn light">{t("paper.title")}</Link>
        </div>
      </div>
      <div className="print-frame">
        <span ref={mm} className="mm" aria-hidden="true" />
        <div ref={all} className={apart ? "print-sheet apart" : "print-sheet"}>
          <div>
            <header>
              <h2>{name}</h2>
              <p><b>{t("quiz.version", { v: "A" })}</b> · {t("print.code", { code })}</p>
              <p>{t("print.intro")}</p>
            </header>
            <ol>
              {questions.map((q, n) => (
                <li key={q.id}>
                  <p className="q-text"><b>{n + 1}.</b> <span><Boxed text={hold(pick(q, "text", lang))} /></span></p>
                  {q.figure && <FigureView figure={q.figure} />}
                  <ul className={shape(q.options.map((o) => pick(o, "text", lang).length))}>
                    {q.options.map((o) => <li key={o.id}><b>{o.id.toUpperCase()}.</b> <span><Fractions text={holdMath(pick(o, "text", lang))} /></span></li>)}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
          <AnswerTable title={name} code={code} questions={questions.length} />
        </div>
      </div>
    </div>
  );
}
