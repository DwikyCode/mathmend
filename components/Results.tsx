"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useState, useTransition, type ReactNode } from "react";
import { resetAttempt, resetSheet, setQuizOpen, setStartSkill } from "@/app/actions";
import { pick, useLang } from "@/lib/i18n";
import type { quizLabels } from "@/lib/labels";
import { LEVELS, OUTCOMES, STATUSES, type ClassResult, type ResultRow, type Status } from "@/lib/results";
import { useSite } from "@/lib/site-text";
import type { Level, Outcome, Tally } from "@/lib/support";
import { Ask } from "./Ask";
import { CopyButton } from "./CopyButton";

type Props = {
  classId: string; className: string; quizId: string; code: string; isOpen: boolean;
  labels: ReturnType<typeof quizLabels>; result: ClassResult;
  /** Panduan kelas contoh, tepat di bawah kesimpulan. */
  guide?: ReactNode;
};

const percent = ({ correct, of }: Tally) => (of ? Math.round((correct * 100) / of) : 0);

/** Nama dasar yang pendek, untuk judul atau di tengah kalimat. */
function useTopic(labels: Props["labels"]) {
  const { lang } = useLang();
  return (id: string, inSentence = false) => {
    const skill = labels.skills.find((s) => s.id === id);
    const name = skill ? pick(skill, "short", lang) : id;
    return inSentence ? name.charAt(0).toLowerCase() + name.slice(1) : name;
  };
}

/** Warna hasil cek mengikuti tingkat bantuan; teksnya selalu tampil. */
const TONE: Record<Outcome, Level> = { ready: "ready", other: "monitor", teacher: "help" };
const OutcomeTag = ({ outcome }: { outcome: Outcome }) => <span className={`level ${TONE[outcome]}`}>{useSite()(`after.${outcome}`)}</span>;

/** Nilai satu dasar di kuis dan di cek setelah jembatan. */
function useBeforeAfter() {
  const t = useSite();
  return (row: ResultRow, { skill, check }: ResultRow["sheets"][number]) => {
    const before = row.result?.scores.find((s) => s.skill === skill);
    if (!check) return t("sheet.opened").toLowerCase();
    const after = t("after.after", { n: check.correct, of: check.of });
    return before ? `${t("after.before", { n: before.correct, of: before.of })} ${after}` : after;
  };
}

function Bar({ tally }: { tally: Tally }) {
  return <span className="meter" aria-hidden="true"><i style={{ width: `${percent(tally)}%` }} /></span>;
}

/** Kesimpulan kelas: apa yang diulang, berapa yang perlu dibantu, dan satu tombol. */
function Verdict({ classId, quizId, labels, result }: Props) {
  const t = useSite();
  const topic = useTopic(labels);
  const [busy, begin] = useTransition();
  const [failed, setFailed] = useState(false);
  const { lang } = useLang();
  const { start, levels, counts, rows } = result;
  const change = () => begin(async () => setFailed(Boolean((await setStartSkill(classId, quizId, start.near[0])).problem)));
  const near = new Intl.ListFormat(lang).format(start.near.map((s) => topic(s, true)));

  return (
    <section className="verdict">
      <div className="verdict-text">
        <p className="muted">{t("classes.done", { n: counts.finished, total: rows.length })}</p>
        <h2>{start.skill ? <>{t("results.first")} <mark>{topic(start.skill, true)}</mark></> : t("results.allCorrect")}</h2>
        {start.near.length > 0 && (
          <p className="verdict-near">{t("results.near", { topics: near })} <button type="button" className="link" disabled={busy} onClick={change}>{t("results.change")}</button></p>
        )}
        <p className="verdict-help">{levels.help ? t(levels.help === 1 ? "results.helpOne" : "results.help", { n: levels.help }) : t("results.helpNone")}</p>
        {failed && <p className="problem" role="alert">{t("errors.server")}</p>}
      </div>
      <Link href={`/classes/${classId}/quizzes/${quizId}/bridges`} className="btn">{t("results.bridge")}</Link>
      <ul className="tallies">
        {LEVELS.filter((l) => levels[l] > 0).map((l) => <li key={l}><strong className="num">{levels[l]}</strong><span className={`level ${l}`}>{t(`level.${l}`)}</span></li>)}
      </ul>
    </section>
  );
}

/** Belum cukup siswa yang selesai, jadi belum ada kesimpulan: yang dibutuhkan kelas adalah link kuisnya. */
function Waiting({ classId, quizId, code, isOpen, result: { counts, rows } }: Props) {
  const t = useSite();
  const [busy, begin] = useTransition();
  const [failed, setFailed] = useState(false);
  const reopen = () => begin(async () => setFailed(Boolean((await setQuizOpen(classId, quizId, true)).problem)));
  return (
    <section className="verdict">
      <div className="verdict-text">
        <h2>{!rows.length ? t("students.empty") : counts.finished ? t("results.few", { n: counts.finished, total: rows.length }) : t("classes.none")}</h2>
        {rows.length > 0 && <p>{t(isOpen ? "results.fewText" : "quiz.closedText")}</p>}
        {failed && <p className="problem" role="alert">{t("errors.server")}</p>}
      </div>
      {!rows.length ? <Link href={`/classes/${classId}/students`} className="btn">{t("students.add")}</Link>
        : isOpen ? <CopyButton path={`/q/${code}`} label="quiz.copy" />
        : <button type="button" className="btn" disabled={busy} onClick={reopen}>{t("quiz.reopen")}</button>}
    </section>
  );
}

