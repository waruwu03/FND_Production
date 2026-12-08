# Naskah Presentasi Seminar Proposal — Kelompok 4

- **Judul:** *Optimasi Alokasi Peralatan dan Penjadwalan Event Berbasis Spatio-Temporal (Haversine & Interval Scheduling) dengan Pessimistic Locking dan Strategi Sub-Rental pada PT Fortuna Nusa Dream*
- **File Slide Terkait:** `dokumen/laporan_utama/Presentasi_Seminar_Proposal_Kelompok_4.pptx` (seluruh *speaker notes* di atas sudah ditanam langsung ke tiap slide)
- **Pembagian Bicara (Estimasi Total ±12–14 Menit):**
  - **Edisyah Putra Waruwu (411231179):** Slide 1 – Slide 8 (±6 menit)
  - **Marviel David (411231222):** Slide 9 – Slide 18 (±6–8 menit)
- **Tips Penyampaian:** Jangan membaca tulisan di layar. Pakai layar sebagai patokan visual/poin saja, sementara penjelasan ke Bu Anita, penguji, dan teman-teman menggunakan alur cerita di bawah ini.

---

### Slide 1 — Sampul (`slide1`)
**Pembicara:** Edisyah | **Durasi:** ~30 detik

> Selamat malam Bu Desi, serta teman-teman semuanya. Kami dari Kelompok 4, saya Edisyah Putra Waruwu bersama rekan saya Marviel David, dari peminatan Software Engineering dengan dosen pembimbing Bapak Uus Rusmawan. Hari ini kami akan memaparkan proposal Tugas Akhir berjudul *Optimasi Alokasi Peralatan dan Penjadwalan Event Berbasis Spatio-Temporal (Haversine & Interval Scheduling) dengan Pessimistic Locking dan Strategi Sub-Rental pada PT Fortuna Nusa Dream*. Singkatnya, di penelitian ini kami merancang sistem booking alat event agar stok tidak bentrok saat ada pemesanan barengan, sekaligus tetap punya solusi cerdas ketika stok gudang lagi mepet.

---

### Slide 2 — Latar Belakang Masalah (`slide3`)
**Pembicara:** Edisyah | **Durasi:** ~1,5 menit

> Kita mulai dari masalah nyatanya dulu ya. Di PT Fortuna Nusa Dream, selama ini admin masih ngecek ketersediaan alat secara manual lewat chat WhatsApp, kalender, dan Excel—itu rata-rata makan waktu 15 sampai 30 menit per pesanan, bahkan bisa sejam kalau acaranya besar. Masalahnya, waktu pengecekan ini dipindah ke sistem web yang bisa dipakai barengan, di kode lamanya pengecekan stok masih pakai `SELECT` biasa tanpa mengunci baris data. Waktu kami tes awal tanggal 27 Oktober 2026 pada stok 5 unit lalu ditembak 20 *request* bersamaan, 12 pesanan malah lolos semua—jadi minus 7 unit atau *overbooking* 35%. Tapi di sisi lain, kalau sistem langsung nolak kaku tiap stok gudang kurang, perusahaan justru berisiko kehilangan omzet dari item lain dalam satu pesanan. Makanya kami usulkan arsitektur dua lapis: lapisan pertama ngunci transaksi pakai `READ COMMITTED` dan `SELECT ... FOR UPDATE` biar nggak *overbooking*, dan lapisan kedua pakai *Decision Engine* Haversine, *Interval Scheduling*, plus *sub-rental* vendor supaya order tetap bisa diakomodasi.

---

### Slide 3 — Rumusan Masalah dan Tujuan (`slide4`)
**Pembicara:** Edisyah | **Durasi:** ~1 menit

