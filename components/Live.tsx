"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { STATUSES, type Progress } from "@/lib/results";
import { useSite } from "@/lib/site-text";

/** Jarak antarpengecekan. Setelah lama tidak ada perubahan, jaraknya melebar supaya hemat. */
const SOON = 8_000;
const LATER = 30_000;
const QUIET = 15 * 60_000;

type Props = {
  classId: string; quizId: string;
  /** Sidik keadaan yang sedang tampil. */
  stamp: string;
  /** null: tidak ada yang perlu ditampilkan. */
  quiz: Progress | null; practice: Progress | null;
  /** Bawaan: mengecek selama masih ada yang ditampilkan. */
  watch?: boolean;
};

/** Menanyakan sesekali apakah ada siswa yang mulai atau selesai, lalu memperbarui isi halaman di tempatnya. Berhenti selama tabnya tidak terlihat. */
function useLive({ classId, quizId, stamp, watch }: Pick<Props, "classId" | "quizId" | "stamp"> & { watch: boolean }) {
  const router = useRouter();
  const [lost, setLost] = useState(false);
  useEffect(() => {
    if (!watch) return;
    const since = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ended = false;
    let asking = false;
    let failed = 0;
    const plan = () => {
      clearTimeout(timer);
      if (!ended && !document.hidden) timer = setTimeout(ask, Date.now() - since > QUIET ? LATER : SOON);
    };
    async function ask() {
      if (asking) return;
      asking = true;
      try {
        const res = await fetch(`/classes/${classId}/quizzes/${quizId}/live`, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
        if (!res.ok) throw new Error(String(res.status));
        const now = (await res.json()) as { stamp: string };
        if (ended) return;
        failed = 0;
        setLost(false);
        if (now.stamp !== stamp) router.refresh();
      } catch {
        // Satu kegagalan belum berarti apa-apa; yang kedua diberitahukan.
        if (!ended && ++failed > 1) setLost(true);
      } finally {
        asking = false;
        plan();
      }
    }
    const seen = () => (document.hidden ? clearTimeout(timer) : void ask());
    document.addEventListener("visibilitychange", seen);
    plan();
    return () => {
      ended = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", seen);
    };
  }, [classId, quizId, stamp, watch, router]);
  return lost;
}

/** Ringkasan pengerjaan, misalnya "18 selesai, 5 sedang mengerjakan, 7 belum membuka". Angka nol tidak ditulis. */
export function Live({ quiz, practice, watch, ...ids }: Props) {
  const t = useSite();
  const on = watch ?? Boolean(quiz || practice);
  const lost = useLive({ ...ids, watch: on });
  // Spasi tetap, supaya angkanya tidak terpisah dari katanya di HP.
  const say = (p: Progress) => STATUSES.filter((s) => p[s] > 0).map((s) => t(`live.${s}`, { n: p[s] }).replaceAll(" ", "\u00a0")).join(", ");
  if (!on) return null;
  return (
    <div className="live">
      <div role="status">
        {quiz && <p><b>{t("live.quiz")}</b> {say(quiz)}</p>}
        {practice && <p><b>{t("live.practice")}</b> {say(practice)}</p>}
      </div>
      <span className={lost ? "auto small lost" : "auto small muted"} role={lost ? "alert" : undefined}>{t(lost ? "live.lost" : "live.auto")}</span>
    </div>
  );
}
