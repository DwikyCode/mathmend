"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { saveSheet, setBridgeOpen } from "@/app/actions";
import { pick, useLang } from "@/lib/i18n";
import type { quizLabels } from "@/lib/labels";
import { stepPath } from "@/lib/next-action";
import { sheetScreens } from "@/lib/screens";
import { doneWith, progressOf, readersOf, stillWaiting, type ClassResult, type ResultRow } from "@/lib/results";
import type { QuizSheet } from "@/lib/sheets";
import { useSite } from "@/lib/site-text";
import type { Reason } from "@/lib/types";
import { Ask } from "./Ask";
import { Hint, useDemoKept } from "./DemoGuide";
import { Live } from "./Live";
import { QuestionKey } from "./QuestionKey";
import { QuizAct } from "./QuizAct";
import { ShareLink } from "./ShareLink";
import { SheetBody, useBlockTitle } from "./SheetBody";
import { SheetEditor } from "./SheetEditor";
import { useTopic } from "./Topic";

type Ids = { classId: string; quizId: string };
type Props = Ids & {
  code: string; isOpen: boolean; quizOpen: boolean;
  /** Kuis contoh di kelas demo; kuis buatan pengunjung sendiri tidak dipandu. */
  isSample: boolean;
  /** Sidik keadaan kuis ini, untuk status langsung. */
  stamp: string;
  labels: ReturnType<typeof quizLabels>; result: ClassResult; sheets: QuizSheet[];
};

const names = (rows: ResultRow[]) => rows.map((r) => r.name).join(", ");

/** Isi satu lembar latihan, tertutup sampai guru membukanya. Mengubahnya dilakukan dari dalam sini. */
function SheetContent({ classId, quizId, item }: Ids & { item: QuizSheet }) {
  const t = useSite();
  const { lang } = useLang();
  const blockTitle = useBlockTitle();
  const [editing, setEditing] = useState(false);
  return (
    <details className="fold line">
      <summary>{t("bridge.view")}{item.edited && <span className="tag">{t("bridge.edited")}</span>}</summary>
      {editing ? <SheetEditor classId={classId} quizId={quizId} skill={item.skill} sheet={item.sheet} onClose={() => setEditing(false)} /> : (
        <>
          <div className="sheet-read">
            <p className="wide muted">{pick(item.sheet, "text", lang)}</p>
            {/* Satu kotak sama dengan satu layar di HP siswa. */}
            {sheetScreens(item.sheet.blocks).map((blocks, i) => (
              <section key={i}>{blocks.map((b, n) => <div key={n}><h4>{blockTitle(b)}</h4><SheetBody block={b} answer /></div>)}</section>
            ))}
            <p className="wide"><b>{t("bridge.checks")}</b> <span className="muted">{t("bridge.checksText")}</span></p>
            {item.checks.map((q, n) => <ol key={q.id} className="qlist"><QuestionKey q={q} number={n + 1} /></ol>)}
          </div>
          <div className="row quiet">
            <button type="button" className="link" onClick={() => setEditing(true)}>{t("bridge.edit")}</button>
            {item.edited && <Ask label="bridge.restore" ask="bridge.restoreAsk" yes="bridge.restoreYes" className="link" run={() => saveSheet(classId, quizId, item.skill, null)} />}
          </div>
        </>
      )}
    </details>
  );
}

/** Alasan cara mengajar di lembar ini, dengan sumbernya. Tidak tampil di halaman siswa. */
function Why({ reason }: { reason: Reason }) {
  const t = useSite();
  const { lang } = useLang();
  return (
    <details className="fold line">
      <summary>{t("bridge.why")}</summary>
      <p>{pick(reason, "text", lang)}</p>
      <ul className="refs">{reason.references.map((r) => <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{pick(r, "label", lang)}</a></li>)}</ul>
      <p className="muted small">{t("bridge.whyNote")}</p>
    </details>
  );
}

