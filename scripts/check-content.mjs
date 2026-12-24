// Cek otomatis semua isi. Pakai --write untuk menyimpan statusnya ke file isi.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { checkChapter, checkItem, checkMap } from "../lib/content-check.ts";

const root = new URL("../content/", import.meta.url);
const write = process.argv.includes("--write");
const read = (url) => JSON.parse(readFileSync(url, "utf8"));
let failed = 0;

for (const dir of readdirSync(root).filter((d) => d.startsWith("grade-"))) {
  const base = new URL(`${dir}/`, root);
  const map = read(new URL("map.json", base));
  for (const p of checkMap(map)) {
    failed++;
    console.log(`GAGAL ${dir}/map.json: ${p}`);
  }
  for (const name of readdirSync(base).filter((f) => f.startsWith("ch") && f.endsWith(".json"))) {
    const url = new URL(name, base);
    let text = readFileSync(url, "utf8");
    const file = JSON.parse(text);
    for (const p of checkChapter(file, map)) {
      failed++;
      console.log(`GAGAL ${dir}/${name}: ${p}`);
    }
    let passed = 0;
    for (const item of file.items) {
      const problems = checkItem(item, map);
      const status = problems.length ? "needs_fix" : item.status === "human_reviewed" ? "human_reviewed" : "auto_passed";
      if (problems.length) {
        failed++;
        console.log(`GAGAL ${item.id}: ${problems.join("; ")}`);
      } else passed++;
      if (status !== item.status) {
        if (!write) {
          failed++;
          console.log(`STATUS ${item.id}: tertulis ${item.status}, seharusnya ${status} (jalankan dengan --write)`);
        }
        // Ganti hanya status butir ini agar susunan file tetap mudah dibaca.
        const at = text.indexOf(`"id": "${item.id}"`);
        text = text.slice(0, at) + text.slice(at).replace(/"status": "\w+"/, `"status": "${status}"`);
      }
    }
    if (write) writeFileSync(url, text);
    console.log(`${dir}/${name}: ${passed} dari ${file.items.length} butir lolos`);
  }
}
console.log(failed ? `${failed} masalah` : "Semua isi lolos cek otomatis");
process.exitCode = failed ? 1 : 0;