/** Angka di balik kesimpulan kelas, tertutup sampai guru membukanya. */
function Details({ labels, result }: Pick<Props, "labels" | "result">) {
  const t = useSite();
  const topic = useTopic(labels);
  const { topics, outcomes } = result;
  return (
    <details className="fold class-detail">
      <summary>{t("results.more")}</summary>
      <p>{t("results.estimate")}</p>
      <ul className="topics">
        {topics.map((x) => (
          <li key={x.skill}>
            <span>{topic(x.skill)}</span>
            <span className="num">{t("results.topic", { p: percent(x) })}</span>
            <Bar tally={x} />
          </li>
        ))}
      </ul>
      {OUTCOMES.some((o) => outcomes[o] > 0) && (
        <div>
          <h3>{t("after.title")}</h3>
          <ul className="tallies">{OUTCOMES.filter((o) => outcomes[o] > 0).map((o) => <li key={o}><strong className="num">{outcomes[o]}</strong><OutcomeTag outcome={o} /></li>)}</ul>
          <p className="muted small">{t("after.note")}</p>
        </div>
      )}
    </details>
  );
}

type Filters = { level?: Level; start?: string; status?: Status; after?: Outcome };

/** Satu siswa. Alasan dan nilai per materi muncul saat namanya ditekan. */
function Row({ row, result, labels, classId, quizId, withAfter }: { row: ResultRow; result: ClassResult; withAfter: boolean } & Pick<Props, "labels" | "classId" | "quizId">) {
  const t = useSite();
  const topic = useTopic(labels);
  const beforeAfter = useBeforeAfter();
  const [opened, setOpen] = useState(false);
  // Setelah jawabannya dihapus, tidak ada lagi rincian untuk ditampilkan.
  const hasDetail = row.status !== "none" || row.sheets.length > 0;
  const open = opened && hasDetail;
  const { result: r, step } = row;
  const checked = row.sheets.filter((s) => s.check).at(-1);
  const why = r && [
    // Jumlah kosong cukup disebut sekali; kalau 2 atau lebih, muncul di baris "belum pasti".
    t(r.blank && !r.doubts.includes("blank") ? "why.blank" : "why.total", { n: r.correct, of: result.questions, b: r.blank }),
    r.start && t("why.start", { topic: topic(r.start.skill, true), n: r.start.correct, of: r.start.of }),
    // Setelah latihan, langkah berikutnya mengikuti hasil latihannya.
    !step.outcome && t(`level.${r.level}Text`),
  ].filter(Boolean).join(" ");
  return (
    <Fragment>
      <tr className={open ? "open" : undefined}>
        <td className="c-name">
          {!hasDetail ? row.name : (
            <button type="button" className="more" aria-expanded={open} aria-label={t("results.toggle", { name: row.name })} onClick={() => setOpen(!open)}>
              {row.name}
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          )}
        </td>
        <td className="c-status">
          {r ? <span className={`level ${r.level}`}>{t(`level.${r.level}`)}</span> : <span className={`state ${row.status}`}>{t(`status.${row.status}`)}</span>}
          {r && r.doubts.length > 0 && <span className="doubt">{t("doubt")}</span>}
        </td>
        <td className="c-start">{r?.start && <><span className="phone-only">{t("col.start")}: </span>{topic(r.start.skill, true)}</>}</td>
        {withAfter && (
          <td className="c-after">
            {step.outcome ? <OutcomeTag outcome={step.outcome} /> : row.sheets.length > 0 && <span className="state working">{t("status.working")}</span>}
            {/* Nama materi cukup disebut kalau berbeda dari kolom sebelahnya. */}
            {checked && <span className="after-line">{checked.skill !== r?.start?.skill && `${topic(checked.skill)}: `}{beforeAfter(row, checked)}</span>}
          </td>
        )}
      </tr>
      {open && (
        <tr className="detail">
          <td colSpan={withAfter ? 4 : 3}>
            <div className="detail-in">
              {r && (
                <div>
                  <p>{why}</p>
                  {r.doubts.length > 0 && <p className="doubt"><b>{t("doubt")}:</b> {r.doubts.map((d) => t(`doubt.${d}`, { n: r.blank })).join(", ")}. {t("doubt.note")}</p>}
                  <ul className="topics">
                    {r.scores.map((s) => <li key={s.skill}><span>{topic(s.skill)}</span><span className="num">{t("quizzes.of", { n: s.correct, total: s.of })}</span><Bar tally={s} /></li>)}
                  </ul>
                </div>
              )}
              {row.sheets.length > 0 && (
                <div>
                  <h3>{t("sheet.title")}</h3>
                  <ul className="topics">
                    {row.sheets.map((s) => <li key={s.skill}><span>{topic(s.skill)}</span><span className="first-up">{beforeAfter(row, s)}</span></li>)}
                  </ul>
                  {step.outcome === "other" && row.sheets.every((s) => s.check) && step.sheet && <p>{t("after.next", { topic: topic(step.sheet, true) })}</p>}
                  <Ask className="link" label="sheet.reset" ask="sheet.resetAsk" yes="sheet.resetYes" vars={{ name: row.name }} run={() => resetSheet(classId, quizId, row.id)} />
                </div>
              )}
              <Ask className="link" label="quiz.reset" ask="quiz.resetAsk" yes="quiz.resetYes" vars={{ name: row.name }} run={() => resetAttempt(classId, quizId, row.id)} />
            </div>
          </td>
        </tr>
      )}
    </Fragment>
  );
}

