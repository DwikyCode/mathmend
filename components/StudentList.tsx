"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { resetAttempt, resetSheet } from "@/app/actions";
import type { Insight } from "@/lib/insight";
import type { quizLabels } from "@/lib/labels";
import { GROUPS, type ClassResult, type Group, type ResultRow } from "@/lib/results";
import { useSite } from "@/lib/site-text";
import { Ask } from "./Ask";
import { Again } from "./Icons";
import { WrongAnswers } from "./Insight";
import { Menu } from "./Menu";
import { useTopic } from "./Topic";

type Ids = { classId: string; quizId: string };
type Props = Ids & {
  labels: ReturnType<typeof quizLabels>; result: ClassResult; shared: boolean;
  /** Jawaban salah di kuis, per siswa. */
  wrong: Insight["wrong"];
  /** Panduan demo: di baris judul daftar, dan di bawah rincian siswa yang terbuka di HP. */
  hint?: ReactNode;
  after?: ReactNode;
  /** Masih ada siswa yang ditunggu, jadi hasilnya bisa dimuat ulang. */
  refresh: boolean;
  /** Hanya diisi selama panduan demo mengajak menekan sebuah nama: nama yang disorot. Nama mana pun boleh ditekan. */
  look?: { id: string; done: () => void };
};

/** Mulai lebar ini rincian siswa tampil di samping daftar, sama dengan batas di site.css. */
const SIDE = "(min-width: 900px)";

/** Satu kalimat pendek di sebelah nama: keadaan siswa sekarang. */
function useLine({ labels, result: room, shared }: Pick<Props, "labels" | "result" | "shared">) {
  const t = useSite();
  const topic = useTopic(labels);
  return ({ status, group, step, sheets, sheet, result }: ResultRow) => {
    if (sheets.some((s) => !s.check)) return t("line.practicing");
    if (step.outcome === "teacher") return t("line.stillHard");
    if (step.outcome === "ready") return t("line.improved");
    if (step.outcome === "other" && sheet) return t("line.next", { topic: topic(sheet, true) });
    if (group === "unfinished") return t(status === "working" ? "line.working" : "line.none");
    if (shared && group !== "ready") return t("line.notYet");
    const score = { n: result!.correct, total: room.questions };
    // Materi yang sama dengan kesimpulan kelas tidak diulang di setiap baris.
    const own = result!.start?.skill;
    return own && !(room.enough && own === room.start.skill) ? t("line.scoreReview", { ...score, topic: topic(own, true) }) : t("line.score", score);
  };
}

/** Yang harus dilakukan guru untuk satu siswa. */
function useAdvice({ labels }: Pick<Props, "labels">) {
  const t = useSite();
  const topic = useTopic(labels);
  return ({ name, status, group, step, sheets, sheet, result }: ResultRow) => {
    if (group === "unfinished") return t(status === "working" ? "do.working" : "do.none", { name });
    if (group === "ready") return t("do.ready", { name });
    // Materi yang terakhir dilatih, atau yang harus diulang lebih dulu menurut kuis.
    const now = topic((group === "help" ? sheets.at(-1)?.skill : sheet) ?? result?.start?.skill ?? "", true);
    return t(group === "help" ? "do.help" : step.outcome ? "do.next" : "do.practice", { name, topic: now });
  };
}

/** Rincian satu siswa: tindakan guru dulu, lalu hasil setelah latihan, jawaban yang belum tepat, dan nilai kuis per materi. */
function Detail({ row, classId, quizId, labels, result, wrong }: { row: ResultRow } & Omit<Props, "shared" | "hint" | "after" | "refresh" | "look">) {
  const t = useSite();
  const topic = useTopic(labels);
  const advice = useAdvice({ labels });
  const { name, result: r, sheets, status } = row;
  return (
    <div className="detail">
      <h3>{name}</h3>
      {r && r.doubts.length > 0 && <p className="doubt-note"><b>{t("doubt")}:</b> {r.doubts.map((d) => t(`doubt.${d}`, { n: r.blank })).join(", ")}. {t("doubt.note")}</p>}
      <p className={`advice ${row.group}`}>{advice(row)}</p>
      {sheets.length > 0 && (
        <section>
          <h4>{t("after.title")}</h4>
          <dl>
            {sheets.map((s) => (
              <div key={s.skill}><dt>{topic(s.skill)}</dt><dd>{s.check ? t("quizzes.of", { n: s.check.correct, total: s.check.of }) : t("line.practicing")}</dd></div>
            ))}
          </dl>
        </section>
      )}
      {r && <WrongAnswers wrong={wrong[row.id] ?? []} first={r.start?.skill} />}
      {r && (
        <section>
          <h4>{t("detail.quiz")}</h4>
          <dl>
            {r.scores.map((s) => <div key={s.skill}><dt>{topic(s.skill)}</dt><dd>{t("quizzes.of", { n: s.correct, total: s.of })}</dd></div>)}
            <div className="sum"><dt>{t("detail.total")}</dt><dd>{t("quizzes.of", { n: r.correct, total: result.questions })}</dd></div>
          </dl>
          {r.blank > 0 && !r.doubts.includes("blank") && <p className="muted small">{t("detail.blank", { n: r.blank })}</p>}
        </section>
      )}
      {/* Menghapus jawaban sengaja butuh satu tekanan lagi. */}
      {(status !== "none" || sheets.length > 0) && (
        <Menu className="more" label={t("more")}>
          {status !== "none" && <Ask className="link" label="quiz.reset" ask="quiz.resetAsk" yes="quiz.resetYes" vars={{ name }} run={() => resetAttempt(classId, quizId, row.id)} />}
          {sheets.length > 0 && <Ask className="link" label="sheet.reset" ask="sheet.resetAsk" yes="sheet.resetYes" vars={{ name }} run={() => resetSheet(classId, quizId, row.id)} />}
        </Menu>
      )}
    </div>
  );
}

