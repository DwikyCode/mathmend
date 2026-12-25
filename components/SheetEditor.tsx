"use client";

import { Fragment, useEffect, useRef, useState, useTransition } from "react";
import { saveSheet, type Problem } from "@/app/actions";
import { MAX_BLOCKS } from "@/lib/bridge";
import { useLang } from "@/lib/i18n";
import { useSite } from "@/lib/site-text";
import type { Block, Sheet } from "@/lib/types";

/** `from` menunjuk bagian di lembar yang sekarang; null untuk bagian yang baru ditambahkan. */
type Draft = Block & { from: number | null; key: number };
type Props = { classId: string; quizId: string; skill: string; sheet: Sheet; onClose: () => void };

export function SheetEditor({ classId, quizId, skill, sheet, onClose }: Props) {
  const t = useSite();
  const { lang } = useLang();
  const [goal, setGoal] = useState({ text_en: sheet.text_en, text_id: sheet.text_id });
  const [blocks, setBlocks] = useState<Draft[]>(() => sheet.blocks.map((b, i) => ({ ...b, from: i, key: i })));
  const [next, setNext] = useState(sheet.blocks.length);
  const [problem, setProblem] = useState<Problem>();
  const [busy, begin] = useTransition();
  // Tombol "Ubah isi" ada di bawah isi lembar, jadi layarnya dikembalikan ke awal formulir.
  const top = useRef<HTMLFormElement>(null);
  useEffect(() => {
    top.current?.scrollIntoView({ block: "start" });
  }, []);

  const set = (key: number, change: Partial<Block>) => setBlocks(blocks.map((b) => (b.key === key ? { ...b, ...change } : b)));
  function addAfter(at: number) {
    setBlocks([...blocks.slice(0, at + 1), { kind: "explain", text_en: "", text_id: "", from: null, key: next }, ...blocks.slice(at + 1)]);
    setNext(next + 1);
  }
  const rows = (text = "") => Math.min(12, Math.max(2, Math.ceil(text.length / 80) + text.split("\n").length - 1));

  return (
    <form
      ref={top} className="editor"
      onSubmit={(e) => {
        e.preventDefault();
        setProblem(undefined);
        begin(async () => {
          const r = await saveSheet(classId, quizId, skill, { ...goal, blocks }).catch(() => ({ problem: "server" as const }));
          if (r.problem) setProblem(r.problem);
          else onClose();
        });
      }}
    >
      <p className="hint">{t("bridge.editing")}</p>
      <label className="field">
        <b>{t("bridge.goal")}</b>
        <textarea rows={2} maxLength={300} value={goal[`text_${lang}`]} onChange={(e) => setGoal({ ...goal, [`text_${lang}`]: e.target.value })} />
      </label>
      {blocks.map((b, i) => (
        <Fragment key={b.key}>
          <fieldset className="editor-part">
            <legend>{i + 1}. {t(`bridge.kind.${b.kind}`)}</legend>
            {b.kind !== "try" && (
              <label className="field"><span>{t("bridge.heading")}</span><input maxLength={120} value={b[`heading_${lang}`] ?? ""} onChange={(e) => set(b.key, { [`heading_${lang}`]: e.target.value })} /></label>
            )}
            <label className="field">
              <span>{t(b.kind === "try" ? "bridge.question" : "bridge.text")}</span>
              <textarea rows={rows(b[`text_${lang}`])} maxLength={1500} autoFocus={b.from === null} value={b[`text_${lang}`]} onChange={(e) => set(b.key, { [`text_${lang}`]: e.target.value })} />
            </label>
            {b.kind === "try" && (
              <label className="field"><span>{t("bridge.answer")}</span><textarea rows={rows(b[`answer_${lang}`])} maxLength={500} value={b[`answer_${lang}`] ?? ""} onChange={(e) => set(b.key, { [`answer_${lang}`]: e.target.value })} /></label>
            )}
            {(b.figure || b.answer_figure) && <p className="muted small">{t("bridge.figure")}</p>}
            <button type="button" className="link red" onClick={() => setBlocks(blocks.filter((x) => x.key !== b.key))}>{t("bridge.remove")}</button>
          </fieldset>
          {blocks.length < MAX_BLOCKS && <button type="button" className="chip add" onClick={() => addAfter(i)}>+ {t("bridge.add")}</button>}
        </Fragment>
      ))}
      {blocks.length === 0 && <button type="button" className="chip add" onClick={() => addAfter(-1)}>+ {t("bridge.add")}</button>}
      {problem && <p className="problem" role="alert">{t(`errors.${problem}`)}</p>}
      <div className="bottom">
        <button type="button" className="btn light" disabled={busy} onClick={onClose}>{t("cancel")}</button>
        <button className="btn" disabled={busy}>{busy ? t("saving") : t("bridge.save")}</button>
      </div>
    </form>
  );
}
