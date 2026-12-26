"use client";

import { useStudent } from "./SheetBody";
import { StudentTop } from "./StudentParts";

/** Link ditutup sementara karena akun gurunya nonaktif. Daftar nama siswa tidak dikirim, dan jawaban di HP tidak disentuh. */
export function StudentPaused() {
  const t = useStudent();
  return (
    <main className="sq">
      <StudentTop title={t("title")} />
      <div className="sq-body">
        <h1>{t("pausedTitle")}</h1>
        <p>{t("pausedText")}</p>
      </div>
    </main>
  );
}
