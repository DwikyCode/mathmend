// Tes koneksi ke Supabase. Tidak pernah mencetak isi kunci.
import { readFileSync } from "node:fs";

const env = {};
for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}
const base = env.NEXT_PUBLIC_SUPABASE_URL;
const tables = ["classes", "students", "quizzes", "quiz_attempts", "bridge_edits", "bridge_attempts", "profiles", "auth_limits"];
// Kolom yang dibaca untuk tes; tabel lain memakai id.
const column = { profiles: "user_id", auth_limits: "key" };

async function get(path, key) {
  try {
    const res = await fetch(base + path, { headers: { apikey: key }, signal: AbortSignal.timeout(15000) });
    const body = await res.json().catch(() => ({}));
    return { status: res.status, code: body?.code ?? "", body };
  } catch (e) {
    return { status: 0, code: e?.cause?.code ?? e?.name ?? "error" };
  }
}

const [pub, sec, ...rows] = await Promise.all([
  get("/auth/v1/settings", env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  get("/rest/v1/", env.SUPABASE_SECRET_KEY),
  ...tables.flatMap((t) => [
    get(`/rest/v1/${t}?select=${column[t] ?? "id"}&limit=1`, env.SUPABASE_SECRET_KEY),
    get(`/rest/v1/${t}?select=${column[t] ?? "id"}&limit=1`, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  ]),
]);
const ok = (r) => r.status === 200;
console.log(`Kunci publishable: ${ok(pub) ? "BERHASIL" : "GAGAL"} (${pub.status} ${pub.code})`);
console.log(`Kunci secret:      ${ok(sec) ? "BERHASIL" : "GAGAL"} (${sec.status} ${sec.code})`);
console.log(`Jenis kunci secret: ${env.SUPABASE_SECRET_KEY?.startsWith("sb_secret_") ? "sb_secret (benar)" : "BUKAN sb_secret (alamat pengunjung tidak bisa diteruskan)"}`);
if (ok(pub)) console.log(`Pendaftaran langsung ke Supabase: ${pub.body.disable_signup ? "ditutup (benar)" : "MASIH TERBUKA"}`);
let ready = true;
tables.forEach((t, i) => {
  const server = rows[i * 2];
  const browser = rows[i * 2 + 1];
  const good = ok(server) && !ok(browser);
  ready &&= good;
  console.log(
    `Tabel ${t}: server ${ok(server) ? "bisa membaca" : `tidak bisa (${server.status} ${server.code})`}, ` +
      `browser ${ok(browser) ? "BISA MEMBACA (salah!)" : `ditolak (${browser.status} ${browser.code})`}`,
  );
});
console.log(ready ? "Semua tabel siap." : "Tabel belum siap atau aksesnya belum benar.");
process.exitCode = ok(pub) && ok(sec) ? 0 : 1;
