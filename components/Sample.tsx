"use client";

import { canOpenSheet, type ClassResult } from "@/lib/results";
import { useSite } from "@/lib/site-text";

/** Tiga langkah untuk mencoba kelas contoh, di bawah daftar siswa. */
export function SampleGuide({ code, result }: { code: string; result: ClassResult }) {
  const t = useSite();
  // Contoh terbaik adalah siswa yang sudah punya hasil kuis tetapi belum pernah membuka lembarnya.
  const free = result.rows.filter(canOpenSheet);
  const reader = free.find((r) => r.sheets.length === 0) ?? free[0];
  return (
    <section className="sample-guide">
      <h2>{t("demo.guide")}</h2>
      <ol>
        <li>{t("demo.step1")}</li>
        {reader && (
          <>
            <li>{t("demo.step2", { name: reader.name })} <a href={`/q/${code}#${reader.id}`} target="_blank" rel="noreferrer">{t("demo.step2link")}</a></li>
            <li>{t("demo.step3", { name: reader.name })}</li>
          </>
        )}
      </ol>
    </section>
  );
}
