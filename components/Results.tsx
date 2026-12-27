"use client";

import Link from "next/link";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { setStartSkill } from "@/app/actions";
import { guideFor } from "@/lib/demo-guide";
import { pick, useLang } from "@/lib/i18n";
import type { Insight as ClassInsight, PatternView } from "@/lib/insight";
import type { quizLabels } from "@/lib/labels";
import { stepPath } from "@/lib/next-action";
import { OUTCOMES, progressOf, type ClassResult } from "@/lib/results";
import { useSite } from "@/lib/site-text";
import type { Tally } from "@/lib/support";
import { DemoEnd, Hint, ResultsHint, useDemoKept } from "./DemoGuide";
import { AboutLink, HowText, Insight, OtherPatterns, PhoneExample } from "./Insight";
import { Live } from "./Live";
import { QuizAct } from "./QuizAct";
import { StudentList } from "./StudentList";
import { useTopic } from "./Topic";

type Props = {
  classId: string; quizId: string; code: string; isOpen: boolean;
  /** Kelas demo. */
  isDemo: boolean;
  /** Kuis contoh di kelas demo, jadi panduannya tampil. Kuis buatan pengunjung sendiri tidak dipandu. */
  isSample: boolean;
  /** Latihannya sudah dibagikan. */
  shared: boolean;
  /** Sidik keadaan kuis ini, untuk status langsung. */
  stamp: string;
  labels: ReturnType<typeof quizLabels>; result: ClassResult;
  /** Pola kelas, dan jawaban salah setiap siswa. */
  insight: ClassInsight;
  /** Di demo: siswa yang latihannya dibuka pengunjung ini. */
  mine: string[];
};
/** Panduan demo di kepala halaman; `point` berarti tombol utamanya yang harus ditekan. */
type Shown = Props & { hint?: ReactNode; point?: boolean; /** Panduan demo masih meminta hal lain, jadi tombol ini belum menjadi ajakan utama. */ calm?: boolean; /** Kalau ada pola kelas: ajakan di dalam kotak pola, dan di bawah tombol utama. */ look?: ReactNode; next?: ReactNode };

const percent = ({ correct, of }: Tally) => (of ? Math.round((correct * 100) / of) : 0);

/** Semua rincian di balik kesimpulan kelas, dalam satu bagian yang tertutup: nilai per materi, pola lain, dan cara membacanya. */
function Details({ labels, result: { topics, outcomes }, patterns, practiced }: Pick<Props, "labels" | "result"> & { patterns: PatternView[]; practiced: boolean }) {
  const t = useSite();
  const topic = useTopic(labels);
  return (
    <details className="fold class-detail">
      <summary>{t("results.more")}</summary>
      <PhoneExample main={patterns[0]} />
      <section>
        <h2>{t("results.topics")}</h2>
        <ul className="topics">
          {topics.map((x) => (
            <li key={x.skill}>
              <span>{topic(x.skill)}</span>
              <span className="num">{t("results.topic", { p: percent(x) })}</span>
              <span className="meter" aria-hidden="true"><i style={{ width: `${percent(x)}%` }} /></span>
            </li>
          ))}
        </ul>
      </section>
      <OtherPatterns patterns={patterns.slice(1)} practiced={practiced} />
      <section className="muted small">
        <h2>{t("insight.how")}</h2>
        {patterns.length > 0 && <HowText />}
        <p>{t("results.estimate")}{OUTCOMES.some((o) => outcomes[o] > 0) && ` ${t("after.note")}`}</p>
        <AboutLink />
      </section>
    </details>
  );
}

