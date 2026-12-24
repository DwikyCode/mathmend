"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useSite, type SiteKey } from "@/lib/site-text";
import { Mark } from "./Icons";
import { LangToggle } from "./LangToggle";
import { SampleBar } from "./Sample";

/** Tab kelas (Kuis, Siswa), atau tab satu kuis (Hasil, Jembatan, Kuis, Siswa) saat kuisnya dibuka. */
function tabsFor(path: string, classId?: string): [string, SiteKey][] {
  if (!classId) return [["/classes", "nav.classes"]];
  const base = `/classes/${classId}`;
  const students: [string, SiteKey] = [`${base}/students`, "tab.students"];
  const [, kind, quizId] = path.slice(base.length).split("/");
  if (kind !== "quizzes" || !quizId) return [[base, "tab.quizzes"], students];
  const quiz = `${base}/quizzes/${quizId}`;
  return [[quiz, "tab.results"], [`${quiz}/bridges`, "tab.bridge"], [`${quiz}/share`, "tab.quiz"], students];
}

export function AppShell({ classId, isSample = false, children }: { classId?: string; isSample?: boolean; children: ReactNode }) {
  const t = useSite();
  const path = usePathname();
  const tabs = tabsFor(path, classId);
  // Halaman lain (misalnya kuis baru) termasuk tab pertama.
  const current = tabs.find(([href]) => href === path) ?? tabs[0];
  return (
    <div className="app">
      <header className="app-top">
        <nav className="tabs" aria-label={t("nav.menu")}>
          {tabs.map(([href, label]) => <Link key={href} href={href} aria-current={href === current[0] ? "page" : undefined}>{t(label)}</Link>)}
        </nav>
        <Link href="/" className="brand"><Mark />MathMend</Link>
        <LangToggle label={t("lang.label")} />
      </header>
      {isSample && <SampleBar />}
      <main className="panel">{children}</main>
    </div>
  );
}
