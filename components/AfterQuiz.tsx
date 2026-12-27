"use client";

import { useEffect, useState } from "react";
import { peekNext, readSaved, useSheetWait } from "@/lib/quiz-sync";
import type { StudentSheet } from "@/lib/types";
import { useStudent } from "./SheetBody";
import { Cheer, DemoNext, Rest, useScreen, type Demo } from "./StudentParts";

type Props = {
  code: string; demo: Demo | null; studentId: string; name: string; chapter: string;
  topicOf: (id: string, inSentence?: boolean) => string;
  sheets: StudentSheet[] | null; onSheets: (sheets: StudentSheet[]) => void;
  onStart: (/** Hanya di demo: langsung ke dua soal terakhir. */ skip?: boolean) => void; onQuiz: () => void; onAgain: () => void;
};

/** Yang menunggu siswa: latihan satu materi, menunggu guru, siap ke bab baru, atau semuanya sudah selesai. */
type Next = { skill: string } | "wait" | "ready" | "finished";

/** Mengecek sesekali apakah latihannya sudah dibagikan. */
function Waiting({ code, onOpen, quiet }: { code: string; onOpen: (sheets: StudentSheet[]) => void; quiet: boolean }) {
  const t = useStudent();
  const net = useSheetWait(code, onOpen);
  return (
    <>
      {!quiet && <p className="sq-wait" aria-hidden="true"><i /><i /><i /></p>}
      <p className="sq-net off" role="status">{net === "offline" ? t("waitOffline") : net === "paused" && t("paused")}</p>
    </>
  );
}

/** Layar di antara kuis dan latihan: apa yang sudah selesai, apa berikutnya, dan alasannya. Latihannya tidak pernah terbuka sendiri. */
export function AfterQuiz({ code, demo, studentId, name, chapter, topicOf, sheets, onSheets, onStart, onQuiz, onAgain }: Props) {
  const t = useStudent();
  const [next, setNext] = useState<Next | null>(null);
  const [trouble, setTrouble] = useState<"waitOffline" | "paused" | null>(null);
  const [later, setLater] = useState(false);
  /** Kuisnya dikerjakan di HP ini dan belum dilanjutkan latihan, jadi bukan nama yang dipilih lagi. */
  const [fresh] = useState(() => {
    const [quiz, sheet] = [readSaved("quiz", code), readSaved("bridge", code)];
    return quiz?.studentId === studentId && quiz.done && !quiz.again && !(sheet?.studentId === studentId && sheet.done);
  });

  useEffect(() => {
    let left = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function ask() {
      const reply = await peekNext(code, studentId);
      if (left) return;
      const paused = reply && !reply.ok && reply.reason === "paused";
      setTrouble(!reply ? "waitOffline" : paused ? "paused" : null);
      if (!reply || paused) timer = setTimeout(ask, paused ? 20_000 : 5_000);
      else if (reply.ok) setNext(reply.skill && !reply.finished ? { skill: reply.skill } : "finished");
      else if (reply.reason === "quiz") onQuiz();
      else if (reply.reason === "gone") onAgain();
      else setNext(reply.reason === "closed" ? "wait" : reply.reason === "none" ? "ready" : "finished");
    }
    void ask();
    return () => {
      left = true;
      clearTimeout(timer);
    };
    // Ditanyakan lagi hanya kalau siswanya berganti atau latihannya baru dibagikan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, studentId, sheets]);

  // Isi latihannya belum sampai di HP ini: diambil dulu lewat pengecekan yang sama.
  const skill = next && typeof next === "object" && sheets ? next.skill : null;
  const waiting = next === "wait" || (next && typeof next === "object" && !sheets);
  const nothing = !skill && (next === "finished" || (next !== null && !fresh));
  const heading = useScreen(`after:${skill ?? ""}:${nothing}`, true);
  return (
    <Rest
      title={skill ? t("sheetFor", { topic: topicOf(skill) }) : t("title")} heading={heading} onAgain={demo ? undefined : onAgain}
      head={nothing ? t("already") : t(fresh ? "great" : "hello", { name })} cheer={fresh && !nothing && <Cheer />}
    >
      {nothing && <p>{t("alreadyText")}</p>}
      {fresh && !nothing && <p>{t("quizDone")}</p>}
      {skill && <p>{t("whySheet", { chapter, topic: topicOf(skill, true) })}</p>}
      {fresh && next === "ready" && <p><b>{t("readyText")}</b></p>}
      {fresh && waiting && <p>{t("waitText")}</p>}
      {waiting && <Waiting code={code} onOpen={onSheets} quiet={!fresh} />}
      {trouble && <p className="sq-net off" role="status">{t(trouble)}</p>}
      {skill && !later && (
        <div className="sq-acts">
          <button type="button" className="btn" onClick={() => onStart()}>{t("startSheet")}</button>
          {demo && <button type="button" className="btn light" onClick={() => onStart(true)}>{t("skipToChecks")}</button>}
          <button type="button" className={demo ? "sq-again" : "btn light"} onClick={() => setLater(true)}>{t("later")}</button>
        </div>
      )}
      {skill && later && (
        <>
          <p role="status"><b>{t("laterText")}</b></p>
          {!demo && <div className="sq-acts"><button type="button" className="btn light" onClick={() => onStart()}>{t("startSheet")}</button></div>}
        </>
      )}
      {demo && next !== null && (!skill || later) && <DemoNext demo={demo} onAgain={onAgain} />}
    </Rest>
  );
}
