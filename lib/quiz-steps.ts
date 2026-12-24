/** Tujuan tombol di bawah soal: nomor soal lain, layar periksa, atau langsung selesai. */
export type Next = number | "review" | "finish";

/**
 * `answered` menandai soal yang sudah terisi, sesuai urutan di kuis.
 * Layar periksa hanya muncul kalau ada soal kosong. `checking` berarti siswa datang dari layar itu,
 * jadi tombolnya melompat ke soal kosong berikutnya, bukan mengulang semua soal.
 */
export function nextStop(answered: boolean[], index: number, checking: boolean): Next {
  const full = answered.every(Boolean);
  if (checking) {
    if (full) return "finish";
    const blank = answered.findIndex((done, n) => n > index && !done);
    return blank < 0 ? "review" : blank;
  }
  if (index < answered.length - 1) return index + 1;
  return full ? "finish" : "review";
}
