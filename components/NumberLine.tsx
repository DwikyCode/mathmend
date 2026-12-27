import type { LineFigure } from "@/lib/types";

/** Garis bilangan. Hanya kedua ujung yang diberi angka agar tidak membocorkan jawaban. */
export function NumberLine({ figure, label }: { figure: LineFigure; label: string }) {
  const show = (n: number) => String(n).replace("-", "−");
  const x = (tick: number) => 24 + (272 / figure.parts) * tick;
  const { from, tick } = figure;
  // Panah gerakan dari titik awal ke titik akhir, melengkung di atas nama titiknya.
  const back = from !== undefined && from > tick ? 1 : -1;
  return (
    <svg className="numberline" viewBox={from === undefined ? "0 0 320 84" : "0 -30 320 114"} role="img" aria-label={label}>
      <path d="M8 46H312M8 46l7-4M8 46l7 4M312 46l-7-4M312 46l-7 4" className="nl-axis" />
      {Array.from({ length: figure.parts + 1 }, (_, i) => (
        <path key={i} d={`M${x(i)} ${i === 0 || i === figure.parts ? 36 : 40}V${i === 0 || i === figure.parts ? 56 : 52}`} className="nl-axis" />
      ))}
      <text x={x(0)} y="76" className="nl-text">{show(figure.min)}</text>
      <text x={x(figure.parts)} y="76" className="nl-text">{show(figure.max)}</text>
      {from !== undefined && (
        <>
          <path d={`M${x(from)} 8Q${(x(from) + x(tick)) / 2} -40 ${x(tick)} 8m${back * 3} -10l${back * -3} 10l${back * 10} -4`} className="nl-move" />
          <circle cx={x(from)} cy="46" r="6" className="nl-start" />
          <text x={x(from)} y="26" className="nl-text">{show(figure.min + ((figure.max - figure.min) / figure.parts) * from)}</text>
        </>
      )}
      <circle cx={x(figure.tick)} cy="46" r="6" className="nl-point" />
      <text x={x(figure.tick)} y="26" className="nl-text nl-label">{figure.label}</text>
    </svg>
  );
}
