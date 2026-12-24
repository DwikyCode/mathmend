"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useSite, type SiteKey } from "@/lib/site-text";
import { Both } from "./Both";
import { DemoButton } from "./DemoButton";
import { Levels, Mark, Sheet } from "./Icons";
import { LangToggle } from "./LangToggle";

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

/** Satu langkah guru: nomor, judul, satu dua kalimat, dan gambar kecil. */
function Step({ n, title, text, children }: { n: number; title: SiteKey; text: SiteKey; children: ReactNode }) {
  return (
    <li className="card reveal">
      <div>
        <span className="step-no" aria-hidden="true">{n}</span>
        <h3><Both text={title} /></h3>
        <p><Both text={text} /></p>
      </div>
      <svg viewBox="0 0 240 130" aria-hidden="true">{children}</svg>
    </li>
  );
}

export function Home() {
  const t = useSite();
  return (
    <div className="home">
      <header className="wrap">
        <div className="home-nav">
          <Link href="/" className="brand" aria-label="MathMend"><Mark /><span>MathMend</span></Link>
          <nav aria-label={t("nav.menu")}>
            <a href="#how"><Both text="nav.how" /></a>
            <LangToggle label={t("lang.label")} />
            <Link href="/classes" className="btn light"><Both text="nav.open" /></Link>
          </nav>
        </div>
      </header>
      <main>
        <div className="hero-bg">
          <div className="wrap hero">
            <h1 className="rise"><Both text="home.title" /></h1>
            <Folder side="left" label={t("home.folderQuiz")} icon={<Sheet />}>
              <div className="sheet-row top"><span>4/9</span><span>{t("sample")}</span></div>
              <div className="sheet-row question"><mark>96 ÷ 4 = ?</mark></div>
              {["22", "26", "92", "24"].map((n, i) => (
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
              {([["Ayu", "help"], ["Bima", "monitor"], ["Citra", "ready"], ["Dewi", "monitor"], ["Eko", "ready"]] as const).map(([name, level]) => (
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
              <Step n={1} title="home.step1" text="home.step1text">
                {[0, 1, 2].map((r) => [0, 1, 2].map((c) => (
                  <g key={`${r}${c}`} transform={`translate(${30 + c * 66} ${4 + r * 42})`}>
                    <rect width="48" height="34" rx="9" fill="#fff" />
                    {(r + c) % 3 !== 1 && <path d="M16 18l6 6 11-13" fill="none" stroke="#1d2b64" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />}
                  </g>
                )))}
              </Step>
              <Step n={2} title="home.step2" text="home.step2text">
                {["#d4574b", "#ffd34d", "#3f9a75"].map((color, r) => (
                  <g key={color} transform={`translate(20 ${4 + r * 42})`}>
                    <rect width="200" height="34" rx="9" fill="#fff" />
                    <path d="M18 17h64" stroke="#1d2b64" strokeWidth="5" strokeLinecap="round" />
                    <rect x="126" y="9" width="58" height="16" rx="8" fill={color} />
                  </g>
                ))}
              </Step>
              <Step n={3} title="home.step3" text="home.step3text">
                <rect x="58" y="2" width="124" height="126" rx="10" fill="#fff" opacity=".14" />
                <path d="M78 24h84M78 40h58" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".55" />
                {[68, 100].map((y) => (
                  <g key={y}>
                    <circle cx="87" cy={y} r="9" fill="#ffd34d" />
                    <path d={`M108 ${y}h54`} stroke="#fff" strokeWidth="5" strokeLinecap="round" />
                  </g>
                ))}
              </Step>
            </ol>
          </section>
          <footer className="home-foot"><Both text="home.note" /></footer>
        </div>
      </main>
    </div>
  );
}
