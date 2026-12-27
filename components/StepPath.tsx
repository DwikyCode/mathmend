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

/** Tegak: garis dan titik menyala saat sampai di bagian layar ini, dihitung dari atas. */
const LINE = 0.65;
/** Mendatar hanya di layar yang cukup lebar dan cukup tinggi untuk satu langkah penuh. */
const WIDE = "(min-width: 861px) and (min-height: 560px)";
/** Mendatar: langkah berikutnya mulai jelas sebelum titiknya sampai di tengah layar. */
const EARLY = 0.4;

const part = (n: number) => Math.min(1, Math.max(0, n));

/**
 * Tiga langkah di halaman depan. Di laptop, setiap langkah selebar layar dan bergeser ke samping selama bagiannya tertahan;
 * di HP, langkahnya tegak di sepanjang satu garis. Digulir ke bawah garisnya terisi, digulir ke atas semuanya kembali.
 * Tanpa JavaScript, atau untuk pengguna yang mengurangi animasi, semua langkah tegak dan langsung terlihat.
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
    /** `on`: langkahnya jelas; `hit`: garisnya sudah sampai di titiknya. */
    const show = (on: (i: number) => boolean, hit: (i: number) => boolean, fill: (i: number) => number) => steps.forEach((li, i) => {
      li.classList.toggle("on", on(i));
      li.classList.toggle("hit", hit(i));
      if (i < last) li.style.setProperty("--fill", String(part(fill(i))));
    });
    const draw = () => {
      frame = 0;
      const pinned = !calm.matches && wide.matches;
      ol.classList.toggle("live", !calm.matches);
      section.classList.toggle("pinned", pinned);
      if (!pinned) ol.style.removeProperty("--at");
      if (pinned) {
        const box = section.getBoundingClientRect();
        // Jeda pendek di awal dan di akhir, supaya langkah pertama dan terakhir sempat dibaca.
        const at = part((-box.top / (box.height - innerHeight) - 0.06) / 0.86) * last;
        ol.style.setProperty("--at", String(at));
        const near = box.top <= innerHeight * 0.45;
        return show((i) => (i ? at >= i - EARLY : near), (i) => (i ? at >= i - 0.01 : near), (i) => at - i);
      }
      const dots = steps.map((li) => { const r = li.querySelector(".path-dot")!.getBoundingClientRect(); return r.top + r.height / 2; });
      // Tinggi kartu bisa berbeda, jadi panjang garisnya mengikuti jarak titiknya.
      steps.forEach((li, i) => i < last && li.style.setProperty("--gap", `${dots[i + 1] - dots[i]}px`));
      if (calm.matches) return show(() => true, () => true, () => 1);
      // Di layar yang tinggi, langkah terakhir tetap tercapai saat halamannya habis digulir.
      const rest = document.documentElement.scrollHeight - innerHeight - scrollY;
      const line = Math.max(innerHeight * LINE, dots[last] - rest + 1);
      const reached = (i: number) => dots[i] <= line;
      show(reached, reached, (i) => (line - dots[i]) / (dots[i + 1] - dots[i]));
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
          <span className="path-dot" aria-hidden="true" />
          <div className="path-text">
            <span className="path-no" aria-hidden="true">0{n}</span>
            <h3><Both text={title} /></h3>
            <p><Both text={STEP_TEXT[n]} /></p>
          </div>
        </li>
      ))}
    </ol>
  );
}
