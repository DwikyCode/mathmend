"use client";

import { boxAt, LETTERS, marksAt, numberAt, SHEET, sheetHeight, UPRIGHT } from "@/lib/answer-sheet";
import { useSite } from "@/lib/site-text";

/** Kotak kecil sebagai contoh di petunjuk: `cross` disilang, `ring` silangnya dilingkari. */
function Sample({ x, y, ring }: { x: number; y: number; ring?: boolean }) {
  return (
    <g fill="none" stroke="#000" strokeWidth=".35">
      <rect x={x - 2} y={y - 2} width="4" height="4" />
      <path d={`M${x - 1.6} ${y - 1.6}l3.2 3.2m0-3.2l-3.2 3.2`} strokeWidth=".5" />
      {ring && <circle cx={x} cy={y} r="3.3" strokeWidth=".5" />}
    </g>
  );
}

const short = (text: string) => (text.length > 44 ? `${text.slice(0, 43).trimEnd()}…` : text);

/** Tabel jawaban untuk disilang. Digambar sebagai SVG supaya ukurannya tepat dan tanda hitamnya selalu ikut tercetak. */
export function AnswerTable({ title, code, questions }: { title: string; code: string; questions: number }) {
  const t = useSite();
  const height = sheetHeight(questions);
  const half = SHEET.box / 2;
  return (
    <svg className="answer-table" viewBox={`0 0 ${SHEET.width} ${height}`} style={{ width: `${SHEET.width}mm`, height: `${height}mm` }} role="img" aria-label={t("print.table")}>
      {marksAt(questions).map((m, i) => <rect key={i} x={m.x} y={m.y} width={SHEET.mark} height={SHEET.mark} />)}
      <rect x={UPRIGHT.x} y={UPRIGHT.y} width={UPRIGHT.size} height={UPRIGHT.size} />
      <text x="15" y="5" fontSize="4.6" fontWeight="700">{short(title)}</text>
      <text x="15" y="11.5" fontSize="4.2"><tspan fontWeight="700">{t("quiz.version", { v: "A" })}</tspan> · {t("print.code", { code })}</text>
      <text x="143" y="10" fontSize="4.2" textAnchor="end">{t("print.number")}</text>
      <path d="M146 3h10v11h-10zM156 3h10v11h-10z" fill="none" stroke="#000" strokeWidth=".35" />
      <Sample x={17} y={24} />
      <text x="23" y="25.4" fontSize="4">{t("print.rule1")}</text>
      <Sample x={17} y={33} ring />
      <text x="23" y="34.4" fontSize="4">{t("print.rule2")}</text>
      <path d="M12 41H168" stroke="#999" strokeWidth=".25" />
      {Array.from({ length: questions }, (_, n) => {
        const at = numberAt(n, questions);
        return (
          <g key={n}>
            <text x={at.x} y={at.y + 1.8} fontSize="5" fontWeight="700" textAnchor="middle">{n + 1}</text>
            {LETTERS.map((letter, l) => {
              const box = boxAt(n, l, questions);
              return (
                <g key={letter}>
                  <text x={box.x - half - 1.4} y={box.y + 1.5} fontSize="4.2" textAnchor="end">{letter.toUpperCase()}</text>
                  <rect x={box.x - half} y={box.y - half} width={SHEET.box} height={SHEET.box} fill="none" stroke="#000" strokeWidth=".35" />
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
