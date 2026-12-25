import { columnSum } from "@/lib/steps";
import type { ColumnFigure } from "@/lib/types";

/**
 * Susunan ke bawah: angka lurus per kolom, dengan simpanan atau hasil pinjaman kecil di atasnya.
 * Pembaca layar membaca `label`, karena angka per kolom tidak bermakna kalau dibaca satu-satu.
 */
export function ColumnSum({ figure, label }: { figure: ColumnFigure; label: string }) {
  const columns = columnSum(figure).reverse();
  return (
    <div className="colsum" role="img" aria-label={label} style={{ gridTemplateColumns: `1.2em repeat(${columns.length}, 1.4em)` }}>
      <span />
      {columns.map((c, i) => <span key={i} className="cs-small">{c.small}</span>)}
      <span />
      {columns.map((c, i) => <span key={i}>{figure.op === "-" && c.small !== null ? <s>{c.top}</s> : c.top}</span>)}
      <span>{figure.op.replace("-", "−")}</span>
      {columns.map((c, i) => <span key={i}>{c.bottom}</span>)}
      <i />
      <span />
      {columns.map((c, i) => <b key={i}>{c.result}</b>)}
    </div>
  );
}
