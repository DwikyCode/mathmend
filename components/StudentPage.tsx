"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { pick, useLang } from "@/lib/i18n";
import { forget, readSaved } from "@/lib/quiz-sync";
import { readerOf } from "@/lib/stage";
import type { StudentSheet } from "@/lib/types";
import { AfterQuiz } from "./AfterQuiz";
import { StudentBridge } from "./StudentBridge";
import { StudentQuiz, type QuizProps } from "./StudentQuiz";

type Props = Omit<QuizProps, "sheetOpen" | "suggested" | "onDone" | "onSheet" | "topicOf"> & {
  /** null selama guru belum membagikan latihannya. */
  sheets: StudentSheet[] | null;
  topics: { id: string; short_en: string; short_id: string }[];
};

/** Satu link untuk siswa. Tahapnya diingat di HP ini: kuis, layar di antaranya, lalu latihan soal. */
export function StudentPage({ sheets: shared, topics, ...quiz }: Props) {
  const { code, demo, students, title } = quiz;
  // Bukan objeknya: daftar nama yang dimuat ulang tidak boleh mengulang tahap siswa dari awal.
  const isDemo = demo !== null;
  const router = useRouter();
  const { lang } = useLang();
  const [sheets, setSheets] = useState(shared);
  /** Siswa di HP ini yang kuisnya sudah selesai. */
  const [reader, setReader] = useState<string | null>(null);
  /** Siswa itu sudah menekan "Mulai latihan". */
  const [started, setStarted] = useState(false);
  /** Pengunjung demo memilih langsung ke dua soal terakhir. */
  const [skip, setSkip] = useState(false);
  const [suggested, setSuggested] = useState<string | null>(null);

  useEffect(() => setSheets(shared), [shared]);
  useEffect(() => {
    // Tautan di panduan demo menunjuk satu siswa.
    const guided = isDemo && window.location.hash.slice(1);
    const kept = readSaved("bridge", code);
    const who = guided || readerOf(readSaved("quiz", code), kept);
    setReader(who);
    // Latihan yang belum selesai langsung dilanjutkan.
    setStarted(Boolean(who && kept?.studentId === who && kept.skill && !kept.done));
  }, [code, isDemo]);

  /** Daftar nama di demo menunjukkan siapa yang sudah selesai, jadi dimuat ulang setiap kali ada yang selesai. */
  const refreshNames = useCallback(() => { if (isDemo) router.refresh(); }, [isDemo, router]);
  const finishQuiz = useCallback((id: string) => {
    setReader(id);
    refreshNames();
  }, [refreshNames]);
  const restart = (name: string | null) => {
    forget(code);
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
    setSuggested(name);
    setReader(null);
    setStarted(false);
    refreshNames();
  };
  const topicOf = (id: string, inSentence = false) => {
    const found = topics.find((x) => x.id === id);
    const name = found ? pick(found, "short", lang) : "";
    return inSentence ? name.charAt(0).toLowerCase() + name.slice(1) : name;
  };

  if (!reader) return <StudentQuiz {...quiz} sheetOpen={sheets !== null} suggested={suggested} onDone={finishQuiz} onSheet={setReader} topicOf={topicOf} />;
  const common = { code, demo, studentId: reader, name: students.find((s) => s.id === reader)?.name ?? "", topicOf, onQuiz: () => restart(reader), onAgain: () => restart(null) };
  if (!started || !sheets) {
    return <AfterQuiz key={reader} {...common} chapter={pick(title, "short", lang)} sheets={sheets} onSheets={setSheets} onStart={(toChecks = false) => { setSkip(toChecks); setStarted(true); }} />;
  }
  return <StudentBridge key={reader} {...common} sheets={sheets} skip={skip} onClosed={() => { setStarted(false); setSheets(null); }} onDone={refreshNames} />;
}
