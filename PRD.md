# PRD MathMend

Dec 19, 2026 · @Dwiky Rahman Aji Putra

## Ringkasan produk

MathMend adalah website untuk guru matematika SMP yang **mengecek dasar sebelum bab baru**: siapa yang perlu dibantu, materi dasar mana yang dicoba dulu, dan apakah bantuannya sudah cukup. Dibangun dengan Claude Code; perancang dan pengaudit adalah pemilik proyek.

- **Masalah:** siswa membawa celah dari materi lama ke bab baru, tidak mengaku belum paham, dan guru tidak tahu harus mulai membantu dari mana.
- **Janji produk:** dalam sekitar 15 menit kelas (kuis 5 menit dan jembatan 10 menit), guru tahu siapa yang perlu dibantu, punya titik mulai, dan melihat hasil cek ulangnya.
- **Pembeda:** nilai total menentukan siapa, nilai per dasar hanya menentukan titik mulai, dan cek setelah jembatan mengoreksi dugaan awal. Aturan ini diuji pada data, bukan ditebak.
- **Konteks lomba:** ConstructEd 2026 (Devpost), batas kirim 29 Desember 2026 pukul 12.45 WIB; target kirim 28 Desember.

## Bukti dari data

Semua angka berasal dari uji kita sendiri pada data Eedi NeurIPS 2020 tugas 3-4 (4.918 siswa, 948 soal, 1.382.727 jawaban; siswa Inggris sekitar usia SMP). Hubungan, bukan sebab-akibat.

| Uji | Hasil | Arti untuk rancangan |
| --- | --- | --- |
| Satu soal penentu vs satu soal kemampuan umum | Skor 0,62 vs 0,63; menang di 15 dari 38 topik | Ide satu soal dibuang |
| Label “celah tersembunyi” (3 dasar, 3 soal per dasar) | Muncul pada 29% siswa, dan tetap 29% saat dasarnya dipilih acak | Label dibuang; angka 29% tidak boleh dipakai sebagai temuan |
| Nilai total sama (6 dari 9): bolong di satu dasar vs merata | Kesulitan 37% vs 36% | Nilai total sudah cukup untuk menentukan siapa yang dibantu |
| Dasar kunci vs dasar acak, pada siswa dengan nilai lama setara | Selisih kesulitan 7 vs 3 poin | Dasar tertentu berpengaruh, tetapi kecil |
| Siswa ditandai lemah dari 3 soal, lalu diberi 3 soal lain setopik | 37% ternyata tidak lemah | Hasil per dasar bukan vonis; wajib ada cek ulang |
| Nilai total 9 soal: 0-4, 5-7, 8-9 benar | Kesulitan di bab baru 61%, 36%, 15%; urutannya konsisten di 40 dari 41 topik | Dasar tiga tingkat bantuan |
| Menebak dasar terlemah dari 3 pilihan | Kelas 47%, siswa 41%, tebakan acak 33%; kelas 52% jika selisihnya minimal 10 poin | Titik mulai ditampilkan untuk kelas lebih dulu, dengan bahasa “mulai dari sini” |
| Topik dari bab induk yang sama vs pilihan data | 0,147 vs 0,136 (korelasi parsial) | Peta kurikulum cukup sebagai sumber peta dasar |
| Pilihan jawaban salah memprediksi kesulitan berikutnya | Efek sekitar 2 poin | Jawaban salah hanya untuk penjelasan, bukan prediksi |
| Claude membaca 40 gambar soal acak | Topik tepat 34/40, satu bab induk 37/40, jawaban benar 38/40; pada soal yang ditandai sulit topik tepat 3/6 | Status ragu dipakai untuk meminta guru mengecek |

## Pengguna dan asumsi tim

Pengguna utama: guru matematika di sekolah yang memakai Kurikulum Merdeka, kelas sekitar 30 siswa, bekerja dengan laptop. Pengguna kedua: siswa yang mengerjakan kuis dan jembatan lewat link. Asumsi di bawah berasal dari kuesioner yang diisi pemilik proyek sebagai pengganti guru, jadi belum mewakili guru sungguhan.

