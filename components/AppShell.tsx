"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useSite } from "@/lib/site-text";
import { Mark } from "./Icons";
import { LangToggle } from "./LangToggle";

/** Menu utama, sama di semua halaman guru. */
export function AppShell({ children }: { children: ReactNode }) {
  const t = useSite();
  const path = usePathname();
  const router = useRouter();
  return (
    <div className="app">
      <header className="app-top">
        <nav className="tabs" aria-label={t("nav.menu")}>
          <Link href="/" className="to-home">{t("nav.home")}</Link>
          <Link href="/classes" aria-current={path === "/classes" ? "page" : undefined}>{t("nav.classes")}</Link>
        </nav>
        <Link href="/" className="brand" aria-label="MathMend"><Mark /><span>MathMend</span></Link>
        {/* Judul tab browser berasal dari server, jadi halamannya dimuat ulang di belakang layar. */}
        <LangToggle label={t("lang.label")} onChange={() => router.refresh()} />
      </header>
      {children}
    </div>
  );
}
