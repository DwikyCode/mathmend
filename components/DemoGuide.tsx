"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type MouseEvent, type ReactNode } from "react";
import type { Guide, Kept } from "@/lib/demo-guide";
import { groupOf, type ResultRow } from "@/lib/results";
import { useSite } from "@/lib/site-text";
import { DemoButton } from "./DemoButton";
import { Jump } from "./Icons";

const place = (quizId: string) => `mm:demo:${quizId}`;

/** Yang sudah dicoba pengunjung demo, diingat di browser ini. */
export function useDemoKept(quizId: string): [Kept, (change: Kept) => void] {
  const [kept, setKept] = useState<Kept>({});
  useEffect(() => {
    try {
      setKept(JSON.parse(localStorage.getItem(place(quizId)) ?? "{}"));
    } catch {
      // Penyimpanan dimatikan: panduannya mulai dari awal lagi.
    }
  }, [quizId]);
  const keep = useCallback((change: Kept) => {
    setKept((old) => ({ ...old, ...change }));
    try {
      localStorage.setItem(place(quizId), JSON.stringify({ ...JSON.parse(localStorage.getItem(place(quizId)) ?? "{}"), ...change }));
    } catch {
      // Tetap berlaku selama halamannya terbuka.
    }
  }, [quizId]);
  return [kept, keep];
}

type HintProps = {
  /** Arah panah ke bagian yang harus ditekan. Bagian itu sendiri diberi kelas `demo-target`. */
  point?: "up" | "down";
  /** `wide`: hanya di laptop, di baris judul daftar siswa. `phone`: hanya di HP dan tablet. */
  only?: "wide" | "phone";
  /** Bagian yang harus ditekan belum terlihat di layar HP: kotak ajakannya sendiri membawa pengunjung ke sana. */
  jump?: { to: "up" | "down"; href: `#${string}` };
  children: ReactNode;
};

/** Lama tombol tujuan memanggil, sama dengan animasi `called` di site.css. */
const CALL = 2_400;

/** Membawa pengunjung ke bagian yang harus ditekan, lalu bagian itu bergerak sebentar supaya jelas yang mana. */
function callTarget(e: MouseEvent) {
  const target = [...document.querySelectorAll<HTMLElement>(".demo-target")].find((x) => x.getClientRects().length > 0);
  if (!target) return; // Tautannya tetap membawa ke bagian halamannya.
  e.preventDefault();
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const { top, bottom } = target.getBoundingClientRect();
  if (top < 70 || bottom > innerHeight - 20) target.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
  target.focus({ preventScroll: true });
  // Dilepas dulu supaya panggilannya berulang kalau ajakannya ditekan lagi.
  target.classList.remove("called");
  void target.offsetWidth;
  target.classList.add("called");
  setTimeout(() => target.classList.remove("called"), CALL);
}

/** Satu ajakan di kelas demo. Selalu menempati ruangnya sendiri, jadi tidak pernah menutupi isi halaman. */
export function Hint({ point, only, jump, children }: HintProps) {
  const t = useSite();
  const text = <p><b>{t("demo.lead")}</b> {children}</p>;
  return (
    <aside className={["demo-hint", point, only].filter(Boolean).join(" ")} aria-live="polite">
      {jump ? <a className="demo-jump" href={jump.href} onClick={callTarget}>{text}<Jump to={jump.to} /></a> : text}
    </aside>
  );
}

type Props = {
  guide: Guide; code: string; only?: "wide" | "phone";
  /** Ajakan pertama ada di kotak pola kelas, dan menunjuk satu siswa yang jawabannya cocok. */
  pattern?: boolean;
};

/** Ajakan yang tidak menunjuk ke tombol di halaman hasil: tekan satu nama, lalu coba sebagai siswa. */
export function ResultsHint({ guide, code, only, pattern }: Props) {
  const t = useSite();
  if (guide.step === "share" || guide.step === "end") return null;
  if (guide.step === "look") return only === "wide"
    ? <Hint only={only} point="down">{pattern ? t("demo.lookPattern", { name: guide.student.name }) : t("demo.look")}</Hint>
    : <Hint only={only} jump={{ to: "down", href: "#students" }}>{t(pattern ? "demo.lookPattern" : "demo.lookBelow", { name: guide.student.name })}</Hint>;
  const { id, name } = guide.student;
  return (
    <Hint only={only}>
      {t("demo.try", { name })}
      {/* Dibuka di tab yang sama: tombol di akhir latihan kembali ke halaman ini dengan hasil terbaru. */}
      <a href={`/q/${code}#${id}`} className="btn">{t("demo.tryAs", { name })}</a>
    </Hint>
  );
}

/** Penutup demo: paling atas dan selebar halaman, dengan gaya yang berbeda dari ajakan biasa. */
export function DemoEnd({ student: { name, group, result } }: { student: ResultRow }) {
  const t = useSite();
  const moved = group !== groupOf(result?.level ?? null, null);
  return (
    <section className="demo-end" aria-live="polite">
      <p><b>{t("demo.end")}</b> {t(moved ? "demo.moved" : "demo.stayed", { name, group: t(`group.${group}`) })}</p>
      <div>
        <Link href="/classes/new" className="btn">{t("demo.own")}</Link>
        <DemoButton fresh className="link">{t("demo.again")}</DemoButton>
      </div>
    </section>
  );
}
