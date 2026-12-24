"use client";

import { canOpenSheet, type ClassResult } from "@/lib/results";
import { useSite } from "@/lib/site-text";
import { DemoButton } from "./DemoButton";

/** Pita di atas setiap halaman kelas contoh. */
export function SampleBar() {
  const t = useSite();
  return (
    <div className="sample-bar">
      <p><b className="tag">{t("sample")}</b> {t("demo.bar")}</p>
      <DemoButton fresh className="link">{t("demo.again")}</DemoButton>
    </div>
  );
}

/** Tiga langkah untuk mencoba kelas contoh, tepat di bawah kesimpulan kelas. */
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
