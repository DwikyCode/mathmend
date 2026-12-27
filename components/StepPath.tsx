"use client";

import { useEffect, useRef } from "react";
import { useSite } from "@/lib/site-text";
import { Both } from "./Both";
import { Done } from "./Icons";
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

/** HP: garis dan titik menyala saat sampai di bagian layar ini, dihitung dari atas. */
const LINE = 0.65;
/** Laptop: ketiga langkah berjajar. Mulai lebar ini, sama dengan batas di site.css. */
const WIDE = "(min-width: 861px)";
/** Di layar yang lebih pendek dari ini, bagiannya tidak muat, jadi halamannya tidak ditahan. */
const ROOM = 560;

const part = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Tiga langkah di halaman depan: mendatar di laptop, tegak di HP. Saat digulir ke bawah, garisnya terisi dan langkahnya muncul;
 * saat digulir ke atas, semuanya kembali. Di laptop, bagian ini tertahan sebentar sampai ketiganya muncul.
 * Tanpa JavaScript, atau untuk pengguna yang mengurangi animasi, semua langkah langsung terlihat.
 */
export function StepPath() {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const ol = list.current;
    const section = ol?.closest<HTMLElement>(".steps");
    if (!ol || !section) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const wide = matchMedia(WIDE);
    const steps = [...ol.children] as HTMLElement[];
    const last = steps.length - 1;
    let frame = 0;
    const show = (on: (i: number) => boolean, fill: (i: number) => number) => steps.forEach((li, i) => {
      li.classList.toggle("on", on(i));
      if (i < last) li.style.setProperty("--fill", String(part(fill(i))));
    });
    const draw = () => {
      frame = 0;
      const pinned = !calm.matches && wide.matches && innerHeight >= ROOM;
      ol.classList.toggle("live", !calm.matches);
      section.classList.toggle("pinned", pinned);
      if (calm.matches) return show(() => true, () => 1);
      if (wide.matches) {
        const box = section.getBoundingClientRect();
        const top = ol.getBoundingClientRect().top;
        const gone = pinned ? -box.top / (box.height - innerHeight) : (innerHeight * 0.7 - top) / (innerHeight * 0.6);
        // Sedikit jeda di awal dan di akhir, supaya langkah terakhir sempat dibaca.
        const at = part((gone - 0.04) / 0.8) * last;
        return show((i) => (i ? at >= i : pinned ? box.top <= innerHeight * 0.45 : gone > 0), (i) => at - i);
      }
      const dots = steps.map((li) => { const r = li.querySelector(".path-dot")!.getBoundingClientRect(); return r.top + r.height / 2; });
      // Di layar yang tinggi, langkah terakhir tetap tercapai saat halamannya habis digulir.
      const rest = document.documentElement.scrollHeight - innerHeight - scrollY;
      const line = Math.max(innerHeight * LINE, dots[last] - rest + 1);
      show((i) => dots[i] <= line, (i) => (line - dots[i]) / (dots[i + 1] - dots[i]));
    };
    const ask = () => { frame ||= requestAnimationFrame(draw); };
    draw();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    calm.addEventListener("change", ask);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
      calm.removeEventListener("change", ask);
    };
  }, []);
  return (
    <ol className="path" ref={list}>
      {STEPS.map(([n, title]) => (
        <li key={n} className={`path-step s${n}`}>
          <div className="path-art" aria-hidden="true"><div className="piece"><Piece step={n} /></div></div>
          <span className="path-dot" aria-hidden="true">{n}</span>
          <div className="path-text">
            <h3><Both text={title} /></h3>
            <p><Both text={STEP_TEXT[n]} /></p>
          </div>
        </li>
      ))}
    </ol>
  );
}
