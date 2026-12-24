"use client";

import Link from "next/link";
import { canOpenSheet, canTakeQuiz, type ClassResult } from "@/lib/results";
import { useSite } from "@/lib/site-text";
import { DemoButton } from "./DemoButton";

/** Pita di atas setiap halaman kelas contoh. */
export function SampleBar() {
  const t = useSite();
  return (
    <div className="sample-bar">
      <b className="tag">{t("sample")}</b>
      <p>{t("demo.bar")}</p>
      <DemoButton fresh className="link">{t("demo.again")}</DemoButton>
    </div>
  );
}

/** Urutan singkat untuk mencoba kelas contoh, tampil di halaman hasil. */
export function SampleGuide({ base, code, bridgeOpen, result }: { base: string; code: string; bridgeOpen: boolean; result: ClassResult }) {
  const t = useSite();
  // Contoh terbaik adalah siswa yang sudah punya hasil kuis tetapi belum membuka lembarnya.
  const reader = bridgeOpen ? result.rows.find((r) => r.result && r.sheets.length === 0 && canOpenSheet(r)) : undefined;
  const quizTaker = result.rows.find(canTakeQuiz);
  return (
    <section className="sample-guide">
      <h2>{t("demo.guide")}</h2>
      <ol>
        <li>{t("demo.step1")}</li>
        <li>{t("demo.step2")} <Link href={`${base}/bridges`}>{t("demo.step2link")}</Link></li>
        {reader && <li>{t("demo.step3", { name: reader.name })} <a href={`/q/${code}#${reader.id}`} target="_blank" rel="noreferrer">{t("demo.step3link")}</a></li>}
        {quizTaker && <li>{t("demo.step4", { name: quizTaker.name })} <a href={`/q/${code}#${quizTaker.id}`} target="_blank" rel="noreferrer">{t("demo.step4link")}</a></li>}
      </ol>
    </section>
  );
}
