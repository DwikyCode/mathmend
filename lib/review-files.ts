// Membaca dan menulis file isi untuk halaman pengaudit. Hanya dimuat saat npm run dev.
import "server-only";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { ChapterFile, GradeMap } from "@/lib/types";

const FOLDER = join(process.cwd(), "content", "grade-7");

export const readText = (name: string) => readFile(join(FOLDER, name), "utf8");
export const writeText = (name: string, text: string) => writeFile(join(FOLDER, name), text);

export async function readContent(): Promise<{ map: GradeMap; files: { name: string; data: ChapterFile }[] }> {
  const names = (await readdir(FOLDER)).filter((n) => /^ch\d+-[a-z-]+\.json$/.test(n)).sort();
  const files = await Promise.all(names.map(async (name) => ({ name, data: JSON.parse(await readText(name)) as ChapterFile })));
  return { map: JSON.parse(await readText("map.json")) as GradeMap, files };
}
