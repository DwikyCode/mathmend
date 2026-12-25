"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { Guide, Kept } from "@/lib/demo-guide";
import { useSite } from "@/lib/site-text";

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
  /** Kalimat pembukanya; bawaannya "Coba ini:". */
  lead?: string;
  /** Arah panah ke bagian yang harus ditekan. Bagian itu sendiri diberi kelas `demo-target`. */
  point?: "up" | "down";
  /** `wide`: hanya di laptop, di baris judul daftar siswa. `phone`: hanya di HP dan tablet. */
  only?: "wide" | "phone";
  children: ReactNode;
};

/** Satu ajakan di kelas demo. Selalu menempati ruangnya sendiri, jadi tidak pernah menutupi isi halaman. */
export function Hint({ lead, point, only, children }: HintProps) {
  const t = useSite();
  return <aside className={["demo-hint", point, only].filter(Boolean).join(" ")} aria-live="polite"><p><b>{lead ?? t("demo.lead")}</b> {children}</p></aside>;
}

type Props = { guide: Guide; code: string; only: "wide" | "phone" };

/** Ajakan yang tidak menunjuk ke tombol di halaman hasil: tekan satu nama, coba sebagai siswa, lalu penutupnya. */
export function ResultsHint({ guide, code, only }: Props) {
  const t = useSite();
  if (guide.step === "share") return null;
  if (guide.step === "look") return <Hint only={only} point="down">{t("demo.look")}</Hint>;
  const { id, name, group } = guide.student;
  return guide.step === "try" ? (
    <Hint only={only}>
      {t("demo.try", { name })}
      {/* Dibuka di tab yang sama: tombol di akhir latihan kembali ke halaman ini dengan hasil terbaru. */}
      <a href={`/q/${code}#${id}`} className="btn">{t("demo.tryAs", { name })}</a>
    </Hint>
  ) : (
    <Hint only={only} lead={t("demo.end")}>
      {t("demo.moved", { name, group: t(`group.${group}`) })}
      <Link href="/classes/new" className="btn">{t("demo.own")}</Link>
    </Hint>
  );
}
