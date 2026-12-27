"use client";

import { useEffect, useRef } from "react";
import { useSite } from "@/lib/site-text";
import { Both } from "./Both";
import { Done, Levels, Sheet } from "./Icons";
import { STEPS } from "./StepArt";

/** Penjelasan setiap langkah; nama dan warnanya sama dengan di dashboard. */
const STEP_TEXT = { 1: "home.step1text", 2: "home.step2text", 3: "home.step3text" } as const;

/** Potongan kecil halaman di setiap langkah: soal kuis, hasil kelas, lalu soal latihan. */
function Piece({ step }: { step: 1 | 2 | 3 }) {
  const t = useSite();
  if (step === 2) return (
    <>
      <p><mark>{t("home.pattern")}</mark></p>
      {([["Ayu", "help"], ["Bima", "monitor"], ["Citra", "ready"]] as const).map(([name, level]) => (
        <p key={name} className="piece-row"><span>{name}</span><span className={`level ${level}`}>{t(`level.${level}`)}</span></p>
      ))}
    </>
  );
  const [at, question, options, picked] = step === 1 ? ["4/9", "2 + 3 × 4 = ?", ["14", "24", "9", "20"], 3] as const : ["9/9", "5 + 2 × 3 = ?", ["21", "11", "16", "10"], 1] as const;
  return (
    <>
      <p className="piece-top"><span>{at}</span><i style={{ width: at === "4/9" ? "44%" : "100%" }} /></p>
      <p><b>{question}</b></p>
      <p className="piece-options">
        {options.map((n, i) => <span key={n} className={i !== picked ? undefined : step === 1 ? "picked" : "right"}>{n}{i === picked && step === 3 && <Done />}</span>)}
      </p>
    </>
  );
}

/** Tulisan di saku map, sama seperti map di bagian atas halaman. */
const POCKET = { 1: "home.folderQuiz", 2: "home.folderResults", 3: "home.folderPractice" } as const;

/** Catatan kecil di samping map, hanya di laptop: apa yang didapat guru di langkah itu. */
function Note({ step }: { step: 1 | 2 | 3 }) {
  const t = useSite();
  if (step === 1) return <p className="note-row"><span className="note-ok"><Done /></span><b>{t("home.noteLink")}</b></p>;
  if (step === 2) return <><p className="note-small">{t("insight.ask")}</p><p><b>{t("home.noteAsk")}</b></p></>;
  return (
    <>
      <p><b>Ayu</b></p>
      <p className="note-row">
        <span className="level help">{t("level.help")}</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        <span className="level ready">{t("level.ready")}</span>
      </p>
    </>
  );
}

/** Tegak: sebuah langkah dimulai saat bagian atasnya sampai di sini, dihitung dari atas layar. */
const START = 0.6;
/** Mendatar hanya di layar yang cukup lebar dan cukup tinggi untuk satu halaman penuh. */
const WIDE = "(min-width: 861px) and (min-height: 560px)";
/** HP dan tablet: kartunya bertumpuk di satu tempat, kalau layarnya cukup tinggi untuk satu kartu. */
const STACK = "(max-width: 860px) and (min-height: 540px)";
/** Tempat setiap langkah di bagian yang tertahan, dalam tinggi layar. Jarak sebelum dan sesudahnya sama. */
const GAP = 0.45;
/** Ayunan sejauh ini, dalam tinggi layar, sudah cukup untuk berganti langkah. */
const NUDGE = 0.08;
/** Setiap langkah tetap terlihat paling sedikit selama ini. Langkah kedua dan ketiga sedikit lebih lama daripada yang pertama. */
const REST = [700, 1_150, 1_150];
/** Roda atau trackpad yang diam selama ini, lalu bergerak lagi, berarti ayunan baru. */
const PAUSE = 160;
/** Roda yang diputar tanpa henti tetap berganti langkah setelah selama ini. Usapan jari tidak: sisa lajunya bisa lebih lama dari ini. */
const STAY = 1_500;
/** Gulirannya baru dianggap bukan dari jari, roda, atau tombol kalau ayunan terakhir sudah selama ini. */
const IDLE = 4_000;

