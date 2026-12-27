const path = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const box = { viewBox: "0 0 24 24", "aria-hidden": true } as const;

export const Sheet = () => <svg {...box}><path {...path} d="M6 3h9l4 4v14H6zM9 11h7M9 15h7" /></svg>;
export const Levels = () => <svg {...box}><path {...path} d="M5 20v-5M12 20V10M19 20V4" /></svg>;

/** Dua lembar bertumpuk, untuk "Salin". */
export const Copy = () => <svg {...box}><path {...path} d="M9 9h10v11H9zM15 9V4H5v11h4" /></svg>;

/** Garis yang makin pendek seperti anak tangga, untuk "Filter". */
export const Funnel = () => <svg {...box}><path {...path} d="M4 7h16M7.5 12h9M10.5 17h3" /></svg>;

/** Panah melingkar untuk "Refresh". */
export const Again = () => <svg {...box}><path {...path} d="M19 12a7 7 0 1 1-2-5M17.5 3v4.2h-4.2" /></svg>;

/** Panah kecil di ajakan demo yang membawa pengunjung ke bagian yang belum terlihat di layar HP. */
export const Jump = ({ to }: { to: "up" | "down" }) => <svg {...box}><path {...path} d={to === "down" ? "M7 10l5 5 5-5" : "M7 14l5-5 5 5"} /></svg>;

/** Tanda centang untuk langkah yang sudah selesai. */
export const Done = () => <svg {...box}><path {...path} strokeWidth={3} d="M6 12.5l4 4 8-9" /></svg>;

/** Logo: dua tepi disatukan tanda tambah. */
export const Mark = () => (
  <svg viewBox="0 0 28 28" aria-hidden="true">
    <rect width="28" height="28" rx="8" fill="#1d2b64" />
    <path d="M6 20V9l8 7 8-7v11" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14 3.5v5M11.5 6h5" stroke="#ffd34d" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);
