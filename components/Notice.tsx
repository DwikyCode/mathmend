"use client";

import Link from "next/link";
import { useLang } from "@/lib/i18n";
import { LangToggle } from "./LangToggle";

const TEXT = {
  notFound: {
    en: ["This page is not here", "The link may be wrong, or the class or quiz was deleted. Students: ask your teacher for the link again."],
    id: ["Halaman ini tidak ada", "Link-nya mungkin salah, atau kelas atau kuisnya sudah dihapus. Siswa: minta link lagi ke gurumu."],
  },
  error: {
    en: ["Something went wrong", "Your data is safe. Check your internet connection, then try again."],
    id: ["Ada yang tidak beres", "Data Anda aman. Periksa koneksi internet, lalu coba lagi."],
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
        <Link className="btn" href="/">{lang === "en" ? "Go to MathMend" : "Ke halaman MathMend"}</Link>
      )}
    </main>
  );
}
