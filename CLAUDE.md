# CLAUDE.md — MathMend

Instruksi untuk Claude Code yang membangun website MathMend.
Sumber kebenaran fitur dan aturan adalah **PRD.md** di folder ini (ekspor dari dokumen "PRD MathMend"). Kalau file ini dan PRD.md berbeda, ikuti PRD.md dan tanyakan ke pemilik proyek.

**Tugas proyek ini adalah membangun website, bukan mengolah dataset atau membuat model prediksi.** Jangan membuka folder di luar folder proyek ini; folder `data` di sebelahnya berisi data Eedi yang tidak boleh dipakai di sini.

## Ringkasan proyek

MathMend ("math" + "mend", memperbaiki matematika) adalah website untuk guru matematika SMP di Indonesia.
Sebelum bab baru, guru memberi kuis cek dasar sekitar 5 menit. Nilai total menentukan **siapa yang perlu dibantu**, nilai per dasar menentukan **materi mana yang dicoba dulu** ("mulai dari sini"), lalu website menyediakan lembar jembatan sekitar 10 menit yang dua soal terakhirnya mengecek ulang dugaan itu.

- Lomba: ConstructEd 2026 (Devpost). Target kirim 28 Desember 2026; batas 29 Desember 2026 pukul 12.45 WIB.
- Judul Devpost: "MathMend: Check the foundations before the next chapter".

## Cara bekerja dengan pemilik proyek

- Pemilik proyek adalah **perancang dan pengaudit**, bukan programmer. Berkomunikasilah dalam **bahasa Indonesia yang sederhana**, tanpa istilah teknis yang tidak perlu.
- **Tanya dulu sebelum:** memilih layanan hosting atau database, membuat akun atau kunci apa pun, melakukan sesuatu yang bisa menimbulkan biaya, dan men-deploy ke publik.
- Setelah setiap fitur selesai, beri **langkah uji singkat** yang bisa dicoba pemilik proyek (misalnya "buka halaman X, klik Y, harus muncul Z").
- Jangan pernah meminta pemilik proyek menempelkan kunci API atau kata sandi di chat. Jelaskan tempat memasukkannya sebagai pengaturan rahasia di hosting atau di file `.env.local` yang tidak di-commit.

## Keputusan yang sudah tetap

| Hal | Keputusan |
| --- | --- |
| Cakupan | SMP kelas 7 dulu (buku Kemendikbudristek edisi 2022, Kurikulum Merdeka). Untuk lomba, Bab 1 dan Bab 4 selesai dulu. Struktur data harus siap untuk kelas 8 dan 9 |
| Bahasa | Bahasa Inggris bawaan, tombol ganti ke bahasa Indonesia, pilihan diingat di perangkat |
| Isi utama | Soal kuis dan lembar jembatan ditulis Claude Code saat membangun, disimpan sebagai file data, diaudit pemilik proyek |
| AI langsung | Hanya untuk fitur tambahan. Gemini API versi gratis (model keluarga Flash) sebagai utama, Groq versi gratis sebagai cadangan. Kalau keduanya penuh, tampilkan pesan dan pakai isi tersimpan |
| Hosting | Vercel dan Supabase paket gratis. Akun keduanya dibuat dan dimasuki sendiri oleh pemilik proyek; kunci diisi sendiri di .env.local dan pengaturan Vercel. Jangan membuat akun atau login atas nama pemilik proyek |
| Penyimpanan kode | Proyek dibuat **lokal** dengan git, lalu dihubungkan ke https://github.com/DwikyCode/mathmend.git sebagai origin, branch main. Repo sudah dibuat pemilik proyek, jangan membuat repo baru. Sebelum push pertama, tunjukkan daftar file yang akan di-push dan tunggu persetujuan. Push ke GitHub dilakukan di akhir setiap chat (lihat bagian Pergantian chat) |

## Arah desain

Referensi desain ada di folder `design/`. Ikuti bagian "Arah desain" di PRD.md:

