"use client";

import { useState, useTransition } from "react";
import { addStudents, deleteClass, removeStudent, renameStudent, type Problem, type Result } from "@/app/actions";
import type { ClassRow, StudentRow } from "@/lib/data";
import { useSite } from "@/lib/site-text";
import { Ask } from "./Ask";
import { NamesField } from "./NewClass";

export function Students({ room, students }: { room: ClassRow; students: StudentRow[] }) {
  const t = useSite();
  const [adding, setAdding] = useState(students.length === 0);
  const [names, setNames] = useState("");
  const [editing, setEditing] = useState<StudentRow | null>(null);
  const [problem, setProblem] = useState<Problem>();
  const [busy, start] = useTransition();

  const run = (work: () => Promise<Result>, after: () => void) =>
    start(async () => {
      const r = await work().catch((): Result => ({ problem: "server" }));
      setProblem(r.problem);
      if (!r.problem) after();
    });

  return (
    <div className="rise">
      <div className="head">
        <div>
          <h1>{t("students.title", { name: room.name })}</h1>
          <p className="muted">{t("grade", { n: room.grade })}, {t("students.count", { n: students.length })}</p>
        </div>
        {!adding && <button type="button" className="btn" onClick={() => setAdding(true)}>+ {t("students.add")}</button>}
      </div>
      {problem && <p className="problem" role="alert">{t(`errors.${problem}`)}</p>}
      {adding && (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => addStudents(room.id, names), () => { setNames(""); setAdding(false); });
          }}
        >
          <NamesField value={names} onChange={setNames} existing={students.map((s) => s.name)} />
          <div className="row">
            <button className="btn" disabled={busy}>{busy ? t("saving") : t("students.addButton")}</button>
            <button type="button" className="btn light" onClick={() => { setAdding(false); setProblem(undefined); }}>{t("cancel")}</button>
          </div>
        </form>
      )}
      {students.length === 0 ? (
        !adding && <div className="empty"><h2>{t("students.empty")}</h2></div>
      ) : (
        <table>
          <thead><tr><th>{t("students.name")}</th><th /></tr></thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id}>
                {editing?.id === s.id ? (
                  <td colSpan={2}>
                    <form className="row" onSubmit={(e) => { e.preventDefault(); run(() => renameStudent(room.id, s.id, editing.name), () => setEditing(null)); }}>
                      <input className="inline-input" style={{ flex: "1 1 200px", width: "auto" }} aria-label={t("students.name")} autoFocus maxLength={60} value={editing.name} onChange={(e) => setEditing({ ...s, name: e.target.value })} />
                      <button className="btn" disabled={busy}>{t("students.save")}</button>
                      <button type="button" className="btn light" onClick={() => { setEditing(null); setProblem(undefined); }}>{t("cancel")}</button>
                    </form>
                  </td>
                ) : (
                  <>
                    <td>{s.name}</td>
                    <td>
                      <div className="row">
                        <button type="button" className="link" onClick={() => { setEditing(s); setProblem(undefined); }}>{t("students.rename")}</button>
                        <Ask label="students.remove" ask="students.removeAsk" yes="students.removeYes" vars={{ name: s.name }} run={() => removeStudent(room.id, s.id)} />
                      </div>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="section"><Ask label="class.delete" ask="class.deleteAsk" yes="class.deleteYes" run={() => deleteClass(room.id)} className="btn light" /></div>
    </div>
  );
}
