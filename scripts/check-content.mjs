// Cek otomatis semua isi. Pakai --write untuk menyimpan statusnya ke file isi.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { checkBlueprint, checkMistakes, checkVersions } from "../lib/blueprint.ts";
import { checkChapter, checkItem, checkMap, UNCLEAR } from "../lib/content-check.ts";
import { flaggedByPerson, markItem, stillReviewed } from "../lib/review.ts";

const root = new URL("../content/", import.meta.url);
const write = process.argv.includes("--write");
const read = (url) => JSON.parse(readFileSync(url, "utf8"));
const references = read(new URL("references.json", root));
let failed = 0;

for (const dir of readdirSync(root).filter((d) => d.startsWith("grade-"))) {
  const base = new URL(`${dir}/`, root);
  const map = read(new URL("map.json", base));
  for (const p of checkMap(map)) {
    failed++;
    console.log(`GAGAL ${dir}/map.json: ${p}`);
  }
  const names = readdirSync(base).filter((f) => f.startsWith("ch") && f.endsWith(".json"));
  const items = names.flatMap((name) => read(new URL(name, base)).items);
  const { mistakes } = read(new URL("mistakes.json", base));
  const { numbers } = read(new URL("blueprint.json", base));
  for (const p of [...checkMistakes(mistakes, items, references), ...checkBlueprint(numbers, items, mistakes, references)]) {
    failed++;
    console.log(`GAGAL ${dir}: ${p}`);
  }
  const wrong = items.flatMap((i) => (i.options ?? []).filter((o) => o.id !== i.answer).map((o) => ({ ...o, item: i.id })));
  const unclear = wrong.filter((o) => o.mistake === UNCLEAR);
  console.log(`${dir}: ${mistakes.length} nama kesalahan, ${wrong.length - unclear.length} dari ${wrong.length} pilihan salah punya kesalahan yang dituju`);
  for (const o of unclear) console.log(`  belum jelas: ${o.item} pilihan ${o.id} (${o.text_id})`);
  for (const name of names) {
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
      const a = file.items.find((i) => `${i.id}b` === b.id);
      const problems = checkVersions(numbers.find((n) => n.id === a.id), a, b);
      if (!problems.length) equal++;
      for (const p of problems) {
        failed++;
        console.log(`GAGAL ${p}`);
      }
    }
    let passed = 0;
    for (const item of file.items) {
      const problems = checkItem(item, map, mistakes);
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
