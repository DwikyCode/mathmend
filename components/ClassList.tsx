"use client";

import Link from "next/link";
import type { ClassRow } from "@/lib/data";
import { pick, useLang } from "@/lib/i18n";
import type { QuizCard } from "@/lib/labels";
import { nextAction, stepPath } from "@/lib/next-action";
import { useSite, type SiteKey } from "@/lib/site-text";
import { many } from "./MyAccount";
import { OpenRow } from "./OpenRow";

export type ClassCard = ClassRow & { students: number; latest: QuizCard | null };

export function ClassList({ classes, old }: { classes: ClassCard[]; /** Kelas lama di browser ini yang belum dipindahkan. */ old: number }) {
  const t = useSite();
  const { lang } = useLang();
  return (
    <div className="rise">
      <div className="head">
        <h1>{t("classes.title")}</h1>
        {classes.length > 0 && <Link href="/classes/new" className="btn light">{t("classes.new")}</Link>}
      </div>
      {old > 0 && (
        <div className="hint move-notice">
          <p>{t(many("move.notice", old), { n: old })}</p>
          <Link href="/move-classes" className="btn light">{t("move.open")}</Link>
        </div>
      )}
      {classes.length === 0 ? (
        <div className="empty">
          <h2>{t("classes.empty")}</h2>
          <p className="muted">{t("classes.emptyText")}</p>
          <Link href="/classes/new" className="btn">{t("classes.new")}</Link>
        </div>
      ) : (
        <>
          <table className="class-table">
            <thead><tr><th>{t("table.class")}</th><th>{t("classes.latest")}</th><th /></tr></thead>
            <tbody>
              {classes.map(({ latest, ...c }) => {
                const base = `/classes/${c.id}`;
                const next = nextAction(c.students, latest);
                const [href, label]: [string, SiteKey] =
                  next === "students" ? [`${base}/students`, "students.add"]
                  : next === "quiz" ? [`${base}/new-quiz`, "nq.create"]
                  : [stepPath(c.id, latest!.id, next), `home.step${next}`];
                return (
                  <OpenRow key={c.id} name={c.name} href={href} label={t(label)} more={typeof next === "number" ? { href: `${base}/new-quiz`, label: t("quizzes.new") } : undefined}>
                    <td><b>{c.name}</b>{c.is_sample && <span className="tag">{t("demo.tag")}</span>}<span className="muted small">{t("students.count", { n: c.students })}</span></td>
                    <td>
                      {latest ? (
                        <>{pick(latest, "title", lang)}<span className="muted small">{latest.finished ? t("classes.done", { n: latest.finished, total: c.students }) : t("classes.none")}</span></>
                      ) : <span className="muted">{t("quizzes.empty")}</span>}
                    </td>
                  </OpenRow>
                );
              })}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