/**
 * Tiga langkah di halaman depan. Gulirannya hanya memicu; geraknya lalu berjalan sendiri sampai selesai (lihat site.css).
 * Bagiannya tertahan: di laptop setiap langkah berganti ke samping seperti pindah halaman, di HP kartu berikutnya naik menutupi
 * yang sebelumnya. Satu ayunan jari atau roda memindahkan satu langkah, dan halamannya ditahan sampai ayunan berikutnya, jadi laju
 * ayunan yang kencang tidak melompati langkah. Penahanannya tidak terlihat, karena isinya memang sedang diam di layar.
 * Digulir ke atas, semuanya kembali. Di layar yang terlalu pendek, langkahnya berurutan ke bawah.
 * Tanpa JavaScript, atau untuk pengguna yang mengurangi animasi, semua langkah tegak dan langsung terlihat.
 */
export function StepPath() {
  const t = useSite();
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const ol = list.current;
    const section = ol?.closest<HTMLElement>(".steps");
    if (!ol || !section) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const wide = matchMedia(WIDE);
    const stack = matchMedia(STACK);
    const steps = [...ol.children] as HTMLElement[];
    const last = steps.length - 1;
    let frame = 0;
    const held = () => !calm.matches && (wide.matches || stack.matches);
    /** Langkah yang tampil di bagian yang tertahan. */
    let shown = 0;
    let inside = false;
    /** Ayunan yang sedang berjalan: mulai dari mana, sudah dipakai berganti langkah, atau sedang keluar dari bagian ini. */
    let origin = 0;
    let spent = false;
    let leaving = false;
    /** Gulirannya bukan dari jari, roda, atau tombol, misalnya tautan "Cara kerja". Langkahnya cukup mengikuti tempatnya. */
    let loose = true;
    let changed = 0;
    let scrolled = 0;
    let begun = 0;
    let touched = false;

    const place = () => -section.getBoundingClientRect().top;
    const start = () => {
      [origin, spent, leaving, loose, begun] = [place(), false, false, false, performance.now()];
    };
    const paint = (count: number) => steps.forEach((li, i) => {
      li.classList.toggle("on", i < count);
      li.classList.toggle("past", i < count - 1);
    });
    const hold = (p: number) => {
      const to = GAP * (shown + 1) * innerHeight;
      if (Math.abs(p - to) > 1) scrollBy({ top: to - p, behavior: "instant" });
    };
    /** Berganti atau menahan langkah menurut tempat halamannya. */
    const follow = () => {
      const p = place();
      const end = section.offsetHeight - innerHeight;
      const now = performance.now();
      if (p < 0 || p > end) {
        [inside, leaving, shown] = [false, false, p < 0 ? 0 : last];
      } else if (loose) {
        inside = true;
        shown = Math.min(last, Math.max(0, Math.round(p / innerHeight / GAP) - 1));
      } else if (!inside) {
        // Baru masuk, dari atas atau dari bawah: ayunan ini sudah terpakai.
        [inside, spent, changed] = [true, true, now];
        hold(p);
      } else if (!leaving) {
        const move = p - origin;
        const free = now - changed > (!spent ? REST[shown] : touched ? Infinity : STAY);
        if (free && (spent || Math.abs(move) > NUDGE * innerHeight)) {
          const next = shown + (spent ? Math.sign(p - GAP * (shown + 1) * innerHeight) : Math.sign(move));
          if (next < 0 || next > last) {
            leaving = !spent;
            // Langsung ke tepi bagian ini, supaya keluarnya terasa seketika.
            if (leaving) scrollBy({ top: (next < 0 ? 0 : end) - p, behavior: "instant" });
          }
          else if (next !== shown) [shown, spent, changed] = [next, true, now];
        }
        if (!leaving && (spent || !free)) hold(p);
      }
      paint(p < -0.4 * innerHeight ? 0 : shown + 1);
    };
    const draw = () => {
      frame = 0;
      ol.classList.toggle("live", !calm.matches);
      section.classList.toggle("pinned", !calm.matches && wide.matches);
      section.classList.toggle("stacked", !calm.matches && !wide.matches && stack.matches);
      if (calm.matches) paint(steps.length);
      else if (held()) {
        follow();
        ol.style.setProperty("--page", String(shown));
      } else {
        const tops = steps.map((li) => li.getBoundingClientRect().top);
        // Di layar yang tinggi, langkah terakhir tetap tercapai saat halamannya habis digulir.
        const rest = document.documentElement.scrollHeight - innerHeight - scrollY;
        const line = Math.max(innerHeight * START, tops[last] - rest + 1);
        paint(tops.filter((y) => y <= line).length);
      }
    };
    const ask = () => { frame ||= requestAnimationFrame(draw); };
    const scroll = () => {
      const now = performance.now();
      // Bergerak lagi setelah diam, tanpa ada ayunan baru.
      if (now - scrolled > 400 && begun < scrolled && now - begun > IDLE) loose = true;
      scrolled = now;
      // Langsung, bukan di gambar berikutnya, supaya ayunan kencang tertahan sebelum terlihat keluar.
      if (held()) draw();
      else ask();
    };
    const touch = () => {
      touched = true;
      start();
    };
    let wheeled = 0;
    let pace = 0;
    const wheel = (e: WheelEvent) => {
      const now = performance.now();
      const push = Math.abs(e.deltaY);
      // Trackpad: dorongan baru di tengah sisa laju terlihat dari lajunya yang tiba-tiba naik.
      if (now - wheeled > PAUSE || (push > 40 && push > pace * 2.5)) {
        touched = false;
        start();
      }
      [wheeled, pace] = [now, now - wheeled > PAUSE ? push : pace * 0.7 + push * 0.3];
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Home" || e.key === "End") loose = true;
      else if (!e.repeat) {
        touched = false;
        start();
      }
    };
    const click = (e: MouseEvent) => {
      if ((e.target as Element).closest?.('a[href*="#"]')) loose = true;
    };
    draw();
    const quiet = { passive: true };
    addEventListener("scroll", scroll, quiet);
    addEventListener("touchstart", touch, quiet);
    addEventListener("wheel", wheel, quiet);
    addEventListener("keydown", key);
    addEventListener("click", click);
    addEventListener("resize", ask);
    calm.addEventListener("change", ask);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", scroll);
      removeEventListener("touchstart", touch);
      removeEventListener("wheel", wheel);
      removeEventListener("keydown", key);
      removeEventListener("click", click);
      removeEventListener("resize", ask);
      calm.removeEventListener("change", ask);
    };
  }, []);
  return (
    <ol className="path" ref={list}>
      {STEPS.map(([n, title]) => (
        <li key={n} className={`path-step s${n}`}>
          <span className="path-dot" aria-hidden="true">{n}</span>
          <div className="path-page">
            <span className="path-big" aria-hidden="true">{n}</span>
            <div className="path-text">
              <h3><Both text={title} /></h3>
              <p><Both text={STEP_TEXT[n]} /></p>
            </div>
            {/* Map kertas seperti di bagian atas halaman; kertasnya keluar saat langkahnya dimulai. */}
            <div className="path-map" aria-hidden="true">
              <i className="map-back">
                <svg viewBox="0 0 34 352" preserveAspectRatio="xMaxYMin slice" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => <path key={k} d={`M33 ${k * 44}q-24 22 0 44M33 ${k * 44}q-10 22 0 44`} />)}
                </svg>
              </i>
              <i className="map-second" />
              <div className="piece"><Piece step={n} /></div>
              <i className="map-front"><span>{n === 2 ? <Levels /> : <Sheet />}{t(POCKET[n])}</span></i>
              <div className="map-note"><Note step={n} /></div>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
