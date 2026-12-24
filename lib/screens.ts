import type { Block } from "./types.ts";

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
