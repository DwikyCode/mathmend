// Mencari jurnal di ERIC, daftar jurnal pendidikan milik pemerintah Amerika Serikat. Gratis dan tanpa kunci.
// Judul, tahun, dan tautannya selalu dari ERIC, tidak pernah dari AI.

export type Journal = { id: string; title: string; authors: string; year: number; abstract: string; url: string };

const plain = (s: string) =>
  s.replace(/<[^>]+>/g, " ").replace(/&(?:apos|#39|rsquo|lsquo);/g, "'").replace(/&(?:quot|ldquo|rdquo);/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
/** Kata kunci dari AI hanya boleh berisi huruf, angka, spasi, dan tanda hubung, supaya tidak mengubah pencariannya. */
const safe = (s: string) => s.toLowerCase().replace(/[^a-z0-9 -]/g, " ").replace(/\b(?:and|or|not|to)\b/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);

type Doc = { id?: string; title?: string; author?: string[]; description?: string; publicationdateyear?: number; educationlevel?: string[] };

/** Penelitian yang hanya tentang mahasiswa atau calon guru tidak dipakai. Kalau ERIC tidak mencatat jenjangnya, AI kedua yang menilai. */
const schoolAge = (levels: string[] = []) => !levels.length || levels.some((x) => /elementary|primary|intermediate|middle|junior high|grade [3-9]\b/i.test(x));

export function readJournals(docs: Doc[]): Journal[] {
  return docs.flatMap((d) => {
    if (!d.id || !/^E[JD]\d+$/.test(d.id) || !d.title || !d.description || !d.publicationdateyear || !schoolAge(d.educationlevel)) return [];
    const authors = d.author ?? [];
    return [{
      id: d.id, title: plain(d.title), year: d.publicationdateyear, abstract: plain(d.description).slice(0, 1100), url: `https://eric.ed.gov/?id=${d.id}`,
      authors: authors.length ? authors[0].split(",")[0] + (authors.length > 1 ? " et al." : "") : "",
    }];
  });
}

async function search(query: string, rows: number): Promise<Journal[]> {
  const params = new URLSearchParams({ search: query, format: "json", rows: String(rows), fields: "id,title,author,publicationdateyear,description,educationlevel" });
  const reply = await fetch(`https://api.ies.ed.gov/eric/?${params}`, { signal: AbortSignal.timeout(12_000) });
  if (!reply.ok) throw new Error(`ERIC ${reply.status}`);
  return readJournals(((await reply.json()) as { response?: { docs?: Doc[] } }).response?.docs ?? []);
}

/** Jurnal yang sudah ditelaah sejawat untuk satu materi: dulu yang membahas kesalahan siswa, lalu yang lebih umum. null kalau ERIC sedang tidak bisa dibuka. */
export async function findJournals(terms: string[], most: number): Promise<Journal[] | null> {
  const topics = terms.map(safe).filter(Boolean).slice(0, 3);
  if (!topics.length) return [];
  const about = topics.map((x) => `title:"${x}" OR description:"${x}"`).join(" OR ");
  const base = `(${about}) AND peerreviewed:T AND publicationdateyear:[2000 TO 2100] AND (description:mathematics OR description:math)`;
  try {
    const first = await search(`${base} AND (description:misconceptions OR description:errors OR description:difficulties)`, most);
    const more = first.length < most ? await search(base, most) : [];
    return [...new Map([...first, ...more].map((j) => [j.id, j])).values()].slice(0, most);
  } catch (e) {
    console.error(e);
    return null;
  }
}

const squeeze = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** Kutipan hanya sah kalau benar-benar ada di abstraknya. */
export const quoted = (journal: Journal, quote: string) => squeeze(quote).split(" ").length >= 5 && squeeze(journal.abstract).includes(squeeze(quote));