> Dari kondisi tadi, ada tiga pertanyaan utama yang ingin kami jawab di penelitian ini—yang di sebelah kanan tujuannya langsung menjawab satu per satu. Pertama, gimana caranya kita ngerancang validasi stok berbasis tanggal pakai *database transaction* `READ COMMITTED` dan *pessimistic locking* di seluruh siklus pemesanan, mulai dari buat event baru, ubah jadwal, sampai batalin event. Kedua, pas ketemu kondisi nggak normal seperti stok gudang kurang atau ada dua acara di tanggal yang sama, gimana sistem ngitung kelayakan estafet pakai Haversine dan *Interval Scheduling* atau nyatet pinjam vendor biar pesanan nggak langsung ditolak. Ketiga, kita mau ukur seberapa efektif gabungan dua mekanisme ini bikin *overbooking* 0%, ngehasilin keputusan estafet dan *sub-rental* yang tepat, serta gimana efeknya ke kecepatan respons, *throughput*, dan *deadlock*.

---

### Slide 4 — Batasan dan Manfaat (`slide5`)
**Pembicara:** Edisyah | **Durasi:** ~45 detik

> Supaya penelitiannya fokus dan realistis, di sini kami buat batasannya. Fokus kita ada di alokasi peralatan—baik stok internal gudang, estafet, maupun *sub-rental*—plus penjadwalan kru dan atribut lokasi/waktunya; bagian pembayaran atau invoice belum kami teliti. Pengujiannya memakai sampel inventaris riil di database uji terpisah selama Oktober sampai November 2026 pada TiDB Cloud Serverless dan MySQL 8.4.3 InnoDB. Dari sisi manfaatnya buat PT Fortuna Nusa Dream, pengecekan stok yang tadinya 15–30 menit bisa langsung keluar hasilnya di bawah 1 detik. Dan enaknya lagi, pas stok gudang nggak cukup, sistem nggak cuma nolak, tapi langsung ngasih opsi estafet dari acara lain atau nyatet kebutuhan pinjam ke vendor.

---

### Slide 5 — Kajian dan Penelitian Terdahulu (`slide6`)
**Pembicara:** Edisyah | **Durasi:** ~50 detik

> Di tabel kajian terdahulu ini saya langsung ambil intinya saja ya. Sebelumnya, Hermawan & Suharso (2025) sudah cegah *double booking* pemesanan meja biliar pakai Firebase Transaction; Miyata et al. (2026) membandingkan kontrol di level aplikasi, kendala database PostgreSQL, dan hibrida; sedangkan Cheng et al. (2023) meneliti celah *race condition* di aplikasi web berbasis ORM. Nah, posisi penelitian kami ada di baris paling bawah: kami nggak cuma mengunci baris secara eksplisit (`SELECT ... FOR UPDATE`) dengan urutan ID menaik untuk multi-item berbasis tanggal, tapi juga nambahin *Decision Engine* berbasis Haversine (mengacu Hasanah et al., 2024 serta Purwanto & Gunadi, 2026) dan *Interval Scheduling* (Kolen et al., 2007) beserta strategi *sub-rental* vendor.

---

### Slide 6 — Kerangka Pemikiran (`slide7`)
**Pembicara:** Edisyah | **Durasi:** ~50 detik

> Ini gambaran alur berpikir kami dari masalah sampai target luarannya. Masalahnya ada dua: risiko *overbooking* karena akses barengan, dan potensi kehilangan order kalau sistem nolak kaku pas stok kurang. Mungkin ada yang tanya, kenapa kami milih *pessimistic locking* dibanding *optimistic locking*? Karena di bisnis penyewaan event, biaya kegagalannya mahal banget—kalau alat sampai bentrok di hari-H, acara klien terancam kacau dan perusahaan harus nombok beli atau sewa dadakan. Jadi lebih aman kita cegah sejak awal lewat penguncian berurutan, meski transaksi harus ngantre sebentar, daripada lolos dulu baru gagal pas *commit*. Lalu untuk lapisan keduanya, Haversine dan *Interval Scheduling* dipakai ngecek kelayakan estafet antarlokasi (maksimal 15 km), dan kalau nggak terkejar baru dialihkan ke catatan pinjam vendor. Metode pengembangannya pakai Waterfall karena kebutuhan di FND sudah jelas sejak awal.