- **Wajib diikuti dari referensi:** tata letak, transisi, dan efek.
- **Bebas disesuaikan:** warna, huruf, ikon, gambar, dan detail visual lain. Jangan meniru desain atau merek orang lain persis.
- **Alur MathMend tetap nomor satu:** kalau tata letak referensi tidak cocok dengan alur guru atau siswa, utamakan alur MathMend.
- Transisi dan efek harus ringan (lancar di HP murah dan internet lambat) dan menghormati pengaturan reduced motion.

## Urutan pembangunan

Pembangunan dibagi ke beberapa chat terpisah. **Kerjakan hanya bagian chat yang disebut pemilik proyek, lalu berhenti.** Jangan melanjutkan ke chat berikutnya dalam sesi yang sama.

| Chat | Isi |
| --- | --- |
| 1 | Persiapan proyek, usulan hosting dan database, dua bahasa (W10), W1-W4, W9, isi Bab 1 |
| 2 | W6-W8, unit test aturan tingkat bantuan, isi Bab 4, Try the demo (W12), halaman pengaudit |
| 3 | Deploy setelah disetujui, input kertas (W5), akun guru (W11), status langsung (W13), perbaikan hasil audit |
| 4 | Hanya jika chat 1-3 lolos audit: Bab 2, 3, 5, 6; fitur AI langsung dan uji performanya; fitur tambahan |

Demo yang utuh untuk Bab 1 dan Bab 4 lebih penting daripada 6 bab yang setengah jadi. Karena akun guru baru dibuat di chat 3, rancang data kelas sejak chat 1 agar mudah dihubungkan ke akun nanti.

Kriteria selesai setiap fitur ada di tabel fitur wajib dan fitur tambahan di PRD.md.

## Format isi (file data)

Simpan isi sebagai file JSON di dalam repositori, satu file per bab per kelas, misalnya `content/grade-7/ch1-integers.json`. Setiap butir isi minimal punya:

- `id` yang stabil dan unik
- `grade`, `chapter`, `skill` (dasar yang diuji)
- `type`: `quiz`, `bridge`, atau `check`
- `text_en` dan `text_id`: teks dalam bahasa Inggris dan Indonesia
- untuk soal: pilihan jawaban, `answer`, dan `solution_steps`
- `status`: `unchecked`, `auto_passed`, `human_reviewed`, atau `needs_fix`
- `source`: misalnya `claude_code_draft`, `curriculum`, `eedi_supported`

**Cek otomatis wajib** untuk semua soal: hitung ulang kunci jawaban dari `solution_steps` dengan kode, pastikan setiap soal punya satu dasar, dan pastikan kedua bahasa lengkap. Soal yang gagal diberi status `needs_fix`.

## Aturan penilaian

Ikuti bagian "Aturan tingkat bantuan dan peta dasar" di PRD.md. Ringkasnya, untuk kuis 9 soal (3 dasar, masing-masing 3 soal):

- **Tingkat bantuan** dari nilai total: 0-4 = bantu dulu, 5-7 = pantau, 8-9 = siap lanjut.
- **Titik mulai kelas:** dasar dengan persentase benar terendah. Kalau selisihnya dengan dasar berikutnya kurang dari 10 poin, tampilkan keduanya.
- **Titik mulai siswa:** dasar dengan nilai terendah; kalau seri, ikuti titik mulai kelas.
- **Cek setelah jembatan:** 2 benar = siap lanjut, 1 benar = coba dasar lain, 0 benar = perlu guru.

**Jangan** memakai label lama "celah tersembunyi", "lemah umum", "perlu dicek", atau "aman". Label itu diuji pada 24 Desember dan tidak terbukti. Kalau sudah terlanjur dibuat, ganti.

Tulis **unit test** untuk aturan ini, termasuk nilai batas 4, 5, 7, dan 8, nilai seri, dan soal kosong.

## Aturan keamanan dan privasi (wajib)

