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

/** Satu langkah hitungan. "= 210", "20 − 8", dan "simpan 1" tidak terpotong di ujung baris. */
const holdStep = (line: string) => holdMath(line).replace(/ = /g, " =\u00a0").replace(/ ([−+]) (?=[\d(])/g, "\u00a0$1\u00a0").replace(/(simpan|carry) (?=\d)/g, "$1\u00a0");

/** Setiap baris teks menjadi satu blok berjarak, supaya batas antarlangkah tetap terlihat saat barisnya terlipat di HP. */
export const Lines = ({ text }: { text: string }) => text.split("\n").map((line, i) => <span key={i} className="step-line">{holdStep(line)}</span>);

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
      <p><Lines text={pick(block, "text", lang)} /></p>
      {answer && reply && <p className="sheet-answer"><b>{t("answer")}:</b> {reply.includes("\n") ? <Lines text={reply} /> : holdMath(reply)}</p>}
    </div>
  );
}
