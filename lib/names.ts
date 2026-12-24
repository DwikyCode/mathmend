export const MAX_STUDENTS = 60;
const MAX_NAME = 60;
const HEADER = /^(no\.?|nomor|number|nama|name|names|nama (siswa|lengkap|murid|panggilan)|student( name)?s?|full name|siswa|murid)$/i;

/** Membaca daftar nama yang ditempel dari Excel, Sheets, atau diketik per baris. */
export function parseNames(raw: string, existing: string[] = []): string[] {
  let lines = raw.replace(/\u00a0/g, " ").split(/\r?\n/);
  const filled = lines.filter((l) => l.trim());
  // Satu baris dengan banyak koma: "Ani, Budi, Citra".
  if (filled.length === 1 && !filled[0].includes("\t") && filled[0].split(",").length > 2) lines = filled[0].split(",");

  const used = new Set(existing.map((n) => n.toLocaleLowerCase("id")));
  const out: string[] = [];
  for (const line of lines) {
    // Dari Excel, kolom dipisah tab. Ambil kolom pertama yang berisi huruf.
    const cell = line.split("\t").map((c) => c.trim()).find((c) => /\p{L}/u.test(c));
    if (!cell || HEADER.test(cell)) continue;
    const base = cell
      .replace(/^"(.*)"$/, "$1")
      .replace(/^\d+\s*[.)-]\s*/, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_NAME - 5)
      .trim();
    if (!base) continue;
    let name = base;
    for (let n = 2; used.has(name.toLocaleLowerCase("id")); n++) name = `${base} (${n})`;
    used.add(name.toLocaleLowerCase("id"));
    out.push(name);
  }
  return out;
}
