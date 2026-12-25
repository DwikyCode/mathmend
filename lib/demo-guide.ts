// Panduan kelas demo di halaman hasil: satu ajakan dalam satu waktu, dan yang berikutnya muncul setelah yang ini selesai.
import { canOpenSheet, type ResultRow } from "./results.ts";

/** Yang sudah dilakukan pengunjung, diingat di browsernya. */
export type Kept = {
  /** Sudah menekan satu nama. */
  looked?: boolean;
  /** Sudah melihat hasil setelah latihannya dibagikan. */
  seen?: boolean;
};

export type Guide = { step: "look"; student: ResultRow } | { step: "share" } | { step: "try"; student: ResultRow } | { step: "end"; student: ResultRow };

/** `mine`: siswa yang latihannya dibuka pengunjung ini, dari yang paling awal. Siswa mana pun boleh, juga yang dipilih sendiri dari daftar nama. */
export function guideFor(rows: ResultRow[], shared: boolean, kept: Kept, mine: string[]): Guide | null {
  if (!shared && kept.looked) return { step: "share" };
  if (!shared) {
    // Siswa kedua, karena di laptop rincian siswa pertama sudah terbuka.
    const student = rows[1] ?? rows[0];
    return student ? { step: "look", student } : null;
  }
  const tried = mine.map((id) => rows.find((r) => r.id === id)).filter((r) => r !== undefined);
  const finished = tried.findLast((r) => r.sheets.every((s) => s.check));
  if (finished) return { step: "end", student: finished };
  // Contoh terbaik adalah siswa yang sudah punya hasil kuis tetapi belum pernah membuka latihannya.
  const free = rows.filter(canOpenSheet);
  const student = tried.at(-1) ?? free.find((r) => r.sheets.length === 0) ?? free[0];
  return student ? { step: "try", student } : null;
}