| Asumsi | Akibat untuk rancangan |
| --- | --- |
| Ulangan sekitar 2 kali per semester dan tidak per bab; nilai disimpan di kertas atau Excel | Nilai per materi hampir tidak ada, jadi kuis cek dasar menjadi sumber data utama |
| Nilai jenjang sebelumnya hanya ada di rapor | Rapor tidak dipakai untuk mencari celah |
| Memasukkan nilai manual diperkirakan lebih dari 1 jam | Siswa mengerjakan lewat link dan nilainya masuk otomatis |
| Siswa tidak mengaku belum paham; guru tidak tahu siapa yang bolong kecuali siswa bilang | Kuis menggantikan pertanyaan “siapa yang belum paham?” |
| Waktu untuk materi lama paling banyak 15-20 menit per bab | Kuis sekitar 5 menit, jembatan sekitar 10 menit |
| Internet sekolah kadang lambat | Halaman siswa ringan dan tahan koneksi putus |
| Kenyamanan Excel/Sheets sedang (3-4 dari 5) | Tampilan guru sesederhana mungkin, tanpa istilah statistik |
| Guru butuh alasan di balik saran | Setiap tanda siswa disertai alasan satu kalimat |
| Jembatan berupa penjelasan singkat, dan guru ingin memperbaikinya sendiri | Jembatan dari AI selalu bisa diedit guru |
| Paling berguna: memasukkan data mudah, materi dari AI, daftar celah tersembunyi, daftar lemah umum | Keempatnya masuk fitur wajib |
| Paling mungkin membuat berhenti: memilih bab lama, cek ulang merepotkan | Bab dipilih sekali klik; cek menyatu di akhir jembatan |
| Privasi nama dan nilai cukup dikhawatirkan | Data seminimal mungkin |

## Alur utama

Satu siklus per bab, total sekitar 15 menit waktu kelas.

1. **Guru memilih kelas dan bab berikutnya** dari daftar bab Kurikulum Merdeka (sekali klik), atau mengetik bab sendiri.
2. **Alat menampilkan 3-4 dasar penting** untuk bab itu dari peta yang sudah disiapkan. Tiga dasar teratas sudah tercentang; guru bisa menggantinya.
3. **Alat membuat kuis cek dasar** (3 dasar, masing-masing 3 soal, sekitar 5 menit). Guru membagikan link ke siswa, atau mencetaknya.
4. **Siswa mengerjakan lewat link**; nilai masuk otomatis. Untuk versi kertas, guru hanya mengetik jumlah benar per dasar.
5. **Alat menampilkan ringkasan kelas dan tabel siswa**: dasar yang sebaiknya dimulai dulu untuk kelas, lalu tingkat bantuan tiap siswa (bantu dulu, pantau, siap lanjut) dengan alasan satu kalimat.
6. **Alat membuat lembar jembatan** (penjelasan singkat sekitar 10 menit per dasar) yang bisa diedit guru. Dua soal terakhirnya sekaligus menjadi cek.
7. **Siswa mengerjakan jembatan lewat link**; alat menunjukkan siapa yang sudah aman dan siapa yang masih perlu bantuan guru.

## Fitur wajib versi pertama

Semua fitur di tabel ini harus lolos audit pemilik proyek sebelum dikirim.

