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
/** Usapan jari sejauh ini, dalam piksel, berarti maju atau mundur satu langkah. */
const SWIPE = 36;
/** Setiap langkah tetap terlihat paling sedikit selama ini. Usapan yang lebih cepat disimpan dan dijalankan sesudahnya. */
const REST = [700, 1_150, 1_150];
/** Roda atau trackpad yang diam selama ini, lalu bergerak lagi, berarti ayunan baru. */
const PAUSE = 160;
/** Roda yang diputar tanpa henti tetap berganti langkah setelah selama ini. */
const STAY = 1_500;

/**
 * Tiga langkah di halaman depan. Gulirannya hanya memicu; geraknya lalu berjalan sendiri sampai selesai (lihat site.css).
 * Bagiannya tertahan: di laptop setiap langkah berganti ke samping seperti pindah halaman, di HP kartu berikutnya naik menutupi
 * yang sebelumnya. Satu ayunan jari atau roda memindahkan satu langkah.
 * Selama tertahan, ayunannya dibaca langsung dan halamannya tidak ikut bergulir. Halaman tidak pernah ditarik balik saat sedang
 * bergulir, karena di iPhone itu bertabrakan dengan guliran bawaannya. Laju ayunan yang datang dari luar dihentikan sekali saat
 * masuk, setelah jarinya diangkat; sisanya habis di ruang tertahan.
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
    let changed = 0;
    /** Ayunan yang datang sebelum langkahnya cukup lama terlihat. */
    let waiting = 0;
    /** Sedang dibawa keluar dari bagian ini. */
    let leaving = 0;
    /** Dibawa oleh tautan atau tombol, bukan ayunan: langkahnya cukup mengikuti tempatnya. */
    let loose = true;
    let finger = false;
    /** Laju dari luar masih perlu dihentikan sejak masuk. */
    let rushing = false;
    let brake = 0;

    const place = () => -section.getBoundingClientRect().top;
    const room = () => section.offsetHeight - innerHeight;
    const paint = (count: number) => steps.forEach((li, i) => {
      li.classList.toggle("on", i < count);
      li.classList.toggle("past", i < count - 1);
    });
    /** Mematikan sisa laju ayunan: halamannya dikunci sebentar, lalu dibuka lagi. Isinya sedang diam, jadi tidak terlihat. */
    const stop = () => {
      const root = document.documentElement;
      root.style.overflow = "hidden";
      scrollBy({ top: room() * 0.4 - place(), behavior: "instant" });
      clearTimeout(brake);
      brake = window.setTimeout(() => root.style.removeProperty("overflow"), 120);
    };
    const draw = () => {
      frame = 0;
      ol.classList.toggle("path-live", !calm.matches);
      section.classList.toggle("pinned", !calm.matches && wide.matches);
      section.classList.toggle("stacked", !calm.matches && !wide.matches && stack.matches);
      if (calm.matches) return paint(steps.length);
      if (!held()) {
        const tops = steps.map((li) => li.getBoundingClientRect().top);
        // Di layar yang tinggi, langkah terakhir tetap tercapai saat halamannya habis digulir.
        const rest = document.documentElement.scrollHeight - innerHeight - scrollY;
        const line = Math.max(innerHeight * START, tops[last] - rest + 1);
        return paint(tops.filter((y) => y <= line).length);
      }
      const p = place();
      if (p < 0 || p > room()) {
        // Di luar: yang terlihat di tepi adalah langkah pertama atau terakhir.
        [inside, waiting, leaving, rushing] = [false, 0, 0, false];
        shown = p < 0 ? 0 : last;
      } else {
        if (loose) shown = Math.round((p / room()) * last);
        const now = performance.now();
        if (!inside) [inside, changed, rushing] = [true, now, !loose];
        if (rushing && !finger) {
          rushing = false;
          stop();
        }
      }
      paint(p < -0.4 * innerHeight ? 0 : shown + 1);
      ol.style.setProperty("--page", String(shown));
    };
    const ask = () => { frame ||= requestAnimationFrame(draw); };

    /** Keluar ke atas atau ke bawah. Sisa ruang tertahan dilewati dulu, karena di situ tidak ada yang terlihat bergerak. */
    const leave = (way: number) => {
      const edge = scrollY - place() + (way < 0 ? 0 : room());
      leaving = performance.now();
      scrollTo({ top: edge, behavior: "instant" });
      scrollTo({ top: edge + way * innerHeight * 0.85, behavior: "smooth" });
    };
    const go = (way: number) => {
      const now = performance.now();
      if (now - leaving < 700) return;
      const wait = REST[shown] - (now - changed);
      if (wait > 0) {
        if (!waiting) setTimeout(() => {
          const next = waiting;
          waiting = 0;
          if (next && inside) go(next);
        }, wait + 10);
        waiting = way;
        return;
      }
      const next = shown + way;
      if (next < 0 || next > last) return leave(way);
      [shown, changed] = [next, now];
      ask();
    };
    const steering = () => held() && inside && place() >= 0 && place() <= room();

    const hand = (e: TouchEvent) => {
      finger = e.touches.length > 0;
      // Usapan berikutnya sudah dibaca langsung, jadi tidak ada lagi laju yang perlu dihentikan.
      if (e.type === "touchstart" && inside) rushing = false;
    };
    let from = 0;
    /** Usapan ini dimulai saat bagiannya tertahan, jadi milik langkah-langkah ini sampai jarinya diangkat. */
    let mine = false;
    const down = (e: TouchEvent) => {
      loose = false;
      mine = e.touches.length === 1 && steering();
      from = e.touches[0].clientY;
    };
    const drag = (e: TouchEvent) => {
      if (!mine || e.touches.length !== 1) return;
      if (e.cancelable) e.preventDefault();
      const move = from - e.touches[0].clientY;
      if (from < 0 || Math.abs(move) < SWIPE) return;
      from = -1;
      go(Math.sign(move));
    };

    let wheeled = 0;
    let pace = 0;
    let spent = false;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      loose = false;
      const now = performance.now();
      const push = Math.abs(e.deltaY);
      const fresh = now - wheeled > PAUSE;
      // Trackpad: dorongan baru di tengah sisa laju terlihat dari lajunya yang tiba-tiba naik.
      if (fresh || (push > 40 && push > pace * 2.5)) spent = false;
      [wheeled, pace] = [now, fresh ? push : pace * 0.7 + push * 0.3];
      if (!steering()) return void (spent = true);
      if (e.cancelable) e.preventDefault();
      if (push < 2 || (spent && now - changed < STAY)) return;
      spent = true;
      go(Math.sign(e.deltaY));
    };

    const key = (e: KeyboardEvent) => {
      const down = ["ArrowDown", "PageDown"].includes(e.key) || (e.key === " " && !e.shiftKey);
      const up = ["ArrowUp", "PageUp"].includes(e.key) || (e.key === " " && e.shiftKey);
      loose = !down && !up;
      if (loose || !steering() || (e.target as Element).closest("a, button, input, textarea, select")) return;
      e.preventDefault();
      if (!e.repeat) go(down ? 1 : -1);
    };
    const click = (e: MouseEvent) => {
      if ((e.target as Element).closest('a[href*="#"]')) loose = true;
    };

    draw();
    const live = { passive: false };
    addEventListener("scroll", ask, { passive: true });
    section.addEventListener("touchstart", down, { passive: true });
    section.addEventListener("touchmove", drag, live);
    for (const kind of ["touchstart", "touchend", "touchcancel"] as const) addEventListener(kind, hand, { passive: true });
    addEventListener("wheel", wheel, live);
    addEventListener("keydown", key);
    addEventListener("click", click);
    addEventListener("resize", ask);
    calm.addEventListener("change", ask);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(brake);
      document.documentElement.style.removeProperty("overflow");
      removeEventListener("scroll", ask);
      section.removeEventListener("touchstart", down);
      section.removeEventListener("touchmove", drag);
      for (const kind of ["touchstart", "touchend", "touchcancel"] as const) removeEventListener(kind, hand);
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