---

### Slide 7 — Metode dan Tahapan Penelitian (`slide8`)
**Pembicara:** Edisyah | **Durasi:** ~40 detik

> Untuk metodologinya, penelitian ini sifatnya membangun solusi perangkat lunak sekaligus eksperimen perbandingan: kami adu langsung Varian A—kode lama tanpa penguncian baris—melawan Varian B yang sudah pakai *pessimistic locking* dan *Decision Engine*. Tahapan pengembangannya ikut model Waterfall secara berurutan dari analisis kebutuhan, perancangan skema *spatio-temporal* dan *sub-rental*, implementasi Varian A dan B, lalu masuk ke pengujian fungsi, pengujian konkurensi S1–S7, serta uji skenario kondisi abnormal S8–S9 sampai evaluasi laporan.

---

### Slide 8 — Diagram Alir Penelitian (`slide9`) *(Estafet ke Marviel)*
**Pembicara:** Edisyah | **Durasi:** ~35 detik

> Biar lebih jelas, alur kerja penelitiannya bisa dilihat di diagram alir ini. Sesuai sifat Waterfall di Subbab 3.4.2, prosesnya berjalan lurus satu arah: mulai dari identifikasi masalah, analisis kebutuhan, perancangan, implementasi dan unit test, integrasi dan pengujian sistem, sampai evaluasi hasil. Setiap tahap dipastikan keluarannya tuntas dulu baru lanjut ke tahap berikutnya. Catatan sedikit, ini diagram tahapan penelitian ya, beda dengan *flowchart* kode algoritma yang nanti bakal dijelaskan di slide berikutnya. Nah, untuk bagian pengumpulan data, rancangan sistem, algoritma, sampai rencana pengujian akan dilanjutkan oleh rekan saya, Marviel. Silakan, Marviel.

---

### Slide 9 — Pengumpulan Data dan Kebutuhan (`slide10`)
**Pembicara:** Marviel | **Durasi:** ~45 detik

> Terima kasih Edisyah. Saya lanjutkan ya Bu dan teman-teman. Untuk pengumpulan data, kami turun langsung ke PT Fortuna Nusa Dream di periode Oktober–November 2026. Data primernya kami dapat langsung dari Bapak Victor selaku pemilik melalui wawancara tatap muka selama 45 menit tanggal 26 Oktober kemarin—membahas 12 topik operasional—lalu kami perdalam lagi pakai kuesioner Google Form tanggal 4 November dengan 28 pertanyaan. Data sekundernya kami ambil dari Laporan KP, *source code* aplikasi sebelumnya, serta data master 56 unit peralatan. Karena narasumber utamanya baru satu orang yaitu pemilik, supaya evaluasinya tetap objektif dari sisi pengguna harian, kami juga siapkan evaluasi *usability* SUS bersama 5 staf operasional.

---

### Slide 10 — Bukti Pendukung Kondisi Saat Ini (`slide11`)
**Pembicara:** Marviel | **Durasi:** ~45 detik

> Di slide ini kami lampirkan empat bukti nyata kondisi lapangan di FND: foto wawancara dengan Bapak Victor, bukti pengisian kuesioner Google Form, contoh chat WhatsApp waktu klien booking manual, dan diagram proses bisnis berjalannya di kanan bawah—yaitu Gambar 3.3. Semua wajah, nomor HP, email, dan nama PIC sudah kami sensor untuk menjaga privasi mitra. Dari penelusuran alur manual ini ketahuan beberapa fakta penting: data stok alat di gudang baru di-*update* setiap 6 bulan sekali, dan dalam satu tahun terakhir sudah 3 kali terjadi kekurangan peralatan yang bikin perusahaan harus beli atau sewa tambahan secara mendadak.

---

### Slide 11 — Rancangan Usulan (`slide12`)
**Pembicara:** Marviel | **Durasi:** ~1 menit

