const path = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const box = { viewBox: "0 0 24 24", "aria-hidden": true } as const;

export const Tick = () => <svg {...box}><path {...path} d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
export const Sheet = () => <svg {...box}><path {...path} d="M6 3h9l4 4v14H6zM9 11h7M9 15h7" /></svg>;
export const Levels = () => <svg {...box}><path {...path} d="M5 20v-5M12 20V10M19 20V4" /></svg>;
export const Clock = () => <svg {...box}><path {...path} d="M12 7v5l3 2M12 3a9 9 0 100 18 9 9 0 000-18z" /></svg>;

/** Logo: dua tepi disatukan tanda tambah. */
export const Mark = () => (
  <svg viewBox="0 0 28 28" aria-hidden="true">
    <rect width="28" height="28" rx="8" fill="#1d2b64" />
    <path d="M6 20V9l8 7 8-7v11" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14 3.5v5M11.5 6h5" stroke="#ffd34d" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);
