"use client";

import { pick, useLang } from "@/lib/i18n";
import { useSite } from "@/lib/site-text";
import { HowText } from "./Insight";

/** Hasil uji nilai total kuis 9 soal pada data Eedi: persentase siswa yang kesulitan di topik baru. */
const STRUGGLED = [["0-4", 61], ["5-7", 36], ["8-9", 15]] as const;
/** Sumber data. Judul dan penulisnya disalin dari halaman aslinya, jadi tidak diterjemahkan. */
const EEDI = { label: "Wang et al. (2020), Instructions and Guide for Diagnostic Questions: The NeurIPS 2020 Education Challenge", url: "https://arxiv.org/abs/2007.12061" };

function Source({ label, url }: { label: string; url: string }) {
  const t = useSite();
  return <p className="source"><span className="muted">{t("about.source")}</span> <a href={url} target="_blank" rel="noreferrer">{label}</a></p>;
}

/** Cara membaca hasil, sumber data dan buku, serta pemakaian AI. */
export function About({ book }: { book: { label_en: string; label_id: string; url: string } }) {
  const t = useSite();
  const { lang } = useLang();
  return (
    <article className="about rise">
      <header>
        <h1>{t("about.title")}</h1>
        <p>{t("about.lead")}</p>
      </header>
      <section id="read">
        <h2>{t("insight.how")}</h2>
        <HowText />
        <p>{t("about.read3")}</p>
        <p>{t("results.estimate")} {t("about.read5")}</p>
        <p>{t("about.read4")}</p>
      </section>
      <section>
        <h2>{t("about.data")}</h2>
        <p>{t("about.data1")}</p>
        <p>{t("about.data2")}</p>
        <dl>
          {STRUGGLED.map(([range, p]) => (
            <div key={range}><dt>{t("about.score", { range: range.replace("-", "–") })}</dt><dd>{t("about.hard", { p })}</dd><span className="meter" aria-hidden="true"><i style={{ width: `${p}%` }} /></span></div>
          ))}
        </dl>
        <p>{t("about.data3")}</p>
        <p>{t("about.data4")}</p>
        <Source {...EEDI} />
      </section>
      <section>
        <h2>{t("about.book")}</h2>
        <p>{t("about.book1")}</p>
        <Source label={pick(book, "label", lang)} url={book.url} />
        <p>{t("about.book2")}</p>
      </section>
      <section>
        <h2>{t("about.ai")}</h2>
        {(["about.ai1", "about.ai2", "about.ai3", "about.ai4"] as const).map((key) => <p key={key}>{t(key)}</p>)}
      </section>
    </article>
  );
}
