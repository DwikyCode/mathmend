"use client";

import Link from "next/link";
import { useSite } from "@/lib/site-text";
import { useLang } from "@/lib/i18n";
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

export function Home() {
  const t = useSite();
  const { lang } = useLang();
  return (
    <div className="home">
      <header className="wrap">
        <div className="home-nav">
          <Link href="/" className="brand" aria-label="MathMend"><Mark /><span>MathMend</span></Link>
          <nav aria-label={t("nav.menu")}>
            <a href="#how">{t("nav.how")}</a>
            <LangToggle label={t("lang.label")} />
            <Link href="/classes" className="btn light">{t("nav.open")}</Link>
          </nav>
        </div>
      </header>
      <main>
        <div className="hero-bg">
          <div className="wrap hero">
            <h1 className="rise">{t("home.title")}</h1>
            <div className="scene rise d2" aria-hidden="true">
              <div className="mock">
                <b>4/9</b>
                <div className="mock-bar" />
                <div className="mock-q">{lang === "en" ? "What is 96 ÷ 4?" : "Berapa hasil 96 : 4?"}</div>
                {["22", "26", "92", "24"].map((n, i) => (
                  <div key={n} className={i === 3 ? "mock-o on" : "mock-o"}><b>{"ABCD"[i]}</b>{n}</div>
                ))}
              </div>
            </div>
            <div className="hero-mid rise d1">
              <ul className="points">
                {(["home.point1", "home.point2", "home.point3"] as const).map((k) => <li key={k}><Tick />{t(k)}</li>)}
              </ul>
              <Link href="/classes/new" className="btn">{t("home.cta")}</Link>
              <p>{t("home.lead")}</p>
              <Hops label={t("home.line")} start={t("home.lineStart")} next={t("home.lineNext")} />
            </div>
            <div className="scene right rise d2" aria-hidden="true">
              <div className="mock">
                <div className="mock-tag"><span>7A</span><span>{t("sample")}</span></div>
                <div className="mock-row"><span>Ayu</span><span className="level help">{t("level.help")}</span></div>
                <div className="mock-row"><span>Bima</span><span className="level monitor">{t("level.monitor")}</span></div>
                <div className="mock-row"><span>Citra</span><span className="level ready">{t("level.ready")}</span></div>
                <div className="mock-row"><span>Dewi</span><span className="level monitor">{t("level.monitor")}</span></div>
              </div>
            </div>
          </div>
        </div>
        <div className="wrap">
          <ul className="band reveal">
            <li><Sheet /><div><strong>{t("home.band1")}</strong><span>{t("home.band1text")}</span></div></li>
            <li><Levels /><div><strong>{t("home.band2")}</strong><span>{t("home.band2text")}</span></div></li>
            <li><Clock /><div><strong>{t("home.band3")}</strong><span>{t("home.band3text")}</span></div></li>
          </ul>
          <section className="steps" id="how">
            <div className="steps-head reveal">
              <h2>{t("home.stepsTitle")}</h2>
              <p>{t("home.stepsText")}</p>
              <Link href="/classes" className="btn light">{t("nav.open")}</Link>
            </div>
            <ol className="cards">
              <li className="card reveal">
                <div><h3>{t("home.step1")}</h3><p>{t("home.step1text")}</p></div>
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
                <div><h3>{t("home.step2")}</h3><p>{t("home.step2text")}</p></div>
                <svg viewBox="0 0 240 130" aria-hidden="true">
                  <path d="M4 92h44M192 92h44" stroke="#1d2b64" strokeWidth="6" strokeLinecap="round" />
                  <path d="M48 92Q120 6 192 92" fill="none" stroke="#1d2b64" strokeWidth="6" strokeLinecap="round" />
                  <path d="M48 92h144M78 90V64M106 90V51M134 90V51M162 90V64" stroke="#1d2b64" strokeWidth="3" strokeDasharray="1 7" strokeLinecap="round" />
                  <circle cx="26" cy="76" r="9" fill="#ffd34d" stroke="#1d2b64" strokeWidth="3" />
                </svg>
              </li>
              <li className="card reveal">
                <div><h3>{t("home.step3")}</h3><p>{t("home.step3text")}</p></div>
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
          <footer className="home-foot">{t("home.note")}</footer>
        </div>
      </main>
    </div>
  );
}
