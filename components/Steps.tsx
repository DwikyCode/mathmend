"use client";

import Link from "next/link";
import { stepPath, stepsDone, type Progress, type StepNo } from "@/lib/next-action";
import { useSite } from "@/lib/site-text";
import { STEPS, StepArt } from "./StepArt";

type Props = { classId: string; total: number; quiz: (Progress & { id: string }) | null; /** Langkah yang sedang dibuka. */ at: StepNo | null };

/** Tiga langkah dari halaman depan sebagai navigasi. Yang sedang dibuka menyatu dengan isi di bawahnya. */
export function Steps({ classId, total, quiz, at }: Props) {
  const t = useSite();
  const done = quiz ? stepsDone(total, quiz, at) : [];
  // Penanda "Berikutnya" hanya untuk satu langkah: yang pertama belum selesai setelah langkah ini.
  const next = STEPS.find(([n]) => n !== at && !done.includes(n) && n > (at ?? 0))?.[0];
  return (
    <nav className="step-nav" aria-label={t("steps.label")}>
      <ol>
        {STEPS.map(([n, title]) => {
          const isDone = done.includes(n);
          const inside = (
            <>
              <span className={isDone ? "step-no done" : "step-no"} aria-hidden="true">
                {isDone ? <svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg> : n}
              </span>
              <span className="step-name">
                <b>{t(title)}</b>
                <small>{n === at ? t("steps.here") : isDone ? t("steps.done") : n === next ? t("steps.next") : ""}</small>
              </span>
              <StepArt step={n} />
            </>
          );
          const href = quiz ? stepPath(classId, quiz.id, n) : n === 1 ? `/classes/${classId}/new-quiz` : undefined;
          return (
            <li key={n} className={`step-tab s${n}`}>
              {href ? <Link href={href} aria-current={n === at ? "step" : undefined}>{inside}</Link> : <span>{inside}</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
