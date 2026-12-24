"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { LangToggle } from "./LangToggle";

const TEXT = {
  notFound: {
    en: ["Page not found", "The link is wrong, or the quiz was deleted. Students, ask your teacher for a new link."],
    id: ["Halaman tidak ditemukan", "Link-nya salah, atau kuisnya sudah dihapus. Siswa, minta link baru ke gurumu."],
  },
  error: {
    en: ["This page did not load", "Check your internet connection, then try again."],
    id: ["Halaman gagal dibuka", "Periksa koneksi internet, lalu coba lagi."],
  },
};

export function Notice({ kind, retry }: { kind: keyof typeof TEXT; retry?: () => void }) {
  const { lang } = useLang();
  const [title, text] = TEXT[kind][lang];
  return (
    <main className="notice">
      <LangToggle label={lang === "en" ? "Language" : "Bahasa"} />
      <h1>{title}</h1>
      <p>{text}</p>
      {retry ? (
        <button type="button" className="btn" onClick={retry}>{lang === "en" ? "Try again" : "Coba lagi"}</button>
      ) : (
        <Link className="btn" href="/">{lang === "en" ? "Go to the home page" : "Ke halaman depan"}</Link>
      )}
    </main>
  );
}
