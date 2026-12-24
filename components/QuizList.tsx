"use client";

import Link from "next/link";
import type { ClassRow } from "@/lib/data";
import { pick, useLang } from "@/lib/i18n";
import { useSite } from "@/lib/site-text";
import type { Skill } from "@/lib/types";
import { OpenRow } from "./OpenRow";

function useDate() {
  const { lang } = useLang();
  // Zona waktu tetap agar tampilan server dan browser sama.
  const format = new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
  return (iso: string) => format.format(new Date(iso));
}

export type QuizCard = { id: string; isOpen: boolean; createdAt: string; finished: number; title_en: string; title_id: string; skills: Skill[] };

export function QuizList({ room, total, quizzes }: { room: ClassRow; total: number; quizzes: QuizCard[] }) {
  const t = useSite();
  const { lang } = useLang();
  const date = useDate();
  const add = <Link href={`/classes/${room.id}/new-quiz`} className="btn">+ {t("quizzes.new")}</Link>;
  return (
    <div className="rise">
      <Link href="/classes" className="crumb">← {t("nav.classes")}</Link>
      <div className="head">
        <div>
          <h1>{t("quizzes.title", { name: room.name })}</h1>
          <p className="muted">{t("grade", { n: room.grade })}, {t("students.count", { n: total })}</p>
        </div>
        {quizzes.length > 0 && add}
      </div>
      {quizzes.length === 0 ? (
        <div className="empty"><h2>{t("quizzes.empty")}</h2><p className="muted">{t("quizzes.emptyText")}</p>{add}</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>{t("quizzes.chapter")}</th><th className="hide-s">{t("quizzes.topics")}</th><th>{t("quizzes.finished")}</th><th className="hide-s">{t("status")}</th><th className="hide-s">{t("table.created")}</th><th /></tr>
            </thead>
            <tbody>
              {quizzes.map((q) => (
                <OpenRow key={q.id} href={`/classes/${room.id}/quizzes/${q.id}`} label={t("quizzes.open")} name={pick(q, "title", lang)}>
                  <td><b>{pick(q, "title", lang)}</b></td>
                  <td className="hide-s small">{q.skills.map((s) => <div key={s.id}>{pick(s, "name", lang)}</div>)}</td>
                  <td className="num">{t("quizzes.of", { n: q.finished, total })}</td>
                  <td className="hide-s">{t(q.isOpen ? "quiz.open" : "quiz.closed")}</td>
                  <td className="hide-s">{date(q.createdAt)}</td>
                </OpenRow>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
