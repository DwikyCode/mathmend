// Setiap nomor kuis punya beberapa versi soal. Versi seorang siswa dihitung dari kode kuis dan id siswanya,
// jadi acak antarsiswa tetapi selalu sama untuk siswa yang sama: saat halaman dimuat ulang, internet putus, atau HP-nya ganti.

/** Bilangan acak yang selalu sama untuk teks yang sama. */
function scramble(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Soal untuk satu siswa: satu versi dari setiap nomor, diacak sendiri-sendiri. */
export const versionsFor = <Q extends { id: string }>(code: string, studentId: string, numbers: Q[][]): Q[] =>
  numbers.map((versions) => versions[scramble(`${code}:${studentId}:${versions[0].id}`) % versions.length]);
