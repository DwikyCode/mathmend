import type { SiteKey } from "@/lib/site-text";
import type { StepNo } from "@/lib/next-action";

/** Nama ketiga langkah. Halaman depan dan dashboard memakai nama, warna, dan gambar yang sama. */
export const STEPS = [[1, "home.step1"], [2, "home.step2"], [3, "home.step3"]] as const satisfies readonly (readonly [StepNo, SiteKey])[];

/** Gambar kecil sebuah langkah: jawaban kuis, daftar hasil, atau latihan. */
export function StepArt({ step }: { step: StepNo }) {
  return (
    <svg viewBox="0 0 240 130" aria-hidden="true">
      {step === 1 && [0, 1, 2].map((r) => [0, 1, 2].map((c) => (
        <g key={`${r}${c}`} transform={`translate(${30 + c * 66} ${4 + r * 42})`}>
          <rect width="48" height="34" rx="9" fill="#fff" />
          {(r + c) % 3 !== 1 && <path d="M16 18l6 6 11-13" fill="none" stroke="#1d2b64" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />}
        </g>
      )))}
      {step === 2 && ["#ee8762", "#ffd34d", "#3f9a75"].map((color, r) => (
        <g key={color} transform={`translate(20 ${4 + r * 42})`}>
          <rect width="200" height="34" rx="9" fill="#fff" />
          <path d="M18 17h64" stroke="#1d2b64" strokeWidth="5" strokeLinecap="round" />
          <rect x="126" y="9" width="58" height="16" rx="8" fill={color} />
        </g>
      ))}
      {step === 3 && (
        <>
          <rect x="58" y="2" width="124" height="126" rx="10" fill="#fff" opacity=".14" />
          <path d="M78 24h84M78 40h58" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".55" />
          {[68, 100].map((y) => (
            <g key={y}>
              <circle cx="87" cy={y} r="9" fill="#ffd34d" />
              <path d={`M108 ${y}h54`} stroke="#fff" strokeWidth="5" strokeLinecap="round" />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}
