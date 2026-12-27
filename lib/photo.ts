import { SHEET, sheetHeight } from "./answer-sheet.ts";
import { readSheet, type Place, type Reading } from "./read-sheet.ts";

/** Sisi terpanjang foto yang dibaca. Lebih besar tidak menambah ketelitian, hanya memperlambat HP. */
const LONG = 1600;
const VIEW = 1000;

/** Meluruskan tabelnya, supaya guru melihat baris yang sama dengan daftar di sebelahnya. */
function straighten(photo: ImageData, place: Place, questions: number): HTMLCanvasElement {
  const scale = VIEW / SHEET.width;
  const canvas = document.createElement("canvas");
  canvas.width = VIEW;
  canvas.height = Math.round(sheetHeight(questions) * scale);
  const pen = canvas.getContext("2d")!;
  const out = pen.createImageData(canvas.width, canvas.height);
  for (let y = 0, o = 0; y < canvas.height; y++) for (let x = 0; x < VIEW; x++, o += 4) {
    const p = place(x / scale, y / scale);
    const i = (Math.min(photo.height - 1, Math.max(0, Math.round(p.y))) * photo.width + Math.min(photo.width - 1, Math.max(0, Math.round(p.x)))) * 4;
    out.data[o] = photo.data[i];
    out.data[o + 1] = photo.data[i + 1];
    out.data[o + 2] = photo.data[i + 2];
    out.data[o + 3] = 255;
  }
  pen.putImageData(out, 0, 0);
  return canvas;
}

const toUrl = (canvas: HTMLCanvasElement) =>
  new Promise<string>((done, fail) => canvas.toBlob((b) => (b ? done(URL.createObjectURL(b)) : fail(new Error("no image"))), "image/jpeg", 0.85));

/** Membuka dan membaca foto di browser ini saja. `url` hanya berlaku di tab ini. Melempar error kalau filenya bukan gambar. */
export async function openPhoto(file: File, questions: number): Promise<{ url: string; reading: Reading }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const shrink = Math.min(1, LONG / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * shrink);
  canvas.height = Math.round(bitmap.height * shrink);
  const pen = canvas.getContext("2d", { willReadFrequently: true })!;
  pen.imageSmoothingQuality = "high";
  pen.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const photo = pen.getImageData(0, 0, canvas.width, canvas.height);
  const grey = new Uint8ClampedArray(photo.width * photo.height);
  for (let i = 0; i < grey.length; i++) grey[i] = photo.data[i * 4] * 0.299 + photo.data[i * 4 + 1] * 0.587 + photo.data[i * 4 + 2] * 0.114;
  const reading = readSheet({ data: grey, width: photo.width, height: photo.height }, questions);
  return { url: await toUrl(reading.ok ? straighten(photo, reading.place, questions) : canvas), reading };
}
