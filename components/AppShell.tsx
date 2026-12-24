"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useSite, type SiteKey } from "@/lib/site-text";
import { Mark } from "./Icons";
import { LangToggle } from "./LangToggle";
import { SampleBar } from "./Sample";

type Tab = [href: string, label: SiteKey];

/** Tab kelas (Kuis, Siswa), atau tab satu kuis (Hasil, Jembatan, Kuis, Siswa) saat kuisnya dibuka. */
function tabsFor(path: string, base: string): Tab[] {
  const students: Tab = [`${base}/students`, "tab.students"];
  const [, kind, quizId] = path.slice(base.length).split("/");
  if (kind !== "quizzes" || !quizId) return [[base, "tab.quizzes"], students];
  const quiz = `${base}/quizzes/${quizId}`;
  return [[quiz, "tab.results"], [`${quiz}/bridges`, "tab.bridge"], [`${quiz}/share`, "tab.quiz"], students];
}

type Props = { room?: { id: string; name: string; is_sample: boolean }; children: ReactNode };

export function AppShell({ room, children }: Props) {
  const t = useSite();
  const path = usePathname();
  const base = `/classes/${room?.id}`;
  const tabs = room ? tabsFor(path, base) : [];
  // Halaman lain di dalam kelas (misalnya kuis baru) termasuk tab pertama.
  const current = tabs.find(([href]) => href === path) ?? tabs[0];
  return (
    <div className="app">
      <header className="app-top">
        {/* Menu utama selalu sama di semua halaman guru. */}
        <nav className="tabs" aria-label={t("nav.menu")}>
          <Link href="/" className="to-home">{t("nav.home")}</Link>
          <Link href="/classes" aria-current={!room && path.startsWith("/classes") ? "page" : undefined}>{t("nav.classes")}</Link>
          {/* Hanya untuk pemeriksa isi di laptop; tidak ada di website online. */}
          {process.env.NODE_ENV === "development" && <Link href="/review" className="to-home" aria-current={path === "/review" ? "page" : undefined}>{t("nav.review")}</Link>}
        </nav>
        <Link href="/" className="brand" aria-label="MathMend"><Mark /><span>MathMend</span></Link>
        <LangToggle label={t("lang.label")} />
      </header>
      {room && (
        <nav className="class-nav" aria-label={t("nav.class", { name: room.name })}>
          <Link href={base} className="class-name" title={room.name}>{room.name}</Link>
          <div className="tabs">
            {tabs.map(([href, label]) => <Link key={href} href={href} aria-current={href === current[0] ? "page" : undefined}>{t(label)}</Link>)}
          </div>
        </nav>
      )}
      {room?.is_sample && <SampleBar />}
      <main className="panel">{children}</main>
    </div>
  );
}