| No | Fitur | Kriteria selesai |
| --- | --- | --- |
| W1 | Kelas dan daftar siswa | Guru membuat kelas dan menempel daftar nama (atau inisial) dari Excel dalam kurang dari 2 menit |
| W2 | Pilih bab | Daftar bab matematika Kurikulum Merdeka per kelas tampil dan bisa dipilih sekali klik; ada isian “bab lain” |
| W3 | Peta dasar | Setiap bab di daftar punya 3-4 dasar dengan sumbernya (kurikulum atau usulan AI yang sudah diaudit); guru bisa mengubahnya |
| W4 | Kuis cek dasar | Kuis 9 soal (3 dasar, masing-masing 3 soal) terbuat, setiap soal berlabel dasarnya, dan bisa dikerjakan siswa lewat link tanpa login |
| W5 | Input versi kertas | Guru bisa mengetik jumlah benar per dasar per siswa sebagai pengganti link |
| W6 | Tabel hasil | Di atas: dasar yang sebaiknya dimulai dulu untuk kelas. Di bawah: setiap siswa mendapat tingkat bantuan dari nilai total, titik mulai dari nilai per dasar, dan alasan satu kalimat, sesuai bagian Aturan tingkat bantuan |
| W7 | Lembar jembatan | Penjelasan singkat per dasar dibuat AI, bisa diedit guru sebelum dibagikan, dan berbahasa Indonesia sederhana |
| W8 | Cek di akhir jembatan | Dua soal terakhir jembatan dinilai otomatis; tabel hasil menampilkan hasil sebelum dan sesudah, lalu memberi status siap lanjut, coba dasar lain, atau perlu guru |
| W9 | Halaman siswa ringan | Halaman kuis dan jembatan tetap bisa dipakai di HP dengan koneksi lambat, dan jawaban tidak hilang jika koneksi putus sebentar |
| W10 | Dua bahasa | Bahasa Inggris tampil sebagai bawaan; tombol ganti ke bahasa Indonesia ada di setiap halaman guru dan siswa; pilihan bahasa diingat di perangkat itu; nama bab, soal, dan jembatan tersedia dalam kedua bahasa |
| W11 | Akun guru | Guru mendaftar dan masuk dengan email; ada fitur lupa kata sandi; setiap guru hanya melihat kelasnya sendiri; guru bisa menghapus akun beserta semua kelas dan datanya. Siswa tetap tanpa akun |
| W12 | Try the demo | Tombol “Try the demo” di halaman depan membuka kelas contoh berlabel “sample” tanpa mendaftar, lengkap dengan hasil kuis, tabel tingkat bantuan, lembar jembatan, dan hasil cek ulang; perubahan oleh pengunjung demo tidak merusak data contoh untuk pengunjung berikutnya |
| W13 | Status pengerjaan langsung | Saat kuis atau jembatan berjalan, guru melihat status setiap siswa (belum membuka, sedang mengerjakan, selesai) dan ringkasan di atas tabel, misalnya “18 selesai, 5 sedang mengerjakan, 7 belum membuka”; status diperbarui otomatis tanpa memuat ulang halaman |

## Fitur tambahan

Dikerjakan setelah semua fitur wajib lolos audit. Yang belum selesai cukup ditulis di bagian rencana pada tulisan lomba.

| No | Fitur | Kriteria selesai |
| --- | --- | --- |
| T1 | Tombol “tidak cocok” | Guru bisa menolak dasar, titik mulai, atau tingkat bantuan siswa, dan alasannya tersimpan |
| T2 | Soal buatan guru | Guru bisa mengubah angka atau konteks soal; soal buatan sendiri dicek AI dan diberi status cocok, tidak cocok, atau ragu; soal yang tidak cocok tidak dihitung |
| T3 | Foto nilai atau lembar jawaban | Foto dicek ketajamannya sebelum dibaca; AI menulis ulang hasil bacaannya untuk dicek guru; bagian yang janggal ditandai |
| T4 | Lembar cetak | Kuis dan jembatan bisa diunduh sebagai PDF untuk kelas tanpa HP |
| T5 | Riwayat per bab | Hasil bab-bab sebelumnya tersimpan, sehingga kuis bab berikutnya bisa lebih pendek |
| T6 | Tampilan bahasa Inggris | Dipindah ke fitur wajib W10 |

## Arah desain

Dari referensi desain di folder `design/`, yang wajib diikuti hanya **tata letak, transisi, dan efek**; warna, huruf, dan unsur lain boleh diikuti atau tidak.

- **Wajib diikuti dari referensi:** susunan dan proporsi tata letak, gaya transisi antarhalaman dan antarbagian, serta efek interaksi (misalnya saat tombol ditekan atau kartu dibuka).
- **Bebas disesuaikan:** warna, huruf, ikon, gambar, dan detail visual lain. Referensi hanya inspirasi; jangan meniru desain atau merek orang lain persis.
- **Tetap mengikuti cara kerja MathMend:** setiap halaman harus sesuai alur guru (pilih kelas dan bab, bagikan kuis, lihat tabel hasil, siapkan jembatan) dan alur siswa (pilih nama, kerjakan kuis, baca jembatan). Kalau tata letak referensi tidak cocok untuk alur ini, utamakan alur MathMend.
- **Batas transisi dan efek:** harus ringan dan cepat agar tetap lancar di HP murah dan internet lambat (W9), tidak boleh menunda guru atau siswa, dan otomatis dikurangi jika perangkat meminta gerakan minimal (pengaturan reduced motion).
- **Keterbacaan lebih penting dari gaya:** teks penting memakai ketebalan normal dan kontras yang cukup.

