# PROGRESS MathMend

Diperbarui 24 Desember 2026, akhir Chat 1.

## Sudah selesai (semua belum diaudit pemilik proyek)

| Fitur | Isi | Status |
| --- | --- | --- |
| Persiapan | Next.js 16 + TypeScript, Supabase (4 tabel, RLS aktif), git lokal | Selesai, diuji Claude Code |
| W1 Kelas dan siswa | Buat kelas, tempel nama dari Excel, tambah, ganti nama, hapus siswa, hapus kelas beserta datanya | Menunggu audit |
| W2 Pilih bab | 6 bab kelas 7 dan "Bab lain" | Menunggu audit |
| W3 Peta dasar | 3-4 dasar per bab dengan sumbernya; guru bisa mengganti pilihan | Bab 1 sudah disetujui; Bab 2-6 masih draf |
| W4 Kuis | 9 soal, 3 per dasar, link siswa tanpa login, nilai per dasar tersimpan | Menunggu audit |
| W9 Halaman siswa | Tanpa huruf tambahan, sekitar 155 KB pada kunjungan pertama; jawaban disimpan di HP dan dikirim ulang saat koneksi kembali | Diuji dengan koneksi diputus lewat simulasi di browser, belum di HP sungguhan |
| W10 Dua bahasa | Inggris bawaan, tombol EN/ID di setiap halaman, diingat di perangkat | Menunggu audit |
| Isi Bab 1 | 9 soal kuis, 3 jembatan, 6 soal cek, dua bahasa (`content/grade-7/ch1-integers.json`) | 18 butir `auto_passed`, belum ada yang `human_reviewed` |

Jembatan dan soal cek Bab 1 sudah ditulis, tetapi belum tampil di website. Itu bagian Chat 2.

## Keputusan

- Teknologi: Next.js, Supabase, Vercel (disetujui pemilik proyek).
- Peta dasar Bab 1 disetujui pemilik proyek.
- Folder `design/` hanya untuk dilihat; tidak di-push dan gambarnya tidak dipakai.

Pilihan Claude Code yang boleh diubah pemilik proyek:

- Pita angka di halaman depan mengikuti `design/README.md` (9 soal, 3 tingkat bantuan, sekitar 15 menit), bukan angka uji data seperti di PRD.
- Tombol utama halaman depan sementara "Create a class". Di Chat 2 diganti "Try the demo" setelah demonya ada.
- Satu nama hanya bisa dikerjakan dari satu perangkat per kuis. Guru bisa menekan "Izinkan ulang" untuk menghapus jawaban siswa itu.
- Kuis boleh berisi 1-4 dasar (3 soal per dasar). Untuk jumlah soal selain 9, pakai aturan persentase di PRD.
- Satu kelas maksimal 60 siswa.
- Memuat ulang halaman tidak dihitung "keluar dari halaman".

## Cara kerja data (untuk chat berikutnya)

- Semua baca-tulis database lewat server dengan kunci secret (`lib/supabase.ts`). Browser tidak punya izin ke tabel.
- Sebelum ada akun guru, kepemilikan kelas memakai cookie `mm_teacher`; database hanya menyimpan hash-nya di `classes.device_key_hash`. Kolom `classes.owner_id` sudah siap untuk Chat 3, dan policy untuk akun guru sudah ada tetapi belum diberi `grant`.
- `quiz_attempts` menyimpan `correct_by_skill`, `total_correct`, `blank_count`, `left_page_count`, `started_at`, dan `submitted_at`. Kolom `source` sudah menerima `paper` untuk W5.
- Perintah: `npm test`, `npm run typecheck`, `npm run check:content` (tambahkan `-- --write` untuk menyimpan status), `npm run check:supabase`.

## Belum selesai

- Kelas hanya bisa dibuka dari browser yang membuatnya sampai akun guru jadi (Chat 3). Menghapus data situs berarti kehilangan akses.
- Bab 2-6 sudah tampil, tetapi soalnya belum ada.
- Halaman About dengan atribusi data Eedi dan buku Kemendikbudristek belum dibuat.
- Tanda "belum pasti" belum tampil di tabel guru; datanya sudah tersimpan (Chat 2).

## Langkah uji Chat 1

1. Jalankan `npm run dev` di folder ini, lalu buka http://localhost:3000. Klik ID: semua teks berganti ke bahasa Indonesia. Muat ulang: tetap bahasa Indonesia.
2. Klik "Buat kelas", isi nama kelas, tempel kolom nama dari Excel. Jumlah nama terbaca harus sesuai. Klik "Buat kelas".
3. Klik "Kuis baru", pilih Bab 1. Tiga dasar sudah tercentang dan tertulis "9 soal, sekitar 5 menit". Klik "Buat kuis".
4. Klik "Buka sebagai siswa", pilih satu nama, jawab beberapa soal. Matikan internet, jawab satu soal lagi: muncul "Tidak ada koneksi". Nyalakan lagi: kembali "Tersimpan".
5. Tekan "Selesai". Layar akhir tidak menampilkan nilai.
6. Kembali ke halaman guru, klik "Perbarui": siswa itu "Selesai" dengan jumlah benar dan kosong.
7. Audit isi: di halaman kuis, buka "Soal dan kunci jawaban". Jembatan dan soal cek dibaca di `content/grade-7/ch1-integers.json`.
8. Tab "Siswa", "Hapus kelas": kelas hilang beserta semua datanya.

## Tugas pertama Chat 2

Tanyakan hasil audit isi Bab 1 dan perbaiki yang salah. Lalu buat aturan tingkat bantuan beserta unit test-nya (nilai batas 4, 5, 7, 8, nilai seri, soal kosong) sebelum membuat tabel hasil (W6).
