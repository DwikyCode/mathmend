"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useSite } from "@/lib/site-text";
import { Mark } from "./Icons";
import { LangToggle } from "./LangToggle";

export function AppShell({ classId, children }: { classId?: string; children: ReactNode }) {
  const t = useSite();
  const path = usePathname();
  const base = `/classes/${classId}`;
  const onStudents = path === `${base}/students`;
  return (
    <div className="app">
      <header className="app-top">
        <nav className="tabs" aria-label={t("nav.menu")}>
          {classId ? (
            <>
              <Link href={base} aria-current={onStudents ? undefined : "page"}>{t("tab.quizzes")}</Link>
              <Link href={`${base}/students`} aria-current={onStudents ? "page" : undefined}>{t("tab.students")}</Link>
            </>
          ) : (
            <Link href="/classes" aria-current="page">{t("nav.classes")}</Link>
          )}
        </nav>
        <Link href="/" className="brand"><Mark />MathMend</Link>
        <LangToggle label={t("lang.label")} />
      </header>
      <main className="panel">{children}</main>
    </div>
  );
}
