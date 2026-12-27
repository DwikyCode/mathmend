"use client";

import { Fragment } from "react";
import { holdMath, pick, useDict, useLang } from "@/lib/i18n";
import { boxAnswer, columnSum, holdStep } from "@/lib/steps";
import type { Block, ColumnFigure } from "@/lib/types";
import en from "@/messages/student.en.json";
import id from "@/messages/student.id.json";
import { ColumnSum } from "./ColumnSum";
import { FigureView } from "./FigureView";
import { Fractions, Stacked } from "./Fractions";

export const studentDicts = { en, id };
export type StudentKey = keyof typeof en;
export const useStudent = () => useDict<StudentKey>(studentDicts);

/** Judul satu bagian lembar jembatan. Soal latihan memakai judul yang sama. */
export function useBlockTitle() {
  const t = useStudent();
  const { lang } = useLang();
  return (b: Block) => (b.kind === "try" ? t("try") : <Fractions text={holdMath(pick(b, "heading", lang))} />);
}

/** Teks dengan kotak □ yang jelas sebagai tempat mengisi. `fill` mengisi kotaknya dengan jawaban. */
export function Boxed({ text, fill }: { text: string; fill?: string }) {
  const t = useStudent();
  const box = fill ? <b className="box full"><Fractions text={fill} /></b> : <span className="box" role="img" aria-label={t("box")}>{"\u00a0\u00a0\u00a0"}</span>;
  // Kotak bisa menjadi angka atas atau angka bawah sebuah pecahan: □/20 atau 20/□.
  return <>{text.split(/((?:\d+\/)?□(?:\/\d+)?)/).map((part, i) => {
    if (i % 2 === 0) return <Fractions key={i} text={part} />;
    const [top, bottom] = part.split("/").map((x) => (x === "□" ? box : x));
    return <Fragment key={i}>{bottom === undefined ? top : <Stacked top={top} bottom={bottom} />}</Fragment>;
  })}</>;
}

/** Setiap baris teks menjadi satu blok berjarak, supaya batas antarlangkah tetap terlihat saat barisnya terlipat di HP. */
export const Lines = ({ text, fill }: { text: string; fill?: string }) => text.split("\n").map((line, i) => <span key={i} className="step-line"><Boxed text={holdStep(line)} fill={fill} /></span>);

/** Isi susunan ke bawah sebagai kalimat, untuk pembaca layar. */
function useColumnLabel() {
  const t = useStudent();
  const places = [t("place0"), t("place1"), t("place2"), t("place3")];
  return ({ a, op, b, type }: ColumnFigure) => {
    const [columns, sign] = [columnSum({ type, a, op, b }), op.replace("-", "−")];
    const borrowed = op === "-" && columns.some((c) => c.small !== null);
    return [
      t("columns", { a, op: sign, b }),
      ...(borrowed ? [t("columnsBorrow", { digits: columns.map((c, i) => `${c.terms[0]} ${places[i].toLowerCase()}`).reverse().join(", ") })] : []),
      ...columns.flatMap((c, i) => [
        t("columnsStep", { place: places[i], sum: c.terms.length > 1 ? `${c.terms.join(` ${sign} `)} = ${c.value}` : c.value }),
        ...(op === "+" && c.value > 9 && i < columns.length - 1 ? [t("columnsCarry", { write: c.value % 10, carry: Math.floor(c.value / 10) })] : []),
      ]),
      t("columnsResult", { result: op === "+" ? a + b : a - b }),
    ].join(" ");
  };
}

/** Isi satu bagian. Dipakai di halaman siswa dan di halaman guru supaya tampilannya sama. */
export function SheetBody({ block, answer }: { block: Block; answer: boolean }) {
  const t = useStudent();
  const { lang } = useLang();
  const reply = pick(block, "answer", lang);
  const columnLabel = useColumnLabel();
  return (
    <div className={`sheet ${block.kind}`}>
      {block.figure && (block.figure.type === "columns" ? <ColumnSum figure={block.figure} label={columnLabel(block.figure)} /> : <FigureView figure={block.figure} />)}
      <p><Lines text={pick(block, "text", lang)} fill={answer ? boxAnswer(reply) : undefined} /></p>
      {answer && reply && (
        <div className="sheet-answer">
          <b>{t("answer")}:</b> {block.answer_figure && <ColumnSum figure={block.answer_figure} label={columnLabel(block.answer_figure)} />}
          {reply.includes("\n") ? <Lines text={reply} /> : <Fractions text={holdStep(reply)} />}
        </div>
      )}
    </div>
  );
}
