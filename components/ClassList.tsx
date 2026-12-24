"use client";

import Link from "next/link";
import type { ClassRow } from "@/lib/data";
import { useLang } from "@/lib/i18n";
import { useSite } from "@/lib/site-text";
import { OpenRow } from "./OpenRow";

export function useDate() {
  const { lang } = useLang();
  // Zona waktu tetap agar tampilan server dan browser sama.
  const format = new Intl.DateTimeFormat(lang === "id" ? "id-ID" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
  return (iso: string) => format.format(new Date(iso));
}

export function ClassList({ classes }: { classes: (ClassRow & { students: number; quizzes: number })[] }) {
  const t = useSite();
  const date = useDate();
  return (
    <div className="rise">
      <div className="head">
        <h1>{t("classes.title")}</h1>
        {classes.length > 0 && <Link href="/classes/new" className="btn">+ {t("classes.new")}</Link>}
      </div>
      {classes.length === 0 ? (
        <div className="empty">
          <h2>{t("classes.empty")}</h2>
          <p className="muted">{t("classes.emptyText")}</p>
          <Link href="/classes/new" className="btn">{t("home.cta")}</Link>
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>{t("table.class")}</th><th className="hide-s">{t("table.grade")}</th><th>{t("table.students")}</th><th className="hide-s">{t("table.quizzes")}</th><th className="hide-s">{t("table.created")}</th><th /></tr>
              </thead>
              <tbody>
                {classes.map((c) => (
                  <OpenRow key={c.id} href={`/classes/${c.id}`} label={t("classes.open")} name={c.name}>
                    <td><b>{c.name}</b>{c.is_sample && <span className="tag">{t("sample")}</span>}</td>
                    <td className="hide-s">{c.grade}</td>
                    <td className="num">{c.students}</td>
                    <td className="num hide-s">{c.quizzes}</td>
                    <td className="hide-s">{date(c.created_at)}</td>
                  </OpenRow>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted small section">{t("classes.device")}</p>
        </>
      )}
    </div>
  );
}
