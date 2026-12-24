"use client";

import Link from "next/link";
import type { ClassRow } from "@/lib/data";
import { pick, useLang } from "@/lib/i18n";
import { nextAction } from "@/lib/next-action";
import { useSite } from "@/lib/site-text";
import { OpenRow } from "./OpenRow";

function useDate() {
  const { lang } = useLang();
  // Zona waktu tetap agar tampilan server dan browser sama.
  const format = new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
  return (iso: string) => format.format(new Date(iso));
}

export type QuizCard = { id: string; code: string; isOpen: boolean; createdAt: string; finished: number; title_en: string; title_id: string };

/** Halaman kelas: kuis terbaru di atas dengan satu tombol utama. */
export function QuizList({ room, total, quizzes }: { room: ClassRow; total: number; quizzes: QuizCard[] }) {
  const t = useSite();
  const { lang } = useLang();
  const date = useDate();
  const base = `/classes/${room.id}`;
  return (
    <div className="rise">
      <Link href="/classes" className="crumb">← {t("nav.classes")}</Link>
      <div className="head">
        <div>
          <h1>{t("quizzes.title", { name: room.name })}</h1>
          <p className="muted">{t("students.count", { n: total })}</p>
        </div>
        {quizzes.length > 0 && <Link href={`${base}/new-quiz`} className="btn light">{t("quizzes.new")}</Link>}
      </div>
      {quizzes.length === 0 ? (
        <div className="empty">
          <h2>{t("quizzes.empty")}</h2>
          <p className="muted">{t("quizzes.emptyText")}</p>
          <Link href={`${base}/new-quiz`} className="btn">{t("quizzes.new")}</Link>
        </div>
      ) : (
        <table className="class-table">
          <thead><tr><th>{t("quizzes.chapter")}</th><th>{t("tab.students")}</th><th /></tr></thead>
          <tbody>
            {quizzes.map((q, n) => {
              const href = `${base}/quizzes/${q.id}`;
              const copy = nextAction(total, q) === "copy";
              return (
                <OpenRow key={q.id} name={pick(q, "title", lang)} main={n === 0} href={href} label={t("classes.results")} copy={copy ? `/q/${q.code}` : undefined} more={copy ? { href, label: t("quizzes.open") } : undefined}>
                  <td><b>{pick(q, "title", lang)}</b>{!q.isOpen && <span className="tag">{t("quiz.closed")}</span>}<span className="muted small">{date(q.createdAt)}</span></td>
                  <td>{q.finished ? t("classes.done", { n: q.finished, total }) : <span className="muted">{t("classes.none")}</span>}</td>
                </OpenRow>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
