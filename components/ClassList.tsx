"use client";

import Link from "next/link";
import type { ClassRow } from "@/lib/data";
import { pick, useLang } from "@/lib/i18n";
import { useSite } from "@/lib/site-text";
import { OpenRow } from "./OpenRow";

export type ClassCard = ClassRow & { students: number; latest: { id: string; finished: number; title_en: string; title_id: string } | null };

export function ClassList({ classes }: { classes: ClassCard[] }) {
  const t = useSite();
  const { lang } = useLang();
  return (
    <div className="rise">
      <div className="head">
        <h1>{t("classes.title")}</h1>
        {classes.length > 0 && <Link href="/classes/new" className="btn light">+ {t("classes.new")}</Link>}
      </div>
      {classes.length === 0 ? (
        <div className="empty">
          <h2>{t("classes.empty")}</h2>
          <p className="muted">{t("classes.emptyText")}</p>
          <Link href="/classes/new" className="btn">{t("home.cta")}</Link>
        </div>
      ) : (
        <>
          <table className="class-table">
            <thead><tr><th>{t("table.class")}</th><th>{t("classes.latest")}</th><th /></tr></thead>
            <tbody>
              {classes.map((c) => {
                const base = `/classes/${c.id}`;
                return (
                  <OpenRow
                    key={c.id} name={c.name} main more={{ href: base, label: t("classes.open") }}
                    href={c.latest ? `${base}/quizzes/${c.latest.id}` : `${base}/new-quiz`} label={t(c.latest ? "classes.results" : "nq.create")}
                  >
                    <td><b>{c.name}</b>{c.is_sample && <span className="tag">{t("sample")}</span>}<span className="muted small">{t("students.count", { n: c.students })}</span></td>
                    <td>{c.latest ? <>{pick(c.latest, "title", lang)}<span className="muted small">{t("classes.done", { n: c.latest.finished, total: c.students })}</span></> : <span className="muted">{t("quizzes.empty")}</span>}</td>
                  </OpenRow>
                );
              })}
            </tbody>
          </table>
          <p className="muted small section">{t("classes.device")}</p>
        </>
      )}
    </div>
  );
}