> Nah, sekarang kita bandingkan kondisi manual tadi dengan rancangan usulan kita di Gambar 3.7 sebelah kiri. Bedanya kerasa banget: dulu admin cek manual 15–30 menit lewat Excel dan WA, sekarang begitu event di-*input*, sistem langsung ngevalidasi di bawah 1 detik. Kalau stok gudang aman dan kru nggak bentrok, langsung tersimpan bersih sebagai stok internal. Tapi kalau stok kurang dan mode solusi cerdas diaktifkan, sistem nggak langsung nolak—dia otomatis cek peluang estafet dari acara lain di hari yang sama yang jaraknya maksimal 15 km dan jeda waktunya cukup, atau kalau nggak sempat, sistem nyatet kebutuhan *sub-rental* ke vendor. Untuk mendukung ini, tabel `events` kita tambahin kolom koordinat, jam mulai/selesai, luas venue, dan catatan alokasi, sedangkan tabel `event_equipment` ditambah `source_type`, `relay_from_event_id`, dan `vendor_qty`.

---

### Slide 12 — Penerapan Algoritma (`slide13`)
**Pembicara:** Marviel | **Durasi:** ~1 menit 15 detik

> Slide ini nunjukin isi otak algoritmanya, yaitu Flowchart Gambar 3.6. Alurnya sebenarnya simpel: begitu *request* masuk membawa tanggal, jam acara, koordinat venue, luas venue, daftar alat, kru, dan toggle `allowSmartFallback`, transaksi dimulai dengan menyetel isolasi `READ COMMITTED`—ini penting biar kalau ada transaksi yang sempat ngantre nunggu kunci, dia langsung baca data terbaru yang baru saja di-*commit*, bukan data lama. Setelah itu ID alat dan kru diurutkan menaik biar nggak ada saling tunggu yang bikin *deadlock*, lalu dikunci pakai `SELECT ... FOR UPDATE`. Sistem lalu hitung sisa stok gudang (otomatis mengecualikan unit pinjam vendor agar tidak memotong kuota internal maupun ikut ter-estafet); kalau kurang dan *fallback* aktif, dia panggil *Decision Engine* Haversine dan *Interval Scheduling* buat cek estafet, atau *fallback* ke vendor. Kalau mode ketat aktif saat kurang stok, transaksi langsung `ROLLBACK` HTTP 409, dan jejaknya ditulis ke `booking_logs` pakai koneksi terpisah supaya log auditnya tetap tersimpan.

---

### Slide 13 — Perangkat dan Lingkungan (`slide14`)
**Pembicara:** Marviel | **Durasi:** ~35 detik

> Untuk replikasi dan uji coba, ini spesifikasi perangkat dan software yang kami pakai. Semua dijalankan pada satu laptop pengembangan Ryzen 7 RAM 16 GB dengan stack Next.js 16 di frontend, Express.js di Node.js 24 di backend, aplikasi mobile React Native Expo, serta penyimpanan file Cloudflare R2. Khusus databasenya, kami uji di MySQL 8.4.3 InnoDB lokal dan TiDB Cloud Serverless, dengan tingkat isolasi transaksi `READ COMMITTED` pada jalur booking dan `innodb_lock_wait_timeout` 50 detik. Semua simulasi stres dan benchmark jalan di database uji terpisah supaya nggak ganggu data produksi FND.

---

### Slide 14 — Rencana Pengujian dan Evaluasi (`slide15`)
**Pembicara:** Marviel | **Durasi:** ~1 menit

