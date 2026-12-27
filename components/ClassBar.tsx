"use client";

import Link from "next/link";
import { pick, useLang } from "@/lib/i18n";
import type { QuizCard } from "@/lib/labels";
import { nextAction, stepPath, type StepNo } from "@/lib/next-action";
import { useSite } from "@/lib/site-text";
import { DemoButton } from "./DemoButton";
import { Menu } from "./Menu";

type Props = {
  room: { id: string; name: string; isSample: boolean };
  total: number; quizzes: QuizCard[]; quiz: QuizCard | null; at: StepNo | "students" | "new";
};

/** Satu baris: nama kelas, bab yang bisa diganti, dan daftar siswa. Di demo cukup nama babnya. */
export function ClassBar({ room, total, quizzes, quiz, at }: Props) {
  const t = useSite();
  const { lang } = useLang();
  const base = `/classes/${room.id}`;
  const open = (q: QuizCard) => {
    const next = nextAction(total, q);
    return stepPath(room.id, q.id, typeof next === "number" ? next : 1);
  };
  const choosable = !room.isSample && quizzes.length > 0;
  return (
    <nav className="class-bar" aria-label={t("nav.class", { name: room.name })}>
      <b className="class-name" title={room.name}>{room.name}</b>
      {room.isSample && <span className="tag demo-tag">{t("demo.tag")}</span>}
      {!choosable && quiz && <span className="bar-chapter"><span className="long">{pick(quiz, "title", lang)}</span><span className="brief">{pick(quiz, "short", lang)}</span></span>}
      {choosable && (
        <Menu className="chapters" label={quiz ? <><span className="long">{pick(quiz, "title", lang)}</span><span className="brief">{pick(quiz, "short", lang)}</span></> : t("nq.title")}>
          <ul>
            {quizzes.map((q) => (
              <li key={q.id}>
                <Link href={open(q)} aria-current={q.id === quiz?.id ? "true" : undefined}>
                  {pick(q, "title", lang)}{!q.isOpen && <span className="tag">{t("quiz.closed")}</span>}
                  <span className="muted small">{q.finished ? t("classes.done", { n: q.finished, total }) : t("classes.none")}</span>
                </Link>
              </li>
            ))}
            <li><Link href={`${base}/new-quiz`} className="more-link">+ {t("quizzes.new")}</Link></li>
          </ul>
        </Menu>
      )}
      {!room.isSample && <Link href={`${base}/students`} className="bar-link" aria-current={at === "students" ? "page" : undefined}>{t("nav.students")}</Link>}
      {room.isSample && (
        <span className="demo-note">
          <span className="not-phone">{t("demo.bar")}</span>
          <DemoButton fresh className="link">{t("demo.again")}</DemoButton>
        </span>
      )}
    </nav>
  );
}