/** Langkah 3: latihan yang dipakai kelas di atas dengan satu tombol, sisanya tertutup. */
export function Bridges({ classId, quizId, code, isOpen, quizOpen, isSample, stamp, labels, result, sheets }: Props) {
  const t = useSite();
  const topic = useTopic(labels);
  const [busy, begin] = useTransition();
  const [failed, setFailed] = useState(false);
  const share = (open: boolean) => begin(async () => setFailed(Boolean((await setBridgeOpen(classId, quizId, open)).problem)));
  const { rows, start, counts, enough } = result;
  const main = enough ? sheets.find((s) => s.skill === start.skill) : undefined;
  const readers = (skill: string) => readersOf(rows, skill, quizOpen);
  // Lembar yang paling banyak dipakai di atas.
  const others = sheets.filter((s) => s !== main).sort((a, b) => readers(b.skill).length - readers(a.skill).length);
  const waiting = rows.filter((r) => r.sheet && (r.status === "finished" || !quizOpen)).length;
  const students = (n: number) => t(n === 1 ? "students.one" : "students.count", { n });
  // Setelah ada yang selesai, daftarnya tinggal berisi yang belum. Jumlah yang sudah selesai ikut disebut supaya tidak terlihat seperti siswanya hilang.
  const forWhom = (skill: string) => {
    const list = readers(skill);
    const done = doneWith(rows, skill).length;
    if (!done) return list.length ? t("bridge.for", { n: list.length, names: names(list) }) : t("bridge.forNone");
    return [t("bridge.done", { a: students(done) }), ...(list.length ? [t("bridge.left", { names: names(list) })] : [])].join("\n");
  };
  // Berapa siswa yang mengulang materi kelas, dan berapa yang mengulang materi lain.
  const same = main ? readers(main.skill).length : 0;
  const split = main && same > 0
    ? t(waiting > same ? "bridge.split" : "bridge.same", { a: students(same), topic: topic(main.skill, true), b: students(waiting - same) })
    : t(waiting === 1 ? "bridge.waitingOne" : "bridge.waiting", { n: waiting });
  const canShare = rows.some((r) => r.sheet);
  // Belum ada hasil kuis satu pun, jadi belum ada yang bisa dilatih.
  const early = !isOpen && counts.finished === 0;
  // Di demo, tombol utamanya disorot sampai latihannya dibagikan dan hasilnya dilihat lagi.
  const [kept] = useDemoKept(quizId);
  const guided = isSample && (isOpen ? !kept.seen && rows.some((r) => r.sheets.length > 0) : canShare && !early);
  const primary = guided ? "btn demo-target" : "btn";
  const ready = rows.filter((r) => !r.sheet && (r.step.outcome ?? r.result?.level) === "ready");
  const teacher = rows.filter((r) => !r.sheet && r.step.outcome === "teacher");

  const list = (
    <>
      <p className="muted">{t(main ? "bridge.othersText" : "bridge.each")}</p>
      <ul>
        {others.map((s) => (
          <li key={s.skill} className="sheet-card">
            <h3>{topic(s.skill)}</h3>
            {!early && <p className="muted for-whom">{forWhom(s.skill)}</p>}
            <SheetContent classId={classId} quizId={quizId} item={s} />
            {s.reason && <Why reason={s.reason} />}
          </li>
        ))}
      </ul>
      {teacher.length > 0 && <p className="muted section-note">{t("bridge.teacher", { names: names(teacher) })}</p>}
      {ready.length > 0 && <p className="muted section-note">{t("bridge.ready", { names: names(ready) })}</p>}
    </>
  );

  return (
    <div className="rise">
      <section className="verdict">
        <div className="verdict-text">
          <p>{isOpen ? <span className="state finished">{t("bridge.shared")}</span>
            : waiting && !early ? split
            : t(counts.finished ? "bridge.nobody" : "classes.none")}</p>
          <h1>{main ? <>{t("bridge.main")} <mark>{topic(main.skill, true)}</mark></> : t(early ? "bridge.early" : enough ? "bridge.allReady" : "bridge.title")}</h1>
          <p>{t(isOpen ? (isSample ? "demo.shared" : "bridge.openText") : early && rows.length && !quizOpen ? "quiz.closedText" : "bridge.sameLink")}</p>
          <Live classId={classId} quizId={quizId} stamp={stamp} quiz={null} practice={progressOf(rows, isOpen).practice} watch={stillWaiting(rows, isOpen)} />
          {isOpen && (
            <div className="named-link">
              <b aria-hidden="true">{t("bridge.link")}</b>
              <ShareLink path={`/q/${code}`} label={t("bridge.link")} copy="bridge.copy" main={!guided} />
            </div>
          )}
          {failed && <p className="problem" role="alert">{t("errors.server")}</p>}
        </div>
        <div className="verdict-act">
          {early ? <QuizAct classId={classId} quizId={quizId} code={code} isOpen={quizOpen} total={rows.length} />
            : isOpen || !canShare ? <Link href={stepPath(classId, quizId, 2)} className={primary}>{t("next.back")}</Link>
            : <button type="button" className={primary} disabled={busy} onClick={() => share(true)}>{t("bridge.open")}</button>}
          {guided && <Hint point="up">{isOpen ? t("demo.back", { button: t("next.back") }) : t("demo.pressShare", { button: t("bridge.open") })}</Hint>}
          {isOpen && (
            <>
              <a className="btn soft" href={`/q/${code}`}>{t("quiz.preview")}</a>
              <button type="button" className="link" disabled={busy} onClick={() => share(false)}>{t("bridge.close")}</button>
            </>
          )}
        </div>
      </section>

      {main ? (
        <div className="folds">
          <p className="muted for-whom">{forWhom(main.skill)}</p>
          <SheetContent key={main.skill} classId={classId} quizId={quizId} item={main} />
          {main.reason && <Why reason={main.reason} />}
          {others.length > 0 && <details className="fold line"><summary>{t("bridge.others")}</summary>{list}</details>}
        </div>
      ) : <section className="section">{list}</section>}
      {sheets.some((s) => !s.reviewed) && <p className="muted small folds-note">{t("quiz.unreviewed")}</p>}
    </div>
  );
}
