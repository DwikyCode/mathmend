"use client";

import { holdMath, pick, useDict, useLang } from "@/lib/i18n";
import type { Block, Figure } from "@/lib/types";
import en from "@/messages/student.en.json";
import id from "@/messages/student.id.json";
import { NumberLine } from "./NumberLine";

export const studentDicts = { en, id };
export type StudentKey = keyof typeof en;
export const useStudent = () => useDict<StudentKey>(studentDicts);

/** Judul satu bagian lembar jembatan. Soal latihan memakai judul yang sama. */
export function useBlockTitle() {
  const t = useStudent();
  const { lang } = useLang();
  return (b: Block) => (b.kind === "try" ? t("try") : holdMath(pick(b, "heading", lang)));
}

/** Isi satu bagian. Dipakai di halaman siswa dan di halaman guru supaya tampilannya sama. */
export function SheetBody({ block, answer }: { block: Block; answer: boolean }) {
  const t = useStudent();
  const { lang } = useLang();
  const reply = pick(block, "answer", lang);
  const figureLabel = (f: Figure) =>
    t("figure", f) + (f.from === undefined ? "" : ` ${t("figureMove", { start: f.min + ((f.max - f.min) / f.parts) * f.from, label: f.label })}`);
  return (
    <div className={`sheet ${block.kind}`}>
      {block.figure && <NumberLine figure={block.figure} label={figureLabel(block.figure)} />}
      <p>{holdMath(pick(block, "text", lang))}</p>
      {answer && reply && <p className="sheet-answer"><b>{t("answer")}:</b> {holdMath(reply)}</p>}
    </div>
  );
}
