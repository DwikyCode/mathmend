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
/** Pindah ke langkah kedua dan ketiga setelah digulir sejauh ini, dalam tinggi layar. */
const TURNS = [0.5, 1.2];
/** Kembalinya sedikit lebih akhir, supaya guliran kecil di sekitar batas tidak membolak-balik halamannya. */
const SLACK = 0.1;
/** Jeda tanpa guliran selama ini berarti ayunan berikutnya adalah ayunan baru. */
const PAUSE = 140;
/** Loncatan sejauh ini setelah jeda berarti HP-nya sempat tersendat di tengah ayunan, bukan ayunan baru. */
const JOLT = 125;
/** Langkah yang baru muncul tetap terlihat paling sedikit selama ini. */
const REST = 600;
/** Kalau gulirannya tidak pernah berhenti, sebuah langkah tetap terlihat paling sedikit selama ini sebelum berganti. */
const STAY = 1_400;

/**
 * Tiga langkah di halaman depan. Gulirannya hanya memicu; geraknya lalu berjalan sendiri sampai selesai (lihat site.css).
 * Bagiannya tertahan: di laptop setiap langkah berganti ke samping seperti pindah halaman, di HP kartu berikutnya naik menutupi
 * yang sebelumnya. Digulir ke atas, semuanya kembali. Di layar yang terlalu pendek, langkahnya berurutan ke bawah.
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
    let frame = 0;
    let turned = 0;
    let inside = false;
    /** Ayunan ini sudah dipakai untuk masuk ke bagian ini atau untuk satu perpindahan. */
    let spent = false;
    let changed = 0;
    let scrolled = 0;
    let at = scrollY;
    /** Halamannya langsung mendarat di sini, misalnya setelah dimuat ulang, jadi langkahnya langsung mengikuti tempatnya. */
    let landed = true;
    const draw = () => {
      frame = 0;
      const pinned = !calm.matches && wide.matches;
      const stacked = !calm.matches && stack.matches;
      ol.classList.toggle("live", !calm.matches);
      section.classList.toggle("pinned", pinned);
      section.classList.toggle("stacked", stacked);
      const top = section.getBoundingClientRect().top;
      // Jumlah langkah yang sudah dimulai.
      let begun = steps.length;
      if (pinned || stacked) {
        const want = TURNS.filter((t, i) => -top >= (t - (i < turned ? SLACK : 0)) * innerHeight).length;
        const held = top <= 1 && -top <= section.offsetHeight - innerHeight;
        const now = performance.now();
        // Satu ayunan hanya memindahkan satu langkah, jadi guliran kencang tidak melompati langkah mana pun.
        if (!held || landed) turned = want;
        else if (!inside) [spent, changed] = [true, now];
        else if (want !== turned && now - changed > (spent ? STAY : REST)) {
          turned += Math.sign(want - turned);
          [spent, changed] = [true, now];
        }
        inside = held;
        landed = false;
        begun = top > innerHeight * 0.4 ? 0 : 1 + turned;
        ol.style.setProperty("--page", String(Math.max(0, begun - 1)));
      } else if (!calm.matches) {
        const tops = steps.map((li) => li.getBoundingClientRect().top);
        // Di layar yang tinggi, langkah terakhir tetap tercapai saat halamannya habis digulir.
        const rest = document.documentElement.scrollHeight - innerHeight - scrollY;
        const line = Math.max(innerHeight * START, tops[tops.length - 1] - rest + 1);
        begun = tops.filter((y) => y <= line).length;
      }
      steps.forEach((li, i) => {
        li.classList.toggle("on", i < begun);
        li.classList.toggle("past", i < begun - 1);
      });
    };
    const ask = () => { frame ||= requestAnimationFrame(draw); };
    const scroll = () => {
      const now = performance.now();
      if (now - scrolled > PAUSE && Math.abs(scrollY - at) < JOLT) spent = false;
      // Lebih dari satu layar dalam satu gambar: bukan ayunan, walaupun perangkatnya tersendat.
      if (Math.abs(scrollY - at) > innerHeight * 1.2) landed = true;
      scrolled = now;
      at = scrollY;
      ask();
    };
    draw();
    addEventListener("scroll", scroll, { passive: true });
    addEventListener("resize", ask);
    calm.addEventListener("change", ask);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", scroll);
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
