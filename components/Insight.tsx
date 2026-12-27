"use client";

import type { ReactNode } from "react";
import { holdMath, pick, useLang } from "@/lib/i18n";
import type { PatternView, WrongView } from "@/lib/insight";
import { useSite } from "@/lib/site-text";
import { FigureView } from "./FigureView";
import { Fractions } from "./Fractions";
import { Lines } from "./SheetBody";

/** Ke penjelasan lengkap di halaman Tentang. Tab baru, supaya guru tidak kehilangan halaman hasilnya. */
export function AboutLink() {
  const t = useSite();
  return <p><a href="/about#read" target="_blank" aria-label={`${t("about.more")} (${t("about.newTab")})`}>{t("about.more")}</a></p>;
}

/** Batas cara membaca pola jawaban. */
export function HowText() {
  const t = useSite();
  return <><p>{t("insight.how1")}</p><p>{t("insight.how2")}</p></>;
}

/** Tautan kecil yang membuka batas cara membaca hasil di tempat yang sama. */
function HowToRead() {
  const t = useSite();
  return (
    <details className="how">
      <summary>{t("insight.how")}</summary>
      <HowText />
      <AboutLink />
    </details>
  );
}

/** Satu pola: berapa jawaban yang cocok, satu contoh, satu pertanyaan, lalu keadaannya setelah latihan. */
function Pattern({ p, practiced }: { p: PatternView; practiced: boolean }) {
  const t = useSite();
  const { lang } = useLang();
  const { after, example, students: total } = p;
  const done = (n: number) => t(n === 0 ? "insight.doneNone" : n === total ? "insight.doneAll" : n === 1 ? "insight.doneOne" : "insight.done", { n, total });
  const still = (n: number) => t(n === 0 ? "insight.afterNone" : n === 1 ? "insight.afterOne" : "insight.after", { n });
  return (
    <>
      <p className="way">{t(practiced ? "insight.matchQuiz" : "insight.match", { n: total })} <b>{holdMath(pick(p, "teacher", lang))}.</b></p>
      {example && <p className="muted example"><Fractions text={holdMath(pick(example, "text", lang))} /></p>}
      <p className="ask-class"><span className="muted">{t("insight.ask")}</span> <q><Fractions text={holdMath(pick(p, "question", lang))} /></q></p>
      {after && (
        <p className="after-way">
          <span className="muted">{done(after.done)}</span> {after.done > 0 && <b>{still(after.still)}</b>}
        </p>
      )}
    </>
  );
}

/** Cara berpikir di balik jawaban salah untuk satu kelas, tepat di bawah "Ulangi dulu". Tidak tampil kalau tidak ada pola yang cukup kuat. */
export function Insight({ main, practiced, hint }: { main?: PatternView; /** Sudah ada siswa yang selesai latihan, jadi "di kuis" perlu disebut. */ practiced: boolean; /** Ajakan demo, tepat di bawah pola utama. */ hint?: ReactNode }) {
  if (!main) return null;
  return (
    <div className="insight">
      <Pattern p={main} practiced={practiced} />
      {hint}
    </div>
  );
}

/** Di HP, contoh jawaban pola utama ada di "Lihat rincian", supaya kotak polanya cukup berisi pola dan pertanyaannya. */
export function PhoneExample({ main }: { main?: PatternView }) {
  const t = useSite();
  const { lang } = useLang();
  if (!main?.example) return null;
  return (
    <section className="phone-only">
      <h2>{t("insight.example")}</h2>
      <p><Fractions text={holdMath(pick(main.example, "text", lang))} /></p>
    </section>
  );
}

/** Pola selain yang utama, di dalam "Lihat rincian". */
export function OtherPatterns({ patterns, practiced }: { patterns: PatternView[]; practiced: boolean }) {
  const t = useSite();
  if (!patterns.length) return null;
  return (
    <section>
      <h2>{t("insight.more")}</h2>
      <ul className="patterns">{patterns.map((p) => <li key={p.id}><Pattern p={p} practiced={practiced} /></li>)}</ul>
    </section>
  );
}

function Wrong({ w }: { w: WrongView }) {
  const t = useSite();
  const { lang } = useLang();
  return (
    <li>
      {w.figure && <FigureView figure={w.figure} />}
      <p><Lines text={pick(w.question, "text", lang)} /></p>
      <p><b><Fractions text={t("detail.answered", { answer: pick(w.answer, "text", lang) })} /></b> {holdMath(t("detail.match", { way: pick(w, "teacher", lang) }))}</p>
      {w.still !== null && <p className="muted small">{t(w.still ? "detail.still" : "detail.notStill")}</p>}
    </li>
  );
}

/** Jawaban salah satu siswa: yang cocok dengan pola utama kelas paling atas, lalu materi yang perlu ia ulang dulu. Sisanya tertutup. */
export function WrongAnswers({ wrong, first }: { wrong: WrongView[]; first?: string }) {
  const t = useSite();
  if (!wrong.length) return null;
  const own = [...wrong.filter((w) => w.main), ...wrong.filter((w) => !w.main && w.skill === first)];
  const [shown, rest] = own.length ? [own, wrong.filter((w) => !own.includes(w))] : [wrong, []];
  return (
    <section className="wrong">
      <h4>{t("detail.wrong")}</h4>
      <ul>{shown.map((w) => <Wrong key={w.id} w={w} />)}</ul>
      {rest.length > 0 && (
        <details className="fold">
          <summary>{t("detail.moreWrong", { n: rest.length })}</summary>
          <ul>{rest.map((w) => <Wrong key={w.id} w={w} />)}</ul>
        </details>
      )}
      <HowToRead />
    </section>
  );
}
