import "server-only";

/**
 * "Foto jawaban" disembunyikan sampai lolos uji dengan foto asli. Untuk menyalakan: isi PHOTO_ANSWERS=on
 * di pengaturan Vercel (atau .env.local), lalu deploy atau jalankan ulang. Halaman cetak dan nilai yang diketik tidak terpengaruh.
 */
export const photoAnswers = () => process.env.PHOTO_ANSWERS === "on";
