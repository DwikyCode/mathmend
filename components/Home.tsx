"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useSite } from "@/lib/site-text";
import { Both } from "./Both";
import { DemoButton } from "./DemoButton";
import { Levels, Mark, Sheet } from "./Icons";
import { LangToggle } from "./LangToggle";
import { StepPath } from "./StepPath";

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
              <div className="sheet-row pattern"><span><mark>{t("home.pattern")}</mark></span></div>
              {([["Ayu", "help"], ["Bima", "monitor"], ["Citra", "ready"]] as const).map(([name, level]) => (
                <div key={name} className="sheet-row"><span>{name}</span><span className={`level ${level}`}>{t(`level.${level}`)}</span></div>
              ))}
            </Folder>
          </div>
          <a href="#how" className="hero-down">{t("nav.how")}<span aria-hidden="true">↓</span></a>
        </div>
        <section className="steps" id="how">
          <div className="steps-pin">
            <div className="wrap steps-head">
              <h2><Both text="home.stepsTitle" /></h2>
              <p><Both text="home.stepsText" /></p>
            </div>
            <StepPath />
          </div>
        </section>
      </main>
      <footer className="home-foot">
        <div className="wrap">
          <div className="foot-call">
            <div>
              <h2><Both text="foot.title" /></h2>
              <p><Both text="foot.scope" /></p>
            </div>
            <div className="hero-actions">
              <DemoButton><Both text="home.demo" /></DemoButton>
              <Link href="/classes/new" className="btn light"><Both text="home.cta" /></Link>
            </div>
          </div>
          <div className="foot-end">
            <span className="brand"><Mark /><span>MathMend</span></span>
            <p><Both text="home.note" /></p>
            <nav aria-label={t("foot.links")}>
              <a href="#how"><Both text="nav.how" /></a>
              <Link href="/about"><Both text="nav.about" /></Link>
              <Link href={known ? "/classes" : "/sign-in"}><Both text={known ? "nav.classes" : "nav.open"} /></Link>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