**Referensi yang dipilih pemilik proyek** (hanya tata letak, transisi, dan efek yang diikuti):

| Halaman | Referensi | Yang diambil | Yang diubah |
| --- | --- | --- | --- |
| Halaman depan | [Kids Education Website Design](https://dribbble.com/shots/27319937-Kids-Education-Website-Design) | Judul di tengah dengan tombol, pita angka, kartu-kartu, gerakan halus | Kesan lebih dewasa untuk guru dan siswa SMP; foto anak diganti ilustrasi atau tangkapan layar MathMend; pita angka hanya memuat temuan jujur dari uji data Eedi |
| Halaman siswa | [Quiz Mobile App](https://dribbble.com/shots/24213853-Quiz-Mobile-App) | Layar soal: nomor soal, garis kemajuan, kartu soal, pilihan A-D bertumpuk, tombol Next besar | Tanpa timer; layar hasil tanpa skor, ucapan selamat, atau poin, diganti pesan netral atau langsung ke jembatan; tanpa layar beranda |
| Halaman guru | [Data table - HR app](https://dribbble.com/shots/27260667-Data-table-HR-app) | Tab di atas, judul, filter berbentuk chip yang bisa dihapus, tombol tambah, tabel bersih | Tab: Hasil, Siswa, Jembatan. Kartu ringkasan kelas di atas tabel. Filter: tingkat bantuan, titik mulai, status. Kolom: nama, status pengerjaan, tingkat bantuan, nilai total, titik mulai, alasan, hasil cek |

Satu palet warna dipakai di seluruh website agar ketiga halaman terasa selaras.

## Aturan tingkat bantuan dan peta dasar

Nilai total kuis menentukan siapa yang dibantu; nilai per dasar hanya menentukan materi mana yang dicoba dulu. Ambang nilai total sudah diuji pada data Eedi; aturan titik mulai dan cek ulang adalah rancangan yang masuk akal, tetapi manfaatnya bagi belajar belum diuji.

**Tingkat bantuan** (kuis 9 soal; soal kosong dihitung salah dan jumlahnya ditampilkan):

| Tingkat | Nilai total | Tindakan | Contoh alasan yang ditampilkan |
| --- | --- | --- | --- |
| Bantu dulu | 0-4 benar | Jembatan sebelum bab dimulai, didampingi guru | “4 dari 9 benar. Mulai dari perkalian (0 dari 3)” |
| Pantau | 5-7 benar | Jembatan dikerjakan sendiri, guru melihat hasil ceknya | “6 dari 9 benar. Mulai dari pecahan (1 dari 3)” |
| Siap lanjut | 8-9 benar | Langsung ke bab baru | “8 dari 9 benar” |

**Titik mulai kelas:** dasar dengan persentase benar terendah. Kalau selisihnya dengan dasar berikutnya kurang dari 10 poin persentase, tampilkan keduanya dan biarkan guru memilih.

**Titik mulai siswa:** dasar dengan nilai terendah. Kalau seri, ikuti titik mulai kelas. Selalu ditulis “mulai dari sini”, tidak pernah “siswa ini lemah di”.

**Cek setelah jembatan (2 soal):**

- 2 benar: siap lanjut
- 1 benar: coba dasar lain yang nilainya terendah berikutnya
- 0 benar: perlu guru

Versi kertas dan kuis yang jumlah soalnya berbeda memakai persentase: di bawah 50%, 50% sampai di bawah 85%, dan 85% ke atas.

**Batas yang ditampilkan ke guru:** hasil ini petunjuk awal dari kuis pendek, bukan diagnosis. Kalau ada 2 soal kosong atau lebih, hasil siswa ditandai “belum pasti”.

**Jawaban yang mungkin dibantu AI atau teman:** website tidak bisa mencegahnya sepenuhnya, jadi tujuannya mengurangi alasan menyontek dan menandai hasil yang meragukan tanpa menuduh.

- Kuis disajikan sebagai pemanasan yang tidak dinilai; halaman siswa menjelaskan bahwa hasilnya hanya untuk menyiapkan bantuan.
- Kuis disarankan dikerjakan di awal pelajaran selama sekitar 5 menit dengan guru di kelas; versi kertas tetap tersedia.
- Kalau siswa keluar dari halaman kuis saat mengerjakan, atau menjawab jauh lebih lambat dari biasanya, hasilnya ditandai “belum pasti” di tabel guru. Tanda ini bukan bukti menyontek dan tidak ditampilkan sebagai tuduhan.
- Dua soal cek di akhir jembatan menjadi pemeriksaan kedua.

**Peta dasar:**

- Satu kelas (sekitar 30 siswa) terlalu kecil untuk mempelajari hubungan dasar. Peta disiapkan dari awal, bukan dihitung dari nilai kelas.
- Sumber peta: dasar yang tercantum di kurikulum dan buku, plus draf usulan AI yang diaudit pemilik proyek. Setiap baris peta mencatat sumbernya.
- Hubungan yang juga terlihat di data Eedi (misalnya perkalian dan pembagian sebelum FPB dan KPK, penjumlahan bilangan negatif sebelum perkalian bilangan negatif, mengukur sudut sebelum sudut pada garis sejajar) ditandai “didukung data”.
- Nilai kelas hanya dipakai untuk menentukan tingkat bantuan dan titik mulai.

## Aturan pemakaian AI

AI membuat draf dan membantu menjelaskan; aturan penilaian dan peta dasar yang sudah diaudit yang menentukan tingkat bantuan siswa.

| Tugas AI | Aturan |
| --- | --- |
| Membuat soal kuis cek dan cek akhir jembatan | Setiap soal berlabel satu dasar; AI mengerjakan soalnya langkah demi langkah dan menyimpan kunci; soal yang hasil kerjanya tidak cocok dengan kunci dibuang |
| Menulis lembar jembatan | Bahasa Indonesia sederhana, sekitar 10 menit dibaca dan dikerjakan, dikaitkan dengan bab baru; selalu bisa diedit guru; ada tanda “periksa dulu sebelum dipakai” |
| Mengusulkan dasar untuk bab di luar peta | Hanya usulan; guru harus mencentang sebelum dipakai; ditandai “usulan AI, belum diuji” |
| Mengecek soal buatan guru (fitur tambahan) | Pertanyaan tertutup “apakah soal ini membutuhkan dasar X?”; hasil cocok, tidak cocok, atau ragu; berupa peringatan, bukan larangan |
| Membaca foto (fitur tambahan) | Cek ketajaman dulu; AI menulis ulang bacaannya; dicek dengan pilihan jawaban dan kunci; yang janggal ditandai untuk guru |

Penyedia model dan kunci API ditentukan pemilik proyek. Kunci API tidak boleh tertulis di kode yang dikirim ke browser.

## Privasi dan keamanan

Data yang disimpan dibuat sekecil mungkin karena guru cukup khawatir soal nama dan nilai siswa.

- Nama siswa boleh berupa nama panggilan atau inisial; tidak ada data lain tentang siswa.
- Siswa membuka kuis lewat link kelas dan memilih namanya dari daftar; tidak ada akun atau kata sandi siswa.
- Nama dan nilai siswa tidak dikirim ke AI. AI hanya menerima nama dasar, nama bab, dan isi soal.
- Guru bisa menghapus kelas beserta semua datanya.
- Demo untuk juri memakai data contoh yang dikarang dan diberi label “contoh”, bukan data siswa sungguhan.
- Data Eedi tidak disebarkan ulang dan tidak diunggah ke website; tulisan lomba hanya memuat angka ringkasan dan atribusi.

**Akun guru:** data akun yang disimpan hanya email dan kata sandi yang dienkripsi oleh layanan autentikasi. Email tidak dipakai untuk hal lain dan tidak dikirim ke AI.

## Keputusan

Semua keputusan pembangunan sudah diambil pemilik proyek pada 22 Desember 2026.

| Hal | Keputusan |
| --- | --- |
| Cakupan | SMP kelas 7 dulu, memakai buku siswa Kemendikbud edisi 2022. Untuk lomba, Bab 1 dan Bab 4 selesai dulu; 4 bab lain menyusul. Kelas 8 dan 9 menyusul setelah kelas 7 lolos audit; struktur data sudah disiapkan untuk ketiga kelas |
| Bahasa | Bahasa Inggris sebagai bawaan, dengan tombol ganti ke bahasa Indonesia |
| AI | Isi utama ditulis Claude Code saat membangun; AI gratis (Gemini, cadangan Groq) hanya untuk fitur tambahan |
| Hosting dan penyimpanan | Vercel dan Supabase paket gratis. Akun keduanya dibuat dan dimasuki sendiri oleh pemilik proyek; kunci diisi sendiri di .env.local dan pengaturan Vercel |
| Ambang label | Memakai bagian Aturan tingkat bantuan; ambang nilai total sudah diuji pada data Eedi pada 24 Desember |
| Nama produk | MathMend (math + mend, “memperbaiki matematika”). Judul Devpost: “MathMend: Check the foundations before the next chapter” (maksimal 60 karakter) |
| Penyimpanan kode | Dibuat lokal dengan git, lalu di-push ke https://github.com/DwikyCode/mathmend.git (origin, branch main) di akhir setiap chat Claude Code; private selama pembangunan, public sebelum dikirim |

## Cakupan kelas 7 dan draf peta dasar

Versi pertama memakai 6 bab dari [Matematika untuk SMP/MTs Kelas VII (Kemendikbudristek, 2022)](https://static.buku.kemdikbud.go.id/content/pdf/bukuteks/kurikulum21/Matematika-BS-KLS-VII.pdf). Peta di bawah adalah draf yang belum diaudit; sebagian besar dasarnya berasal dari materi SD.

| Bab | Dasar penting (draf) | Sumber |
| --- | --- | --- |
| 1. Bilangan Bulat | Membandingkan bilangan cacah dan membaca garis bilangan; penjumlahan dan pengurangan bilangan cacah; perkalian dan pembagian bilangan cacah | Buku mengulang garis bilangan, penjumlahan, dan pengurangan; perkalian dari draf AI. Faktor dan kelipatan bukan dasar karena diajarkan di Bab 1 |
| 2. Bilangan Rasional | Pecahan senilai dan menyederhanakan pecahan; operasi hitung pecahan; pecahan, desimal, dan persen; operasi bilangan bulat (Bab 1) | Draf AI |
| 3. Rasio | Pecahan senilai; perkalian dan pembagian termasuk desimal; satuan ukuran dan konversinya | Draf AI |
| 4. Bentuk Aljabar | Operasi bilangan bulat termasuk bilangan negatif (Bab 1); urutan operasi hitung; sifat distributif; operasi pecahan | Draf AI; perkalian sebelum urutan operasi juga terlihat di data Eedi |
| 5. Kesebangunan | Mengukur dan menamai sudut; sudut pada garis lurus dan jumlah sudut segitiga; rasio (Bab 3) | Draf AI; mengukur sudut sebelum sudut pada garis sejajar juga terlihat di data Eedi |
| 6. Data dan Diagram | Membaca tabel dan diagram batang; pecahan dan persen dari keseluruhan; sudut satu putaran (360 derajat) | Draf AI |

Buku edisi 2021 (sadur Gakko Tosho, 7 bab) punya susunan bab berbeda. Edisi itu belum didukung di versi ini.

## Teknologi, AI, dan dua bahasa

Claude Code memilih teknologi yang gratis dan sederhana, lalu menjelaskannya kepada pemilik proyek sebelum dipakai.

- **Hosting dan database:** layanan gratis, misalnya Vercel untuk website dan Supabase untuk jawaban siswa. Database dibutuhkan agar jawaban siswa lewat link sampai ke guru.
- **AI utama:** Gemini API versi gratis (model keluarga Flash), dibuat lewat Google AI Studio tanpa kartu kredit. Batas versi gratis kecil (sekitar 5-15 permintaan per menit) dan bisa berubah.
- **AI cadangan:** Groq versi gratis. Kalau Gemini menolak karena batas, website mencoba Groq; kalau keduanya penuh, website memberi pesan dan tetap memakai isi yang sudah tersimpan.
- **Kunci API:** disimpan sebagai pengaturan rahasia di hosting dan hanya dipakai di server. Tidak pernah ditulis di kode, dikirim ke browser, atau ditempel di chat.
- **Data ke AI:** data versi gratis Gemini dipakai Google untuk meningkatkan produknya, jadi tidak ada nama atau nilai siswa yang dikirim ke AI.
- **Dua bahasa:** semua teks tampilan disimpan dalam file terjemahan Inggris dan Indonesia. Bahasa Inggris bawaan; pilihan bahasa diingat di perangkat. Isi soal dan jembatan disimpan dalam kedua bahasa.

## Kode, GitHub, dan pembagian chat Claude Code

Website dibangun Claude Code dalam 3 chat utama dan 1 chat tambahan; setiap chat melanjutkan dari PROGRESS.md dan berakhir dengan push ke GitHub.

**Teknologi yang kemungkinan diusulkan:** TypeScript dengan Next.js (React), Supabase (PostgreSQL) untuk data kelas dan jawaban siswa, dan file JSON untuk isi soal serta jembatan. Pilihan akhir diusulkan Claude Code di chat 1 dan disetujui pemilik proyek.

**Alur kode:**

- Folder proyek dibuat terpisah dari folder data Eedi, misalnya `ConstructED/mathmend`, berisi CLAUDE.md, PRD.md, dan subfolder `design/` untuk referensi desain.
- Git lokal dipakai untuk riwayat perubahan; repositori GitHub milik pemilik proyek, private selama pembangunan dan public sebelum dikirim.
- Sebelum setiap push dan sebelum repositori dijadikan public: pastikan `.env`, kunci API, dan data Eedi tercantum di `.gitignore` dan tidak ada di riwayat.

**Prioritas:** demo yang utuh untuk 2 bab (Bab 1 Bilangan Bulat dan Bab 4 Bentuk Aljabar) lebih penting daripada 6 bab yang setengah jadi. Jadwal ini menggantikan urutan pembangunan di CLAUDE.md jika berbeda.

| Chat | Target tanggal | Isi |
| --- | --- | --- |
| 1 | 24-25 Des | Persiapan proyek, usulan hosting, dua bahasa (W10), W1-W4, dan W9 dengan isi Bab 1 |
| 2 | 25-26 Des | W6-W8 dan unit test aturan tingkat bantuan; isi Bab 4; Try the demo (W12) |
| 3 | 26-27 Des | Deploy, input kertas (W5), akun guru (W11), status langsung (W13), perbaikan hasil audit |
| 4 | Setelah semua di atas lolos audit | Bab 2, 3, 5, 6; AI gratis; fitur tambahan |

Yang belum selesai pada 27 Desember ditulis sebagai rencana di tulisan lomba.

**PROGRESS.md** diperbarui di akhir setiap chat: fitur yang selesai dan status auditnya, keputusan baru, masalah terbuka, langkah uji, dan tugas pertama chat berikutnya. Ganti chat lebih awal kalau Claude Code mulai lupa keputusan atau mengulang kesalahan yang sudah diperbaiki.

## Yang masih kurang

Tiga hal perlu diputuskan sebelum chat 1; sisanya dikerjakan selama pembangunan.

**Perlu diputuskan sebelum chat 1:**

- [x] **Cara guru masuk:** diputuskan memakai akun guru dengan email (fitur W11)
- [x] **Akses demo untuk juri:** diputuskan memakai tombol “Try the demo” (fitur W12)
- [ ] **Arah desain:** referensi desain dari pemilik proyek di folder `design/` (warna, font, contoh dasbor guru, contoh halaman kuis di HP)

**Dikerjakan selama pembangunan:**

- [ ] Audit draf peta dasar kelas 7 sebelum isi soal ditulis
- [ ] Alur demo untuk juri: urutan klik 2-3 menit dari pilih bab sampai tabel hasil dan jembatan
- [ ] Tampilan kosong dan pesan kesalahan (belum ada siswa, link kuis kedaluwarsa, AI tidak tersedia)
- [ ] Atribusi data Eedi dan buku Kemendikbudristek di halaman “About” website dan di tulisan lomba
- [ ] Pendaftaran peserta di halaman ConstructED 2026 Devpost
- [ ] Akun GitHub, hosting, database, serta kunci Gemini dan Groq
- [ ] Opsional: tanggapan 1-2 guru matematika sungguhan

## Isi konten dan audit bertingkat

Soal kuis dan materi jembatan untuk kelas 7 ditulis Claude Code saat membangun, disimpan sebagai file data, lalu diperiksa bertingkat sebelum dipakai.

**Isi per dasar:** 3 soal kuis cek, 1 lembar jembatan (penjelasan singkat sekitar 10 menit dengan contoh yang dikaitkan ke bab baru), dan 2 soal cek di akhir jembatan. Semuanya dalam bahasa Inggris dan Indonesia.

**Status setiap butir isi:** belum diperiksa, lolos cek otomatis, diperiksa manusia, atau perlu diperbaiki. Status tampil di halaman khusus pengaudit.

| Tingkat | Siapa | Apa yang dicek | Cakupan |
| --- | --- | --- | --- |
| 1. Cek otomatis | Claude Code | Kunci jawaban dihitung ulang; setiap soal berlabel satu dasar; kedua bahasa lengkap | Semua isi |
| 2. Audit penuh | Pemilik proyek | Jawaban benar, soal menguji dasar yang tepat, penjelasan mudah dipahami siswa SMP, bahasa Indonesia wajar | 2-3 bab yang dipakai untuk demo juri |
| 3. Cek acak | Pemilik proyek | Sama dengan tingkat 2 | 1-2 butir per bab lain |

Versi Indonesia diprioritaskan saat audit karena dibaca siswa. Tulisan lomba menyebut dengan jujur bagian mana yang sudah diperiksa manusia.

## Uji performa AI gratis

Sebelum fitur AI langsung dinyalakan, model gratis diuji dengan cara yang sama seperti uji Claude pada 40 soal Eedi (topik tepat 34/40, jawaban benar 38/40).

1. Ambil 40-100 soal Eedi acak dari folder lokal pemilik proyek. Data Eedi tidak diunggah ke website atau ke repositori publik.
2. Minta Gemini gratis (dan Groq sebagai pembanding) menebak topik dari daftar topik Eedi, menjawab soal, dan menandai soal yang sulit dibaca.
3. Bandingkan dengan label dan kunci Eedi; catat ketepatan topik, ketepatan jawaban, dan ketepatan pada soal yang ditandai ragu.
4. Minta model membuat 20 soal baru untuk beberapa dasar kelas 7, lalu hitung berapa yang kuncinya lolos cek otomatis.

**Batas lulus:** jawaban benar minimal 90% dan topik tepat minimal 80%. Kalau tidak lulus, fitur AI langsung hanya tampil sebagai draf yang wajib dicek guru. Hanya angka ringkasan yang masuk tulisan lomba.

## Rencana kerja

Target kirim 28 Desember 2026; batas akhir 29 Desember 2026 pukul 12.45 WIB.

| Tanggal | Pekerjaan | Siapa |
| --- | --- | --- |
| 24 Des | Mulai chat 1; draf tulisan lomba berbahasa Inggris | Claude Code, Claude |
| 25 Des | Selesaikan chat 1; audit isi Bab 1; mulai chat 2 | Claude Code; audit pemilik proyek |
| 26 Des | Selesaikan chat 2; audit isi Bab 4 dan alur demo; mulai chat 3 | Claude Code; audit pemilik proyek |
| 27 Des | Deploy, perbaikan akhir, tangkapan layar rasio 3:2, tulisan final | Pemilik proyek, Claude Code, Claude |
| 28 Des | Kirim ke Devpost | Pemilik proyek |

## Di luar versi ini

- Kelas 8 dan 9 (menyusul setelah kelas 7 lolos audit)
- Buku kelas 7 edisi 2021 dan Kurikulum 2013
- Mata pelajaran selain matematika
- Mempelajari peta dasar otomatis dari nilai satu kelas
- Melatih model AI sendiri; koreksi guru hanya dikumpulkan untuk rencana ke depan
- Klaim bahwa jembatan menutup celah: yang terbukti hanya bahwa nilai total memprediksi kesulitan; dampak belajar adalah rencana uji berikutnya
