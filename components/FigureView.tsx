import { pick, useLang } from "@/lib/i18n";
import type { AnglesFigure, BarsFigure, Figure, ProtractorFigure, TableFigure } from "@/lib/types";
import { NumberLine } from "./NumberLine";
import { useStudent } from "./SheetBody";

type Point = [number, number];
/** Dibulatkan supaya hasilnya sama persis di server dan di browser. */
const tidy = (n: number) => Math.round(n * 10) / 10;
const rad = (deg: number) => (deg * Math.PI) / 180;
/** Titik berjarak `r` dari pusat, `deg` derajat dari arah kanan, berlawanan arah jarum jam. */
const at = ([x, y]: Point, r: number, deg: number): Point => [tidy(x + r * Math.cos(rad(deg))), tidy(y - r * Math.sin(rad(deg)))];
const xy = (p: Point) => p.map((n) => n.toFixed(1)).join(" ");
const wedge = (c: Point, r: number, from: number, to: number) => `M${xy(c)}L${xy(at(c, r, from))}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 0 ${xy(at(c, r, to))}Z`;

function Protractor({ figure: { from, to }, label }: { figure: ProtractorFigure; label: string }) {
  const c: Point = [160, 152];
  return (
    <svg className="numberline" viewBox="0 0 320 172" role="img" aria-label={label}>
      <path d={wedge(c, 46, from, to)} className="fig-fill" />
      <path d={`M${xy(at(c, 118, 0))}A118 118 0 0 0 ${xy(at(c, 118, 180))}Z`} className="nl-axis" />
      {Array.from({ length: 19 }, (_, i) => i * 10).map((d) => {
        const [x, y] = at(c, 134, d);
        return (
          <g key={d}>
            <path d={`M${xy(at(c, 118, d))}L${xy(at(c, 108, d))}`} className="nl-axis" />
            <text x={x} y={y + 4} className="nl-text fig-small">{d}</text>
          </g>
        );
      })}
      {[from, to].map((d) => <path key={d} d={`M${xy(c)}L${xy(at(c, 118, d))}`} className="fig-side" />)}
      <circle cx={c[0]} cy={c[1]} r="4" className="nl-point" />
    </svg>
  );
}

const show = (n: number | null) => (n === null ? "?" : `${n}°`);
const FULL = { line: 180, triangle: 180, turn: 360, fan: 0 };
const known = (parts: (number | null)[]) => parts.reduce<number>((sum, n) => sum + (n ?? 0), 0);

/** Sudut-sudut yang bertemu di satu titik. */
function Around({ figure: { shape, parts, names }, label }: { figure: AnglesFigure; label: string }) {
  const sizes = parts.map((n) => n ?? FULL[shape] - known(parts));
  const turn = shape === "turn";
  const c: Point = turn ? [160, 100] : [160, 128];
  const starts = sizes.map((_, i) => sizes.slice(0, i).reduce((a, b) => a + b, 0));
  const ends = [...starts, ...(turn ? [] : [starts.at(-1)! + sizes.at(-1)!])];
  const r = turn ? 92 : 112;
  return (
    <svg className="numberline" viewBox={turn ? "0 0 320 200" : "0 0 320 156"} role="img" aria-label={label}>
      {parts.map((n, i) => <path key={i} d={wedge(c, r * 0.42, starts[i], starts[i] + sizes[i])} className={n === null ? "fig-fill" : "fig-soft"} />)}
      {ends.map((d) => <path key={d} d={`M${xy(c)}L${xy(at(c, r, d))}`} className="nl-axis" />)}
      <circle cx={c[0]} cy={c[1]} r="4" className="nl-point" />
      {parts.map((n, i) => {
        const [x, y] = at(c, r * (sizes[i] < 35 ? 0.78 : 0.62), starts[i] + sizes[i] / 2);
        return <text key={i} x={x} y={y + 5} className="nl-text">{show(n)}</text>;
      })}
      {names?.map((name, i) => {
        const [x, y] = i === 1 ? [c[0], c[1] + 22] : at(c, r + 13, ends[i === 0 ? 0 : i - 1]);
        return <text key={name} x={x} y={i === 1 ? y : y + 5} className="nl-text">{name}</text>;
      })}
    </svg>
  );
}