> Nah, ini rencana pengujiannya. Supaya gampang dibaca, tiga baris di tabel ini kami sejajarkan persis dengan tiga rumusan masalah tadi. Baris pertama nguji Rumusan 1: uji fungsi *black-box* 8 skenario dari buat event, *reschedule*, sampai *cancel*, plus skenario S6 buat mastiin 0 data yatim kalau transaksi gagal di tengah, S7 buat mastiin booking tanggal berbeda tetap aman, dan kuesioner SUS ke 5 staf dengan target skor minimal 70. Baris kedua nguji Rumusan 2 soal kondisi abnormal: S8 menguji estafet jarak maksimal 15 km dengan jeda cukup harus lolos sebagai `relay`, dan S9 menguji kondisi jarak jauh/jeda mepet harus lolos tercatat sebagai pinjam `vendor`. Baris ketiga ini adu stresnya di Rumusan 3: Varian A vs Varian B ditembak 2 sampai 100 *request* paralel pada stok 5 unit Moving Head Beam 230 dan konflik kru di S5, masing-masing diulang 3 kali, dengan target mutlak 0 *overbooking* dan 0 *deadlock*.

---

### Slide 15 — Jadwal dan Pembagian Tugas (`slide16`)
**Pembicara:** Marviel | **Durasi:** ~35 detik

> Untuk jadwal pelaksanaannya kami susun dalam 5 minggu selama Oktober sampai November 2026 mengikuti alur Waterfall. Pembagian tugasnya jelas: analisis kebutuhan dan penyusunan laporan kita garap berdua; untuk teknisnya, Edisyah lebih banyak megang perancangan database *spatio-temporal*, implementasi backend Varian A, Varian B, dan *Decision Engine*; sementara saya pegang integrasi antarmuka admin di Next.js, pembuatan skrip uji konkurensi serta S8–S9, plus dokumentasi hasil pengujiannya.

---

### Slide 16 — SDGs dan Etika Penelitian (`slide17`)
**Pembicara:** Marviel | **Durasi:** ~35 detik

> Dari sisi kontribusi keberlanjutan, penelitian ini mendukung SDG 9—Industri, Inovasi, dan Infrastruktur—karena membantu usaha jasa event seperti PT Fortuna Nusa Dream punya infrastruktur digital yang rapi, bebas bentrok jadwal, dan lebih efisien dalam memutar aset. Untuk etika penelitian juga sudah kami penuhi: ada surat izin resmi dari Bapak Victor di Lampiran A, data pribadi di semua tangkapan layar sudah kami samarkan, sitasi mengikuti format penulis-tahun, dan sebagai catatan jujur di proposal, pengecekan *similarity* akan kami jalankan setelah naskah lengkap rampung.

---

### Slide 17 — Daftar Pustaka (`slide18`)
**Pembicara:** Marviel | **Durasi:** ~30 detik

> Di slide daftar pustaka ini nggak saya baca semua ya, ini rangkuman referensi kunci yang paling banyak kami pakai di presentasi: mulai dari penelitian terdahulu oleh Hermawan & Suharso, Miyata et al., dan Cheng et al.; teori dasar penguncian & ACID oleh Bernstein, Härder & Reuter, Pophali, Wang et al., serta karya dosen UNDIRA Ibu Ramayanti; metodologi Waterfall dari Sommerville; Laporan KP FND Production; sampai tiga referensi terbaru yang mendukung fitur Haversine dan *Interval Scheduling* yaitu Hasanah et al. (2024), Purwanto & Gunadi (2026), serta Kolen et al. (2007). Daftar lengkap 23 referensi berformat APA beserta DOI-nya sudah tercantum rapi di dokumen proposal.

---

### Slide 18 — Penutup / Terima Kasih (`slide19`)
**Pembicara:** Marviel | **Durasi:** ~30 detik

> Sebagai penutup, singkatnya penelitian ini menyelesaikan dua persoalan sekaligus di sistem pemesanan alat event: mencegah *overbooking* akibat akses bersamaan lewat *pessimistic locking* `READ COMMITTED`, sekaligus menjaga peluang bisnis saat stok gudang mepet lewat *Decision Engine* estafet *spatio-temporal* dan *sub-rental* vendor. Efektivitas keduanya kami buktikan lewat benchmark konkurensi S1–S7 dan skenario kondisi abnormal S8–S9. Sekian presentasi dari Kelompok 4, terima kasih banyak atas perhatian Bu Desi dan teman-teman, kami sangat terbuka untuk masukan dan pertanyaannya.
