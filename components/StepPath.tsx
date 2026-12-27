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

/** Garis dan titik menyala saat sampai di bagian layar ini, dihitung dari atas. */
const LINE = 0.65;

/**
 * Tiga langkah di halaman depan. Saat digulir ke bawah, garisnya terisi dan langkahnya muncul; saat digulir ke atas, semuanya kembali.
 * Tanpa JavaScript, atau untuk pengguna yang mengurangi animasi, semua langkah langsung terlihat.
 */
export function StepPath() {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const ol = list.current;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    if (!ol) return;
    const steps = [...ol.children] as HTMLElement[];
    let frame = 0;
    const draw = () => {
      frame = 0;
      ol.classList.toggle("live", !calm.matches);
      const dots = steps.map((li) => { const r = li.querySelector(".path-dot")!.getBoundingClientRect(); return r.top + r.height / 2; });
      // Di layar yang tinggi, langkah terakhir tetap tercapai saat halamannya habis digulir.
      const rest = document.documentElement.scrollHeight - innerHeight - scrollY;
      const line = Math.max(innerHeight * LINE, dots[dots.length - 1] - rest + 1);
      steps.forEach((li, i) => {
        li.classList.toggle("on", dots[i] <= line);
        if (calm.matches) li.style.removeProperty("--fill");
        else if (i < steps.length - 1) li.style.setProperty("--fill", String(Math.min(1, Math.max(0, (line - dots[i]) / (dots[i + 1] - dots[i])))));
      });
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
