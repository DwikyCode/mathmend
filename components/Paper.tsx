"use client";

import Link from "next/link";
import { useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import { savePaper, type Problem } from "@/app/actions";
import { pick, useLang } from "@/lib/i18n";
import { stepPath } from "@/lib/next-action";
import { draftState, readDigit, type Draft, type Scores } from "@/lib/paper";
import { useSite } from "@/lib/site-text";
import type { Skill } from "@/lib/types";

type Row = { id: string; name: string; /** Nilai dari kertas yang sudah tersimpan. */ scores: Scores | null; /** Siswa ini memakai link, jadi nilainya tidak diketik. */ link: "done" | "now" | null };
type Props = { classId: string; quizId: string; skills: Skill[]; /** Jumlah soal setiap materi. */ most: number; students: Row[]; /** Tombol "Foto jawaban" sudah dinyalakan. */ photo: boolean };

/** Satu baris per siswa, satu angka per materi. Setelah angkanya diketik, kursor pindah sendiri ke kotak berikutnya. */
export function Paper({ classId, quizId, skills, most, students, photo }: Props) {
  const t = useSite();
  const { lang } = useLang();
  const ids = skills.map((s) => s.id);
  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(students.filter((s) => s.scores).map((s) => [s.id, Object.fromEntries(ids.map((k) => [k, String(s.scores![k] ?? "")]))])));
  const [problem, setProblem] = useState<Problem | "range" | "part">();
  const [busy, begin] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const open = students.filter((s) => !s.link);
  // Nilai yang sudah tersimpan lalu dikosongkan juga belum lengkap, supaya guru tidak mengira nilainya terhapus.
  const state = (s: Row) => { const now = draftState(drafts[s.id], ids); return s.scores && now === "empty" ? "part" : now; };
  const part = open.filter((s) => state(s) === "part");
  const full = open.filter((s) => state(s) === "full");

  const move = (from: HTMLInputElement, by: number) => {
    const cells = [...form.current!.querySelectorAll<HTMLInputElement>("td input")];
    const to = cells[cells.indexOf(from) + by];
    to?.focus();
    to?.select();
    return Boolean(to);
  };
  function type(cell: HTMLInputElement, id: string, skill: string) {
    const digit = cell.value === "" ? "" : readDigit(cell.value, most);
    if (digit === null) return setProblem("range");
    setProblem(undefined);
    setDrafts({ ...drafts, [id]: { ...drafts[id], [skill]: digit } });
    if (digit) move(cell, 1);
  }
  function keys(e: KeyboardEvent<HTMLInputElement>) {
    const cell = e.currentTarget;
    const by = { ArrowDown: ids.length, Enter: ids.length, ArrowUp: -ids.length, ArrowRight: 1, ArrowLeft: -1, Backspace: cell.value ? 0 : -1 }[e.key];
    if (!by) return;
    // Enter turun ke siswa berikutnya; menyimpan hanya lewat tombolnya.
    e.preventDefault();
    move(cell, by);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (part.length) return setProblem("part");
    if (!full.length) return setProblem("paper");
    const sent = Object.fromEntries(full.map((s) => [s.id, Object.fromEntries(ids.map((k) => [k, Number(drafts[s.id][k])]))]));
    begin(async () => setProblem((await savePaper(classId, quizId, sent).catch(() => ({ problem: "server" as const })))?.problem));
  }

  const told = problem === "range" ? t("paper.range", { n: most })
    : problem === "part" ? (part.length ? t("paper.part", { names: part.map((s) => s.name).join(", ") }) : undefined)
    : problem && t(`errors.${problem}`);
  return (
    <form ref={form} className="paper rise" noValidate onSubmit={submit}>
      <div>
        <h1>{t("paper.title")}</h1>
        <p className="muted">{t("paper.lead", { n: most })}</p>
        {photo && <Link href={`${stepPath(classId, quizId, 2)}/paper/photo`} className="btn light photo-link">{t("photo.title")}</Link>}
      </div>
      <ol className="legend" aria-hidden="true">{skills.map((s) => <li key={s.id}>{pick(s, "short", lang)}</li>)}</ol>
      <table>
        <thead>
          <tr>
            <th>{t("students.name")}</th>
            {skills.map((s, i) => <th key={s.id} aria-label={pick(s, "short", lang)}><span className="long">{pick(s, "short", lang)}</span><span className="brief">{i + 1}</span></th>)}
            <th className="sum">{t("paper.total")}</th>
          </tr>
        </thead>
        <tbody>
          {students.map((s) => (
            <tr key={s.id} className={problem === "part" && state(s) === "part" ? "part" : undefined}>
              <td>{s.name}</td>
              {s.link ? <td colSpan={ids.length + 1} className="muted small">{t(s.link === "done" ? "paper.link" : "paper.linkNow")}</td> : (
                <>
                  {skills.map((k) => (
                    <td key={k.id} className="score">
                      <input
                        inputMode="numeric" autoComplete="off" placeholder=" " value={drafts[s.id]?.[k.id] ?? ""} aria-label={t("paper.cell", { name: s.name, topic: pick(k, "short", lang) })}
                        onFocus={(e) => e.currentTarget.select()} onChange={(e) => type(e.currentTarget, s.id, k.id)} onKeyDown={keys}
                      />
                    </td>
                  ))}
                  <td className="sum">{state(s) === "full" ? t("quizzes.of", { n: ids.reduce((sum, k) => sum + Number(drafts[s.id][k]), 0), total: most * ids.length }) : ""}</td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="bottom">
        {told && <p className="problem" role="alert">{told}</p>}
        <span className="muted">{t("paper.count", { n: full.length })}</span>
        <div className="row">
          <Link href={stepPath(classId, quizId, 1)} className="btn light">{t("cancel")}</Link>
          <button className="btn" disabled={busy}>{busy ? t("saving") : t("paper.save")}</button>
        </div>
      </div>
    </form>
  );
}
