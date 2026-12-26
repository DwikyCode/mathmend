"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { setQuizOpen } from "@/app/actions";
import { useSite } from "@/lib/site-text";
import { CopyButton } from "./CopyButton";

type Props = { classId: string; quizId: string; code: string; /** Kuisnya masih dibuka. */ isOpen: boolean; /** Jumlah siswa di kelas. */ total: number };

/** Satu tombol selama hasil kuisnya ditunggu: tambah siswa, salin link kuis, atau buka lagi kuis yang ditutup. */
export function QuizAct({ classId, quizId, code, isOpen, total }: Props) {
  const t = useSite();
  const [busy, begin] = useTransition();
  const [failed, setFailed] = useState(false);
  const reopen = () => begin(async () => setFailed(Boolean((await setQuizOpen(classId, quizId, true)).problem)));
  if (!total) return <Link href={`/classes/${classId}/students`} className="btn">{t("students.add")}</Link>;
  if (isOpen) return <CopyButton path={`/q/${code}`} label="quiz.copy" />;
  return (
    <>
      <button type="button" className="btn" disabled={busy} onClick={reopen}>{t("quiz.reopen")}</button>
      {failed && <p className="problem" role="alert">{t("errors.server")}</p>}
    </>
  );
}
