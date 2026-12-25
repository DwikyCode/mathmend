import type { Block, StudentNote } from "./types.ts";

/**
 * Membagi lembar latihan menjadi layar di HP siswa. Penjelasan tampil bersama contoh yang mengikutinya;
 * setiap latihan dan bagian tentang bab baru mendapat layar sendiri.
 */
export function sheetScreens(blocks: Block[]): Block[][] {
  const screens: Block[][] = [];
  for (const b of blocks) {
    const now = screens.at(-1);
    if (b.kind === "example" && now && (now[0].kind === "explain" || now[0].kind === "example")) now.push(b);
    else screens.push([b]);
  }
  return screens;
}

/**
 * Tempat penjelasan dari jawaban siswa: tepat setelah contoh yang membahas langkahnya. Kalau yang membahas adalah
 * bagian penjelasan, contoh di layar itu tetap tampil lebih dulu. Kalau bagiannya tidak ada, misalnya karena guru
 * mengubah lembarnya, penjelasannya ada setelah contoh terakhir sebelum latihan. null kalau tidak ada contohnya.
 */
export function noteAfter(screens: Block[][], see: Pick<StudentNote, "see_en" | "see_id">): { screen: number; block: number } | null {
  const isSeen = (b: Block) => Boolean((see.see_en && b.heading_en === see.see_en) || (see.see_id && b.heading_id === see.see_id));
  const stop = screens.findIndex((s) => s[0].kind === "try");
  const before = stop < 0 ? screens : screens.slice(0, stop);
  const found = before.findIndex((s) => s.some(isSeen));
  const screen = found >= 0 ? found : before.findLastIndex((s) => s.some((b) => b.kind === "example"));
  if (screen < 0) return null;
  const seen = before[screen].findIndex(isSeen);
  return { screen, block: seen >= 0 && before[screen][seen].kind === "example" ? seen : before[screen].length - 1 };
}
