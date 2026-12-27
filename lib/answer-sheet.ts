// Ukuran tabel jawaban di lembar cetak, dalam milimeter dari sudut kiri atas tabel.
// Dipakai untuk mencetak dan nanti untuk membaca fotonya, jadi jangan diubah setelah lembarnya dibagikan.

export const LETTERS = ["a", "b", "c", "d"] as const;
export const SHEET = { width: 180, /** Sisi tanda hitam di setiap sudut. */ mark: 7, /** Tinggi kepala tabel. */ top: 46, row: 13, box: 8, foot: 10 } as const;

const rowsFor = (questions: number) => Math.ceil(questions / 2);
export const sheetHeight = (questions: number) => SHEET.top + rowsFor(questions) * SHEET.row + SHEET.foot;

/** Letak tulisan nomor soal: separuh pertama di kiri, sisanya di kanan. `n` mulai dari 0. */
export function numberAt(n: number, questions: number): { x: number; y: number } {
  const rows = rowsFor(questions);
  return { x: n < rows ? 14 : 100, y: SHEET.top + ((n % rows) + 0.5) * SHEET.row };
}

/** Titik tengah kotak satu pilihan. */
export function boxAt(n: number, letter: number, questions: number): { x: number; y: number } {
  const { x, y } = numberAt(n, questions);
  return { x: x + 16 + letter * 18, y };
}

/** Sudut kiri atas keempat tanda hitam: kiri atas, kanan atas, kanan bawah, kiri bawah. */
export function marksAt(questions: number): { x: number; y: number }[] {
  const [right, bottom] = [SHEET.width - SHEET.mark, sheetHeight(questions) - SHEET.mark];
  return [{ x: 0, y: 0 }, { x: right, y: 0 }, { x: right, y: bottom }, { x: 0, y: bottom }];
}
/** Kotak kecil di sebelah tanda kiri atas, supaya foto yang terbalik bisa dikenali. */
export const UPRIGHT = { x: 9, y: 0, size: 3 } as const;
