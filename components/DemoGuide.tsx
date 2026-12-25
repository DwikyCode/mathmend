"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { stepPath } from "@/lib/next-action";
import { canOpenSheet, type ResultRow } from "@/lib/results";
import { useSite } from "@/lib/site-text";
import { Done } from "./Icons";

type Kept = { /** Pengunjung sudah menekan satu nama. */ looked?: boolean; /** Siswa yang dicoba pengunjung. */ tried?: string };
const place = (quizId: string) => `mm:demo:${quizId}`;

/** Kemajuan pengunjung di panduan demo, diingat di browser ini. */
export function useDemoKept(quizId: string): [Kept, (change: Kept) => void] {
  const [kept, setKept] = useState<Kept>({});
  useEffect(() => {
    try {
      setKept(JSON.parse(localStorage.getItem(place(quizId)) ?? "{}"));
    } catch {
      // Penyimpanan dimatikan: panduannya mulai dari awal lagi.
    }
  }, [quizId]);
  return [kept, (change) => {
    const next = { ...kept, ...change };
    setKept(next);
    try {
      localStorage.setItem(place(quizId), JSON.stringify(next));
    } catch {
      // Tetap berlaku selama halamannya terbuka.
    }
  }];
}

/** Satu petunjuk demo: tanda langkah, satu kalimat, dan satu tombol. `n` di atas 3 berarti semuanya sudah dicoba. */
function Hint({ n, text, point, children }: { n: number; text: string; /** Arah panah ke bagian yang harus ditekan. */ point?: "up" | "down"; children?: React.ReactNode }) {
  const t = useSite();
  return (
    <aside className={`demo-hint ${point ?? ""}`} aria-live="polite">
      <span className="dh-marks" aria-hidden="true">
        {[1, 2, 3].map((i) => <i key={i} className={i < n ? "done" : i === n ? "now" : undefined}>{i < n ? <Done /> : i}</i>)}
      </span>
      <p><b>{n > 3 ? t("demo.end") : t("demo.step", { n })}</b> {text}</p>
      {children}
    </aside>
  );
}

type ListProps = { classId: string; quizId: string; code: string; shared: boolean; rows: ResultRow[]; kept: Kept; onKeep: (change: Kept) => void };

/** Panduan di atas daftar siswa: tekan satu nama, bagikan latihan, lalu coba sebagai siswa. */
export function ListGuide({ classId, quizId, code, shared, rows, kept, onKeep }: ListProps) {
  const t = useSite();
  if (!shared) {
    return kept.looked
      ? <Hint n={2} text={t("demo.share")}><Link href={stepPath(classId, quizId, 3)} className="btn">{t("next.practice")}</Link></Hint>
      : <Hint n={1} text={t("demo.look")} point="down" />;
  }
  const tried = rows.find((r) => r.id === kept.tried);
  if (tried?.sheets.some((s) => s.check)) {
    return <Hint n={4} text={t("demo.moved", { name: tried.name, group: t(`group.${tried.group}`) })}><Link href="/classes/new" className="btn">{t("demo.own")}</Link></Hint>;
  }
  // Contoh terbaik adalah siswa yang sudah punya hasil kuis tetapi belum pernah membuka latihannya.
  const free = rows.filter(canOpenSheet);
  const reader = tried ?? free.find((r) => r.sheets.length === 0) ?? free[0];
  if (!reader) return null;
  return (
    <Hint n={3} text={t("demo.try", { name: reader.name })}>
      {/* Dibuka di tab yang sama: tombol di akhir latihan kembali ke halaman ini dengan hasil terbaru. */}
      <a href={`/q/${code}#${reader.id}`} className="btn" onClick={() => onKeep({ tried: reader.id })}>{t("demo.tryAs", { name: reader.name })}</a>
    </Hint>
  );
}

/** Panduan di bawah tombol langkah 3. */
export function ShareGuide({ shared }: { shared: boolean }) {
  const t = useSite();
  return <Hint n={shared ? 3 : 2} text={t(shared ? "demo.back" : "demo.press")} point="up" />;
}
