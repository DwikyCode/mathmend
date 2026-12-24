"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useSite } from "@/lib/site-text";
import { Both } from "./Both";
import { DemoButton } from "./DemoButton";
import { Clock, Levels, Mark, Sheet, Tick } from "./Icons";
import { LangToggle } from "./LangToggle";

function Hops({ start, next, label }: { start: string; next: string; label: string }) {
  return (
    <svg className="hop" viewBox="0 0 440 150" role="img" aria-label={label}>
      <path d="M14 104H426" className="nl-axis" />
      {[60, 160, 260, 370].map((x) => <path key={x} d={`M${x} 96v16`} className="nl-axis" />)}
      <path d="M60 92q50-54 100 0M160 92q50-54 100 0M260 92q55-60 110 0" fill="none" stroke="#1d2b64" strokeWidth="2" strokeDasharray="5 6" strokeLinecap="round" />
      <circle cx="60" cy="104" r="7" fill="#fff" stroke="#1d2b64" strokeWidth="2" />
      <circle cx="160" cy="104" r="10" fill="#ffd34d" stroke="#1d2b64" strokeWidth="2" />
      <circle cx="260" cy="104" r="7" fill="#fff" stroke="#1d2b64" strokeWidth="2" />
      <rect x="358" y="92" width="24" height="24" rx="6" fill="#1d2b64" />
      <text x="160" y="140">{start}</text>
      <text x="370" y="140">{next}</text>
    </svg>
  );
}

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
              <Both as="div">
                {(say) => (
                  <ul className="points">
                    {(["home.point1", "home.point2", "home.point3"] as const).map((k) => <li key={k}><Tick />{say(k)}</li>)}
                  </ul>
                )}
              </Both>
              <div className="hero-actions">
                <DemoButton><Both text="home.demo" /></DemoButton>
                <Link href="/classes/new" className="btn light"><Both text="home.cta" /></Link>
              </div>
              <p className="muted small"><Both text="home.demoNote" /></p>
              <p><Both text="home.lead" /></p>
              <Hops label={t("home.line")} start={t("home.lineStart")} next={t("home.lineNext")} />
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
          <ul className="band reveal">
            <li><Sheet /><div><strong><Both text="home.band1" /></strong><span><Both text="home.band1text" /></span></div></li>
            <li><Levels /><div><strong><Both text="home.band2" /></strong><span><Both text="home.band2text" /></span></div></li>
            <li><Clock /><div><strong><Both text="home.band3" /></strong><span><Both text="home.band3text" /></span></div></li>
          </ul>
          <section className="steps" id="how">
            <div className="steps-head reveal">
              <h2><Both text="home.stepsTitle" /></h2>
              <p><Both text="home.stepsText" /></p>
              <Link href="/classes" className="btn light"><Both text="nav.open" /></Link>
            </div>
            <ol className="cards">
              <li className="card reveal">
                <div><h3><Both text="home.step1" /></h3><p><Both text="home.step1text" /></p></div>
                <svg viewBox="0 0 240 130" aria-hidden="true">
                  {[0, 1, 2].map((r) => [0, 1, 2].map((c) => (
                    <g key={`${r}${c}`} transform={`translate(${30 + c * 66} ${4 + r * 42})`}>
                      <rect width="48" height="34" rx="9" fill="#fff" />
                      {(r + c) % 3 !== 1 && <path d="M16 18l6 6 11-13" fill="none" stroke="#1d2b64" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />}
                    </g>
                  )))}
                </svg>
              </li>
              <li className="card reveal">
                <div><h3><Both text="home.step2" /></h3><p><Both text="home.step2text" /></p></div>
                <svg viewBox="0 0 240 130" aria-hidden="true">
                  <path d="M4 92h44M192 92h44" stroke="#1d2b64" strokeWidth="6" strokeLinecap="round" />
                  <path d="M48 92Q120 6 192 92" fill="none" stroke="#1d2b64" strokeWidth="6" strokeLinecap="round" />
                  <path d="M48 92h144M78 90V64M106 90V51M134 90V51M162 90V64" stroke="#1d2b64" strokeWidth="3" strokeDasharray="1 7" strokeLinecap="round" />
                  <circle cx="26" cy="76" r="9" fill="#ffd34d" stroke="#1d2b64" strokeWidth="3" />
                </svg>
              </li>
              <li className="card reveal">
                <div><h3><Both text="home.step3" /></h3><p><Both text="home.step3text" /></p></div>
                <svg viewBox="0 0 240 130" aria-hidden="true">
                  {[0, 1].map((r) => (
                    <g key={r} transform={`translate(20 ${10 + r * 58})`}>
                      <rect width="200" height="46" rx="12" fill="#fff" opacity=".14" />
                      <circle cx="26" cy="23" r="11" fill="#ffd34d" />
                      <path d="M54 23h118" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
                    </g>
                  ))}
                </svg>
              </li>
            </ol>
          </section>
          <footer className="home-foot"><Both text="home.note" /></footer>
        </div>
      </main>
    </div>
  );
}