/** Kesimpulan kelas: apa yang sudah terjadi, apa artinya, dan satu tombol ke langkah berikutnya. */
function Verdict({ classId, quizId, isDemo, isSample, shared, labels, result, insight, hint, point, calm, look, next }: Shown) {
  const t = useSite();
  const { lang } = useLang();
  const topic = useTopic(labels);
  const [busy, begin] = useTransition();
  const [failed, setFailed] = useState(false);
  const { start, groups, counts, outcomes, rows } = result;
  const chapter = pick(labels, "short", lang);
  const change = () => begin(async () => setFailed(Boolean((await setStartSkill(classId, quizId, start.near[0])).problem)));
  const near = new Intl.ListFormat(lang).format(start.near.map((s) => topic(s, true)));
  const practiced = OUTCOMES.reduce((sum, o) => sum + outcomes[o], 0);

  // Setelah ada yang selesai latihan, yang penting adalah siapa yang masih perlu didampingi.
  const [happened, meaning, mark] = practiced
    ? [
        t(practiced === 1 ? "results.practicedOne" : "results.practiced", { n: practiced }),
        groups.help ? t("results.stay", { chapter }) : t("results.stayNone", { chapter }),
        groups.help ? t(groups.help === 1 ? "results.stayOne" : "results.stayMany", { n: groups.help }) : "",
      ]
    : [
        isSample && !shared ? t("demo.start", { n: counts.finished }) : t("results.done", { n: counts.finished, total: rows.length }),
        start.skill ? t("results.review", { chapter }) : t("results.allCorrect", { chapter }),
        start.skill ? topic(start.skill, true) : "",
      ];
  return (
    <section className="verdict" id="summary">
      <div className="verdict-text">
        <p className={isSample && !shared ? "not-phone" : undefined}>{happened}</p>
        <h1>{meaning} {mark && <mark>{mark}</mark>}</h1>
        {!practiced && start.near.length > 0 && (
          <p className="verdict-near">{t("results.near", { topics: near })} <button type="button" className="link" disabled={busy} onClick={change}>{t("results.change")}</button></p>
        )}
        {failed && <p className="problem" role="alert">{t("errors.server")}</p>}
      </div>
      <Insight main={insight.patterns[0]} practiced={practiced > 0} hint={look} />
      <div className={calm ? "verdict-act not-phone" : "verdict-act"}>
        <Link href={stepPath(classId, quizId, 3)} className={shared || calm ? "btn light" : point ? "btn demo-target" : "btn"}>{t(shared ? "results.seePractice" : "next.practice")}</Link>
        {shared && !isDemo && <Link href={`/classes/${classId}/new-quiz`} className="link">{t("quizzes.new")}</Link>}
        {next}
        {point && <Hint point="up" only={insight.patterns.length ? "phone" : undefined}>{t("demo.press", { button: t("next.practice") })}</Hint>}
      </div>
      {hint}
      <Details labels={labels} result={result} patterns={insight.patterns} practiced={practiced > 0} />
    </section>
  );
}

/** Belum cukup siswa yang selesai, jadi belum ada kesimpulan: yang dibutuhkan kelas adalah link kuisnya. */
function Waiting({ classId, quizId, code, isOpen, result: { counts, rows } }: Props) {
  const t = useSite();
  return (
    <section className="verdict">
      <div className="verdict-text">
        <h1>{!rows.length ? t("students.empty") : counts.finished ? t("results.few", { n: counts.finished, total: rows.length }) : t("classes.none")}</h1>
        {rows.length > 0 && <p>{t(isOpen ? "results.fewText" : "quiz.closedText")}</p>}
      </div>
      <div className="verdict-act"><QuizAct classId={classId} quizId={quizId} code={code} isOpen={isOpen} total={rows.length} /></div>
    </section>
  );
}

/** Langkah 2: satu kesimpulan, lalu siswa menurut apa yang perlu dilakukan guru. */
export function Results(props: Props) {
  const { classId, quizId, code, labels, result, shared, isSample, mine } = props;
  const t = useSite();
  const [kept, keep] = useDemoKept(quizId);
  const guide = isSample && result.enough ? guideFor(result.rows, shared, kept, mine) : null;
  useEffect(() => {
    if (isSample && shared) keep({ seen: true });
  }, [isSample, shared, keep]);
  // Di HP, kotak pola membuat daftar siswa turun, jadi ajakannya di dekat pola dan tombol utama. Di laptop selalu di baris judul daftar.
  const pattern = props.insight.patterns.length > 0;
  const hint = (only: "wide" | "phone") => guide && !(pattern && only === "phone") && <ResultsHint guide={guide} code={code} only={only} pattern={pattern} />;
  const near = guide && pattern && <ResultsHint guide={guide} code={code} only="phone" pattern />;
  const above = (only: "wide" | "phone") => guide?.step === "share" && <Hint only={only} jump={{ to: "up", href: "#summary" }}>{t("demo.pressAbove", { button: t("next.practice") })}</Hint>;
  return (
    <div className="rise">
      {guide?.step === "end" && <DemoEnd student={guide.student} />}
      {result.enough ? <Verdict {...props} hint={hint("phone")} point={guide?.step === "share"} calm={guide?.step === "look"} look={guide?.step === "look" && near} next={guide?.step === "try" && near} /> : <Waiting {...props} />}
      {result.rows.length > 0 && (
        <StudentList
          classId={classId} quizId={quizId} labels={labels} result={result} shared={shared} wrong={props.insight.wrong}
          live={<Live classId={classId} quizId={quizId} stamp={props.stamp} {...progressOf(result.rows, shared)} />}
          hint={guide?.step === "share" && pattern ? above("wide") : hint("wide")} after={above("phone")}
          look={guide?.step === "look" ? { id: guide.student.id, done: () => keep({ looked: true }) } : undefined}
        />
      )}
    </div>
  );
}
