"use client";

import { holdMath, pick, useLang } from "@/lib/i18n";
import type { PatternView, WrongView } from "@/lib/insight";
import { useSite } from "@/lib/site-text";
import { NumberLine } from "./NumberLine";
import { Lines, useStudent } from "./SheetBody";

/** Tautan kecil yang membuka batas cara membaca hasil di tempat yang sama. */
export function HowToRead() {
  const t = useSite();
  return (
    <details className="how">
      <summary>{t("insight.how")}</summary>
      <p>{t("insight.how1")}</p>
      <p>{t("insight.how2")}</p>
    </details>
  );
}

/** Satu pola: berapa jawaban yang cocok, satu contoh, satu pertanyaan, lalu keadaannya setelah latihan. */
function Pattern({ p }: { p: PatternView }) {
  const t = useSite();
  const { lang } = useLang();
  const { after, example } = p;
  return (
    <>
      <p className="way">{t("insight.match", { n: p.students })} <b>{holdMath(pick(p, "teacher", lang))}.</b></p>
      {example && <p className="muted">{holdMath(t("insight.example", { question: pick(example, "short", lang), answer: pick(example, "text", lang) }))}</p>}
      <p className="ask-class"><span className="muted">{t("insight.ask")}</span> <q>{holdMath(pick(p, "question", lang))}</q></p>
      {after && (
        <p className="after-way">
          <b>{after.still === 0 ? t("insight.afterNone") : t(after.still === 1 ? "insight.afterOne" : "insight.after", { n: after.still })}</b>{" "}
          <span className="muted">{t("insight.afterOf", { n: after.done, total: p.students })}</span>
        </p>
      )}
    </>
  );
}

/** Cara berpikir di balik jawaban salah untuk satu kelas, tepat di bawah "Ulangi dulu". Tidak tampil kalau tidak ada pola yang cukup kuat. */
export function Insight({ patterns: [main, ...others] }: { patterns: PatternView[] }) {
  const t = useSite();
  if (!main) return null;
  return (
    <div className="insight">
      <Pattern p={main} />
      <div className="insight-foot">
        <HowToRead />
        {others.length > 0 && (
          <details className="fold">
            <summary>{t("insight.more")} ({others.length})</summary>
            <ul>{others.map((p) => <li key={p.id}><Pattern p={p} /></li>)}</ul>
          </details>
        )}
      </div>
    </div>
  );
}

function Wrong({ w }: { w: WrongView }) {
  const t = useSite();
  const s = useStudent();
  const { lang } = useLang();
  return (
    <li>
      {w.figure && <NumberLine figure={w.figure} label={s("figure", w.figure)} />}
      <p><Lines text={pick(w.question, "text", lang)} /></p>
      <p><b>{t("detail.answered", { answer: pick(w.answer, "text", lang) })}</b> {holdMath(t("detail.match", { way: pick(w, "teacher", lang) }))}</p>
      {w.still !== null && <p className="muted small">{t(w.still ? "detail.still" : "detail.notStill")}</p>}
    </li>
  );
}

/** Jawaban salah satu siswa: materi yang perlu ia ulang dulu tampil langsung, sisanya tertutup. */
export function WrongAnswers({ wrong, first }: { wrong: WrongView[]; first?: string }) {
  const t = useSite();
  if (!wrong.length) return null;
  const own = wrong.filter((w) => w.skill === first);
  const [shown, rest] = own.length ? [own, wrong.filter((w) => w.skill !== first)] : [wrong, []];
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