function Triangle({ figure: { parts }, label }: { figure: AnglesFigure; label: string }) {
  const [p, q, r] = parts.map((n) => n ?? 180 - known(parts));
  // Alas sepanjang 1; puncaknya dihitung dengan aturan sinus, lalu diperbesar sampai pas di gambar.
  const left = Math.sin(rad(q)) / Math.sin(rad(r));
  const top: Point = [left * Math.cos(rad(p)), left * Math.sin(rad(p))];
  const [low, high] = [Math.min(0, top[0]), Math.max(1, top[0])];
  const size = Math.min(280 / (high - low), 160 / top[1]);
  const base = 172;
  const x0 = 160 - ((low + high) / 2) * size;
  const corners: Point[] = [[x0, base], [x0 + size, base], [x0 + top[0] * size, base - top[1] * size]];
  const facing = [p / 2, 180 - q / 2, 180 + p + r / 2];
  return (
    <svg className="numberline" viewBox="0 0 320 190" role="img" aria-label={label}>
      <path d={`M${corners.map(xy).join("L")}Z`} className="fig-shape" />
      {[p, q, r].map((n, i) => {
        if (parts[i] === 90) {
          const turn = facing[i];
          return <path key={i} d={`M${xy(at(corners[i], 16, turn - 45))}L${xy(at(corners[i], 16 * Math.SQRT2, turn))}L${xy(at(corners[i], 16, turn + 45))}`} className="nl-axis" />;
        }
        const [x, y] = at(corners[i], Math.min(62, Math.max(26, 15 / Math.sin(rad(n / 2)))), facing[i]);
        return <text key={i} x={x} y={y + 5} className="nl-text">{show(parts[i])}</text>;
      })}
    </svg>
  );
}

function Bars({ figure: { max, step, rows }, label, names }: { figure: BarsFigure; label: string; names: string[] }) {
  const y = (n: number) => 170 - (150 / max) * n;
  const wide = 280 / rows.length;
  return (
    <svg className="numberline" viewBox="0 0 320 196" role="img" aria-label={label}>
      {Array.from({ length: max / step + 1 }, (_, i) => i * step).map((n) => (
        <g key={n}>
          <path d={`M34 ${y(n)}H316`} className={n ? "fig-grid" : "nl-axis"} />
          <text x="28" y={y(n) + 4} className="nl-text fig-small fig-end">{n}</text>
        </g>
      ))}
      {rows.map((r, i) => (
        <g key={i}>
          <rect x={36 + wide * i + wide * 0.22} y={y(r.count)} width={wide * 0.56} height={y(0) - y(r.count)} className="fig-bar" />
          <text x={36 + wide * (i + 0.5)} y="189" className="nl-text fig-small">{names[i]}</text>
        </g>
      ))}
    </svg>
  );
}

function Table({ figure, names }: { figure: TableFigure; names: string[] }) {
  const { lang } = useLang();
  const head = lang === "en" ? figure.head_en : figure.head_id;
  return (
    <table className="fig-table">
      <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{figure.rows.map((r, i) => <tr key={i}><th scope="row">{names[i]}</th><td>{r.count}</td></tr>)}</tbody>
    </table>
  );
}

const ANGLES = { fan: "figFan", line: "figLine", triangle: "figTriangle", turn: "figTurn" } as const;

/** Gambar di soal atau latihan, beserta penjelasannya untuk pembaca layar. */
export function FigureView({ figure: f }: { figure: Figure }) {
  const t = useStudent();
  const { lang } = useLang();
  if (f.type === "number_line")
    return <NumberLine figure={f} label={t("figure", f) + (f.from === undefined ? "" : ` ${t("figureMove", { start: f.min + ((f.max - f.min) / f.parts) * f.from, label: f.label })}`)} />;
  if (f.type === "protractor") return <Protractor figure={f} label={t("figProtractor", f)} />;
  if (f.type === "angles") {
    const label = t(ANGLES[f.shape], { list: f.parts.map(show).join(", ") });
    return f.shape === "triangle" ? <Triangle figure={f} label={label} /> : <Around figure={f} label={label} />;
  }
  const names = f.rows.map((r) => pick(r, "name", lang));
  return f.type === "bars" ? <Bars figure={f} names={names} label={t("figBars", { list: f.rows.map((r, i) => `${names[i]} ${r.count}`).join(", ") })} /> : <Table figure={f} names={names} />;
}
