// Cek otomatis semua isi. Pakai --write untuk menyimpan statusnya ke file isi.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { checkVersions } from "../lib/blueprint.ts";
import { checkChapter, checkItem, checkMap } from "../lib/content-check.ts";
import { flaggedByPerson, markItem, stillReviewed } from "../lib/review.ts";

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
    let equal = 0;
    const second = file.items.filter((i) => i.version === "B");
    for (const b of second) {
      const problems = checkVersions(file.items.find((a) => `${a.id}b` === b.id), b);
      if (!problems.length) equal++;
      for (const p of problems) {
        failed++;
        console.log(`GAGAL ${p}`);
      }
    }
    let passed = 0;
    for (const item of file.items) {
      const problems = checkItem(item, map);
      // Tanda manusia dipertahankan, kecuali isinya diubah setelah diperiksa.
      const status = problems.length || flaggedByPerson(item) ? "needs_fix" : stillReviewed(item) ? "human_reviewed" : "auto_passed";
      if (problems.length) {
        failed++;
        console.log(`GAGAL ${item.id}: ${problems.join("; ")}`);
      } else if (flaggedByPerson(item)) {
        failed++;
        console.log(`CATATAN PEMERIKSA ${item.id}: ${item.review_note}`);
      } else passed++;
      if (status !== item.status) {
        if (!write) {
          failed++;
          console.log(`STATUS ${item.id}: tertulis ${item.status}, seharusnya ${status} (jalankan dengan --write)`);
        }
        text = markItem(text, item.id, status, { note: item.review_note });
      }
    }
    if (write) writeFileSync(url, text);
    console.log(`${dir}/${name}: ${passed} dari ${file.items.length} butir lolos, versi A dan B setara di ${equal} dari ${second.length} nomor`);
  }
}
console.log(failed ? `${failed} masalah` : "Semua isi lolos cek otomatis");
process.exitCode = failed ? 1 : 0;
