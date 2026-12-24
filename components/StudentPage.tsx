"use client";

import { useEffect, useState } from "react";
import { forget, readSaved, useSheetWait } from "@/lib/quiz-sync";
import { readerOf } from "@/lib/stage";
import type { StudentSheet } from "@/lib/types";
import { useStudent } from "./SheetBody";
import { StudentBridge } from "./StudentBridge";
import { Rest, useScreen } from "./StudentParts";
import { StudentQuiz, type QuizProps } from "./StudentQuiz";

/** Kuis sudah terkirim. Lembar latihan terbuka di sini begitu guru membagikannya. */
function WaitForSheet({ code, onOpen, onAgain }: { code: string; onOpen: (sheets: StudentSheet[]) => void; onAgain: () => void }) {
  const t = useStudent();
  const net = useSheetWait(code, onOpen);
  const heading = useScreen("wait", true);
  return (
    <Rest title={t("title")} head={t("done")} heading={heading} onAgain={onAgain}>
      <p>{t("waitText")}</p>
      <p className="sq-wait" aria-hidden="true"><i /><i /><i /></p>
      <p className="sq-note">{t("waitReopen")}</p>
      <p className="sq-net off" role="status">{net === "offline" && t("waitOffline")}</p>
    </Rest>
  );
}

type Props = Omit<QuizProps, "sheetOpen" | "suggested" | "onDone"> & { /** null selama guru belum membagikannya. */ sheets: StudentSheet[] | null };

/** Satu link untuk siswa. Tahapnya diingat di HP ini: kuis, menunggu, lalu lembar latihan. */
export function StudentPage({ sheets: shared, ...quiz }: Props) {
  const { code, isSample } = quiz;
  const [sheets, setSheets] = useState(shared);
  /** Siswa di HP ini yang kuisnya sudah selesai. */
  const [reader, setReader] = useState<string | null>(null);
  const [suggested, setSuggested] = useState<string | null>(null);

  useEffect(() => {
    // Tautan di panduan kelas contoh menunjuk satu siswa, jadi lembar latihannya langsung terbuka.
    const guided = isSample && window.location.hash.slice(1);
    setReader(guided || readerOf(readSaved("quiz", code), readSaved("bridge", code)));
  }, [code, isSample]);

  const restart = (name: string | null) => {
    forget(code);
    setSuggested(name);
    setReader(null);
  };

  if (!reader) return <StudentQuiz {...quiz} sheetOpen={sheets !== null} suggested={suggested} onDone={setReader} />;
  if (!sheets) return <WaitForSheet code={code} onOpen={setSheets} onAgain={() => restart(null)} />;
  return (
    <StudentBridge
      key={reader} code={code} isSample={isSample} studentId={reader} sheets={sheets}
      onClosed={() => setSheets(null)} onQuiz={() => restart(reader)} onAgain={() => restart(null)}
    />
  );
}