type Filters = { group?: Group; start?: string; doubt?: "yes" };

/** Daftar siswa menurut tindakan guru. Hanya satu siswa yang terbuka: di laptop di samping daftar, di HP di bawah namanya. */
export function StudentList({ classId, quizId, labels, result, shared, wrong, hint, after, refresh, look }: Props) {
  const t = useSite();
  const topic = useTopic(labels);
  const line = useLine({ labels, result, shared });
  const router = useRouter();
  const [busy, begin] = useTransition();
  const [filters, setFilters] = useState<Filters>({});
  const [choosing, setChoosing] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const { rows } = result;

  const shown = rows.filter((r) =>
    (!filters.group || r.group === filters.group) &&
    (!filters.start || r.result?.start?.skill === filters.start) &&
    (!filters.doubt || (r.result?.doubts.length ?? 0) > 0));
  // Di laptop, siswa pertama sudah terbuka supaya guru tahu apa yang muncul saat sebuah nama ditekan.
  const side = shown.find((r) => r.id === picked) ?? shown[0];
  const options = [
    { key: "group", name: t("col.level"), options: GROUPS.map((g) => [g, t(`group.${g}`)] as const) },
    { key: "start", name: t("col.start"), options: labels.skills.map((s) => [s.id, topic(s.id)] as const) },
    { key: "doubt", name: t("filter.other"), options: [["yes", t("doubt")] as const] },
  ] as const;
  const detail = { classId, quizId, labels, result, wrong };

  function press(id: string) {
    look?.done();
    // Di laptop rinciannya selalu ada, jadi menekan nama yang sama tidak menutup apa pun.
    setPicked(picked === id && !window.matchMedia(SIDE).matches ? null : id);
  }

  return (
    <>
      <div className="list-head students" id="students">
        <h2>{t("results.students")}</h2>
        <p className="muted small" aria-live="polite">{shown.length < rows.length ? t("filter.count", { n: shown.length, total: rows.length }) : ""}</p>
        {hint}
        {refresh && <button type="button" className="link refresh" disabled={busy} aria-busy={busy} onClick={() => begin(() => router.refresh())}><Again />{t("quiz.refresh")}</button>}
        <Menu className="more drop" label={t("more")}>
          <button type="button" className="link" aria-expanded={choosing} onClick={(e) => { setChoosing(!choosing); e.currentTarget.closest("details")!.open = false; }}>{t(choosing ? "filter.hide" : "filter")}</button>
        </Menu>
      </div>
      {Object.values(filters).some(Boolean) && (
        <div className="chips">
          {options.map(({ key, name, options }) => {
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
          {options.map(({ key, name, options }) => (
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
      {shown.length === 0 ? <p className="muted">{t(rows.length ? "filter.empty" : "students.empty")}</p> : (
        <div className="split">
          <div className="groups">
            {GROUPS.map((g) => {
              const mine = shown.filter((r) => r.group === g);
              return mine.length > 0 && (
                <section key={g} id={g} className={`group ${g}`}>
                  <h3><span>{t(`group.${g}`)}</span> <b className="num">{mine.length}</b> <small>{t(`group.${g}Text`)}</small></h3>
                  <ul>
                    {mine.map((r) => (
                      <li key={r.id}>
                        <button type="button" className={["s-row", r === side && "side", r.id === look?.id && "demo-target"].filter(Boolean).join(" ")} aria-expanded={r.id === picked} onClick={() => press(r.id)}>
                          <b>{r.name}</b>
                          <span className="s-line">{line(r)}{(r.result?.doubts.length ?? 0) > 0 && <span className="doubt">{t("doubt")}</span>}</span>
                          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                        </button>
                        {r.id === picked && <div className="under"><Detail row={r} {...detail} />{after}</div>}
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
          {side && <aside className="beside" aria-live="polite"><Detail key={side.id} row={side} {...detail} /></aside>}
        </div>
      )}
    </>
  );
}
