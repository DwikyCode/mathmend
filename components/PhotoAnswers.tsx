"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { savePhoto, type Problem } from "@/app/actions";
import { LETTERS } from "@/lib/answer-sheet";
import { pick, useLang } from "@/lib/i18n";
import { stepPath } from "@/lib/next-action";
import { openPhoto } from "@/lib/photo";
import { rowAt, type Mark, type Reading } from "@/lib/read-sheet";
import { useSite } from "@/lib/site-text";

type Student = { id: string; name: string; /** Sudah punya nilai dari kertas. */ scored: boolean };
type Props = { classId: string; quizId: string; code: string; title: { title_en: string; title_id: string }; /** Jumlah soal. */ total: number; /** Tanpa siswa yang memakai link. */ students: Student[] };
/** Jawaban yang akan disimpan: huruf, "" kosong, atau null kalau guru belum memilih. */
type Choice = string | null;

const choiceOf = (m: Mark): Choice => (m === "unsure" ? null : m === "blank" ? "" : m);

/** Guru memilih siswa, memotret tabel jawabannya, mencocokkan hasil bacaan dengan fotonya, lalu menyimpan. Fotonya tidak keluar dari browser. */
export function PhotoAnswers({ classId, quizId, code, title, total, students }: Props) {
  const t = useSite();
  const { lang } = useLang();
  const [id, setId] = useState(() => students.find((s) => !s.scored)?.id ?? "");
  const [photo, setPhoto] = useState<{ url: string; reading: Reading } | null>(null);
  const [choices, setChoices] = useState<Choice[]>([]);
  const [state, setState] = useState<"reading" | "broken" | null>(null);
  const [problem, setProblem] = useState<Problem | "missing">();
  const [saved, setSaved] = useState("");
  const [busy, begin] = useTransition();
  const turn = useRef(0);
  const url = photo?.url;
  // Foto dilepas dari memori begitu diganti atau halamannya ditutup.
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const student = students.find((s) => s.id === id);
  const paper = `${stepPath(classId, quizId, 2)}/paper`;
  const reading = photo?.reading;
  const missing = choices.flatMap((c, n) => (c === null ? [n + 1] : []));
  const clear = () => { turn.current++; setPhoto(null); setChoices([]); setProblem(undefined); setState(null); };

  async function open(file: File) {
    clear();
    setSaved("");
    setState("reading");
    const mine = turn.current;
    // Beri kesempatan tulisan "Membaca foto" tampil sebelum browser sibuk menghitung.
    await new Promise((done) => setTimeout(done, 50));
    try {
      const next = await openPhoto(file, total);
      if (mine !== turn.current) return URL.revokeObjectURL(next.url);
      setPhoto(next);
      setChoices(next.reading.ok ? next.reading.marks.map(choiceOf) : Array.from({ length: total }, () => null));
      setState(null);
    } catch {
      if (mine === turn.current) setState("broken");
    }
  }
  function save() {
    if (!student) return;
    if (missing.length) return setProblem("missing");
    begin(async () => {
      const r = await savePhoto(classId, quizId, student.id, choices as string[]).catch(() => ({ problem: "server" as const, correct: undefined }));
      if (r.problem) return setProblem(r.problem);
      setSaved(t("photo.done", { name: student.name, n: r.correct ?? 0, total }));
      clear();
      // Siswa berikutnya yang belum punya nilai langsung terpilih.
      const at = students.indexOf(student);
      setId([...students.slice(at + 1), ...students.slice(0, at)].find((s) => !s.scored)?.id ?? "");
    });
  }

  return (
    <div className="photo rise">
      <div>
        <h1>{t("photo.title")}</h1>
        <p>{t("photo.lead")}</p>
        <p className="match">{t("photo.match", { title: pick(title, "title", lang), code })}</p>
        <p className="muted small">{t("photo.private")}</p>
      </div>
      {saved && <p className="photo-saved" role="status">{saved}</p>}
      <div className="photo-start">
        <label className="field">
          <b>{t("photo.student")}</b>
          <select value={id} disabled={busy} onChange={(e) => { clear(); setId(e.target.value); }}>
            <option value="">{t("photo.choose")}</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}{s.scored ? ` (${t("photo.saved")})` : ""}</option>)}
          </select>
        </label>
        <label className={photo ? "btn light file" : "btn file"}>
          {t(state === "reading" ? "photo.reading" : photo ? "photo.again" : "photo.take")}
          <input type="file" accept="image/*" disabled={!student || busy || state === "reading"} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) void open(file); }} />
        </label>
        <Link href={paper} className="link">{t("photo.type")}</Link>
      </div>
      {state === "broken" && <p className="problem" role="alert">{t("photo.broken")}</p>}
      {reading && !reading.ok && <p className="problem" role="alert">{t(`photo.${reading.reason}`)}</p>}
      {photo && student && (
        <div className="photo-check">
          <div className="photo-view">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.url} alt={t("photo.alt")} />
            {reading?.ok && reading.marks.map((m, n) => {
              if (m !== "unsure" && m !== "blank") return null;
              const { left, top, width, height } = rowAt(n, total);
              return <i key={n} aria-hidden="true" style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }} />;
            })}
          </div>
          <section>
            <h2>{t("photo.result", { name: student.name })}</h2>
            <p className="muted small">{t("photo.check")}</p>
            <ol className="photo-list">
              {choices.map((c, n) => (
                <li key={n} className={c ? undefined : "look"}>
                  <b>{n + 1}</b>
                  <div className="letters" role="group" aria-label={String(n + 1)}>
                    {[...LETTERS, ""].map((l) => (
                      <button key={l} type="button" aria-pressed={c === l} onClick={() => { setProblem(undefined); setChoices(choices.map((x, i) => (i === n ? l : x))); }}>{l ? l.toUpperCase() : t("photo.blank")}</button>
                    ))}
                  </div>
                  {!c && <small>{t(c === null ? "photo.unsure" : "photo.isBlank")}</small>}
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
      {photo && student && (
        <div className="bottom">
          {problem ? <p className="problem" role="alert">{problem === "missing" ? t("photo.missing", { list: missing.join(", ") }) : t(`errors.${problem}`)}</p>
            : <span className="muted">{student.scored && t("photo.replace", { name: student.name })}</span>}
          <button type="button" className="btn" disabled={busy} onClick={save}>{busy ? t("saving") : t("photo.save", { name: student.name })}</button>
        </div>
      )}
    </div>
  );
}