- `.env.local` dan `.gitignore` sudah dibuat pemilik proyek. Nama variabel Supabase: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, dan `SUPABASE_SECRET_KEY` (hanya di server). Pakai kunci publishable/secret, bukan anon/service_role lama. Jangan mencetak isi kunci di terminal, log, atau chat.
- Tabel baru di Supabase tidak otomatis terbuka ke Data API. Tulis SQL dalam file migrasi yang memuat pembuatan tabel, Row Level Security, policy, dan `grant` seperlunya. Beri pemilik proyek SQL itu untuk dijalankan di SQL Editor.
- Kunci API hanya dipakai di server, disimpan sebagai pengaturan rahasia. Jangan pernah ditulis di kode, di-commit, atau dikirim ke browser.
- **Jangan kirim nama atau nilai siswa ke AI.** AI hanya menerima nama dasar, nama bab, dan isi soal.
- Siswa tidak membuat akun. Nama siswa boleh berupa nama panggilan atau inisial.
- Guru bisa menghapus kelas beserta semua datanya.
- Data demo harus dikarang dan diberi label "sample / contoh".
- **Data Eedi tidak boleh masuk repositori atau website.** Tambahkan folder data lokal ke `.gitignore`. Hanya angka ringkasan uji yang boleh ditulis.

## Kejujuran klaim

- Website dan tulisan lomba tidak boleh mengklaim bahwa jembatan **menutup** celah. Yang terbukti dari data Eedi hanya bahwa nilai total **memprediksi** kesulitan di topik baru.
- Jangan menulis "3 dari 10 siswa punya celah tersembunyi" atau angka 29%, 43%, dan 24% dari versi lama. Angka itu tidak lolos uji ulang.
- Nilai per dasar ditulis "mulai dari sini", bukan diagnosis atau vonis.
- Isi yang belum diaudit manusia tidak boleh disebut sudah diperiksa.

## Pergantian chat (PROGRESS.md)

Pembangunan dibagi ke beberapa chat. Agar chat berikutnya bisa melanjutkan tanpa mengulang:

- **Di awal setiap chat:** baca CLAUDE.md, PRD.md, dan PROGRESS.md (jika ada) sebelum mengubah apa pun. Ringkas ke pemilik proyek apa yang sudah selesai dan apa tugas chat ini.
- **Di akhir setiap chat**, atau saat tahapnya selesai, perbarui PROGRESS.md dengan:
  - tahap dan fitur yang sudah selesai, beserta statusnya (lolos audit atau belum)
  - keputusan baru yang diambil pemilik proyek
  - masalah yang belum selesai
  - langkah uji untuk fitur yang baru dibuat
  - tugas pertama untuk chat berikutnya
- Commit semua perubahan, lalu **push ke GitHub** sebelum chat ditutup.
- Sebelum push, pastikan file rahasia (`.env`, `.env.local`, kunci API) dan data Eedi tidak ikut: semuanya harus tercantum di `.gitignore`. Kalau ragu, tanyakan ke pemilik proyek dulu.

## Aturan git (wajib)

- **Selalu pakai skill `/git-tanpa-atribusi`** sebelum commit, push, membuat branch, tag, merge, atau pull request.
- Kalau skill itu tidak tersedia, tetap ikuti aturannya: penulis dan committer hanya identitas git pemilik proyek; jangan menambahkan `Co-Authored-By`, "Generated with Claude Code", atau penyebutan Claude di pesan commit, branch, tag, dan pull request.
- Jangan mengubah `git config` nama atau email. Kalau belum diatur, tanyakan ke pemilik proyek.
- Aturan ini hanya untuk riwayat git. Pemakaian AI tetap dicatat jujur di `AI_USAGE.md` dan di tulisan Devpost.

## Catatan pemakaian AI

Simpan file `AI_USAGE.md` yang mencatat secara singkat apa saja yang dibangun atau ditulis Claude Code, dan apa yang diaudit atau diubah pemilik proyek. Catatan ini dipakai untuk bagian pengungkapan pemakaian AI di tulisan Devpost.
