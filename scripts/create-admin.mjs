// Membuat akun admin, atau memperbaiki email dan kata sandinya. Jalankan: npm run create:admin
import { createClient } from "@supabase/supabase-js";
import { changeAdminEmail, changeAdminPassword, createAdmin, findAdmin, looksLikeEmail } from "./admin-account.mjs";
import { ask, Cancelled } from "./ask.mjs";

const MIN = 8;
const MAX = 72;

async function askEmail(question) {
  for (;;) {
    const email = (await ask(question)).trim().toLowerCase();
    if (!looksLikeEmail(email)) console.log("Tulis email lengkap, misalnya ani@gmail.com.");
    else if ((await ask("Ketik email itu sekali lagi: ")).trim().toLowerCase() !== email) console.log("Kedua email berbeda. Ulangi.");
    else return email;
  }
}

async function askPassword() {
  console.log(`Kata sandi minimal ${MIN} karakter. Yang Anda ketik tidak akan terlihat.`);
  for (;;) {
    const password = await ask("Kata sandi baru: ", { hidden: true });
    if ([...password].length < MIN) console.log(`Kata sandi minimal ${MIN} karakter.`);
    else if (Buffer.byteLength(password) > MAX) console.log("Kata sandinya terlalu panjang.");
    else if ((await ask("Ketik kata sandi itu sekali lagi: ", { hidden: true })) !== password) console.log("Kedua kata sandi berbeda. Ulangi.");
    else return password;
  }
}

async function main() {
  // Tanpa terminal sungguhan kata sandi bisa terlihat atau tersimpan di file.
  if (!process.stdin.isTTY || !process.stdout.isTTY) throw new Error("Jalankan perintah ini langsung di terminal.");
  if (process.argv.length > 2) throw new Error("Jangan menulis email atau kata sandi di belakang perintah. Perintah ini akan menanyakannya.");
  const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env;
  if (!url || !key) throw new Error("Pengaturan Supabase di .env.local belum lengkap.");
  const connect = () => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const db = connect();
  const admin = await findAdmin(db);

  if (!admin) {
    console.log("Belum ada akun admin. Mari kita buat.");
    const email = await askEmail("Email admin: ");
    const password = await askPassword();
    await createAdmin(db, { name: "Admin", email, password });
    console.log(`Akun admin sudah dibuat untuk ${email}. Masuk lewat halaman Masuk di website.`);
    return;
  }

  console.log(`Akun admin sudah ada: ${admin.email}. Akun kedua tidak akan dibuat.`);
  const choice = (await ask("Ketik 1 untuk ganti email, 2 untuk ganti kata sandi, atau Enter untuk selesai: ")).trim();
  if (choice === "1") {
    const email = await askEmail("Email baru: ");
    await changeAdminEmail(db, admin, email);
    console.log(`Email admin sekarang ${email}. Kata sandinya tetap.`);
  } else if (choice === "2") {
    await changeAdminPassword(db, admin, await askPassword(), connect);
    console.log("Kata sandi admin sudah diganti. Semua perangkat sudah keluar.");
  } else console.log("Tidak ada yang diubah.");
}

main().catch((e) => {
  console.error(e instanceof Cancelled ? "Dibatalkan. Tidak ada yang diubah." : e.message);
  process.exitCode = 1;
});
