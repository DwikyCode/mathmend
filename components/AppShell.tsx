"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useSite } from "@/lib/site-text";
import { Mark } from "./Icons";
import { LangToggle } from "./LangToggle";

/** Menu utama, sama di semua halaman guru. Admin tidak punya kelas, jadi menunya daftar guru. */
export function AppShell({ children, who }: { children: ReactNode; who?: "teacher" | "admin" }) {
  const t = useSite();
  const path = usePathname();
  const router = useRouter();
  return (
    <div className="app">
      <header className="app-top">
        <nav className="tabs" aria-label={t("nav.menu")}>
          <Link href="/" className="to-home">{t("nav.home")}</Link>
          {who === "admin"
            ? <Link href="/admin" aria-current={path === "/admin" ? "page" : undefined}>{t("nav.teachers")}</Link>
            : <Link href="/classes" aria-current={path === "/classes" ? "page" : undefined}>{t("nav.classes")}</Link>}
          {who && <Link href="/account" aria-current={path === "/account" ? "page" : undefined}>{t("nav.account")}</Link>}
        </nav>
        <Link href="/" className="brand" aria-label="MathMend"><Mark /><span>MathMend</span></Link>
        {/* Judul tab browser berasal dari server, jadi halamannya dimuat ulang di belakang layar. */}
        <LangToggle label={t("lang.label")} onChange={() => router.refresh()} />
      </header>
      {children}
    </div>
  );
}
