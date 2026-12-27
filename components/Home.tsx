"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useSite } from "@/lib/site-text";
import { Both } from "./Both";
import { DemoButton } from "./DemoButton";
import { Levels, Mark, Sheet } from "./Icons";
import { LangToggle } from "./LangToggle";
import { STEPS, StepArt } from "./StepArt";

/** Map kertas. Sisi kiri dan kanan saling bercermin dengan ukuran yang sama. */
function Folder({ side, label, icon, children }: { side: "left" | "right"; label: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div className={`folder ${side} rise d2`} aria-hidden="true">
      <svg className="folder-back" viewBox="0 0 280 330" preserveAspectRatio="xMaxYMin slice">
        <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => <path key={n} d={`M279 ${18 + n * 44}q-24 22 0 44M279 ${18 + n * 44}q-10 22 0 44`} />)}
        </g>
      </svg>
      <div className="folder-sheet">{children}</div>
      <div className="folder-front"><div className="folder-pocket">{icon}{label}</div></div>
    </div>
  );
}

/** Penjelasan setiap langkah; nama dan gambarnya sama dengan di dashboard. */
const STEP_TEXT = { 1: "home.step1text", 2: "home.step2text", 3: "home.step3text" } as const;

/** `known`: browser ini masih menyimpan sesi guru. */
export function Home({ known }: { known: boolean }) {
  const t = useSite();
  return (
    <div className="home">
      <header className="wrap">
        <div className="home-nav">
          <Link href="/" className="brand" aria-label="MathMend"><Mark /><span>MathMend</span></Link>
          <nav aria-label={t("nav.menu")}>
            <a href="#how"><Both text="nav.how" /></a>
            <LangToggle label={t("lang.label")} />
            <Link href={known ? "/classes" : "/sign-in"} className="btn light"><Both text={known ? "nav.classes" : "nav.open"} /></Link>
          </nav>
        </div>
      </header>
      <main>
        <div className="hero-bg">
          <div className="wrap hero">
            <h1 className="rise"><Both text="home.title" /></h1>
            <Folder side="left" label={t("home.folderQuiz")} icon={<Sheet />}>
              <div className="sheet-row top"><span>4/9</span><span>{t("sample")}</span></div>
              <div className="sheet-row question"><mark>2 + 3 × 4 = ?</mark></div>
              {["14", "24", "9", "20"].map((n, i) => (
                <div key={n} className="sheet-row option">
                  <b>{"ABCD"[i]}</b>{n}
                  {i === 3 && <svg viewBox="0 0 90 40"><path d="M60 5C34 0 5 6 4 20s26 17 48 14 36-14 30-22S52 3 32 8" /></svg>}
                </div>
              ))}
            </Folder>
            <div className="hero-mid rise d1">
              <p className="hero-lead"><Both text="home.lead" /></p>
              <div className="hero-actions">
                <DemoButton><Both text="home.demo" /></DemoButton>
                <Link href="/classes/new" className="btn light"><Both text="home.cta" /></Link>
              </div>
              <p className="muted small"><Both text="home.demoNote" /></p>
            </div>
            <Folder side="right" label={t("home.folderResults")} icon={<Levels />}>
              <div className="sheet-row top"><span>7A</span><span>{t("sample")}</span></div>
              <div className="sheet-row pattern"><mark>{t("home.pattern")}</mark></div>
              {([["Ayu", "help"], ["Bima", "monitor"], ["Citra", "ready"]] as const).map(([name, level]) => (
                <div key={name} className="sheet-row"><span>{name}</span><span className={`level ${level}`}>{t(`level.${level}`)}</span></div>
              ))}
            </Folder>
          </div>
        </div>
        <div className="wrap">
          <section className="steps" id="how">
            <div className="steps-head reveal">
              <h2><Both text="home.stepsTitle" /></h2>
              <p><Both text="home.stepsText" /></p>
            </div>
            <ol className="cards">
              {STEPS.map(([n, title]) => (
                <li key={n} className="card reveal">
                  <div>
                    <span className="step-no" aria-hidden="true">{n}</span>
                    <h3><Both text={title} /></h3>
                    <p><Both text={STEP_TEXT[n]} /></p>
                  </div>
                  <StepArt step={n} />
                </li>
              ))}
            </ol>
          </section>
          <footer className="home-foot"><Both text="home.note" /></footer>
        </div>
      </main>
    </div>
  );
}