export function Results(props: Props) {
  const { classId, className, quizId, labels, result } = props;
  const t = useSite();
  const { lang } = useLang();
  const topic = useTopic(labels);
  const router = useRouter();
  const [busy, begin] = useTransition();
  const [filters, setFilters] = useState<Filters>({});
  const [choosing, setChoosing] = useState(false);
  const { rows, counts } = result;
  // Kolom hasil setelah latihan baru muncul setelah ada hasilnya.
  const withAfter = OUTCOMES.some((o) => result.outcomes[o] > 0);

  const shown = rows.filter((r) =>
    (!filters.level || r.result?.level === filters.level) &&
    (!filters.start || r.result?.start?.skill === filters.start) &&
    (!filters.status || r.status === filters.status) &&
    (!filters.after || r.step.outcome === filters.after));
  const groups = [
    { key: "level", name: t("col.level"), options: LEVELS.map((l) => [l, t(`level.${l}`)] as const) },
    { key: "start", name: t("col.start"), options: labels.skills.map((s) => [s.id, topic(s.id)] as const) },
    { key: "status", name: t("col.quiz"), options: STATUSES.map((s) => [s, t(`status.${s}`)] as const) },
    { key: "after", name: t("col.after"), options: withAfter ? OUTCOMES.map((o) => [o, t(`after.${o}`)] as const) : [] },
  ] as const;

  return (
    <div className="rise">
      <Link href={`/classes/${classId}`} className="crumb">← {className}</Link>
      <h1>{pick(labels, "title", lang)}</h1>

      {result.enough ? <Verdict {...props} /> : <Waiting {...props} />}
      {props.guide}
      {result.enough && <Details labels={labels} result={result} />}

      <section className="section">
        <div className="list-head">
          <h2>{t("results.students")}</h2>
          <p className="muted small" aria-live="polite">
            {shown.length < rows.length
              ? t("filter.count", { n: shown.length, total: rows.length })
              : (["working", "none"] as const).filter((s) => counts[s] > 0).map((s) => t(`count.${s}`, { n: counts[s] })).join(", ")}
          </p>
          <button type="button" className="chip add" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>{t("filter")}</button>
          <button type="button" className="link" disabled={busy} onClick={() => begin(() => router.refresh())}>{t("quiz.refresh")}</button>
        </div>
        {Object.values(filters).some(Boolean) && (
          <div className="chips">
            {groups.map(({ key, name, options }) => {
              const label = options.find(([id]) => id === filters[key])?.[1];
              return label && (
                <button key={key} type="button" className="chip" aria-label={`${t("filter.clear")}: ${name}, ${label}`} onClick={() => setFilters({ ...filters, [key]: undefined })}>
                  <span><span className="muted">{name}:</span> {label}</span><span aria-hidden="true">×</span>
                </button>
              );
            })}
          </div>
        )}
        {choosing && (
          <div className="filters rise">
            {groups.filter((g) => g.options.length > 0).map(({ key, name, options }) => (
              <fieldset key={key}>
                <legend className="muted small">{name}</legend>
                <div className="chips">
                  {options.map(([id, label]) => (
                    <button key={id} type="button" className="chip" aria-pressed={filters[key] === id} onClick={() => setFilters({ ...filters, [key]: filters[key] === id ? undefined : id })}>{label}</button>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        )}
        <table className="results">
          <thead>
            <tr><th>{t("students.name")}</th><th>{t("col.level")}</th><th>{t("col.start")}</th>{withAfter && <th>{t("col.after")}</th>}</tr>
          </thead>
          <tbody>
            {shown.map((r) => <Row key={r.id} row={r} result={result} labels={labels} classId={classId} quizId={quizId} withAfter={withAfter} />)}
            {shown.length === 0 && <tr className="none"><td colSpan={withAfter ? 4 : 3} className="muted">{t(rows.length ? "filter.empty" : "students.empty")}</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  );
}
