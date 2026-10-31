// generator/bab2.cjs
const { p, h1, h2, h3, table, codeBlock, imageBlock } = require('./helpers.cjs');

function getBab2() {
  let out = '';

  out += h1('BAB II\nANALISIS KEBUTUHAN DAN PERANCANGAN TEKNIS');

  // 2.1 Metode Pengembangan dan Rencana Pekerjaan
  out += h2('2.1 Metode Pengembangan dan Rencana Pekerjaan');
  out += p('Pengembangan sistem manajemen produksi event pada PT Fortuna Nusa Dream dilaksanakan menggunakan metode rekayasa perangkat lunak Waterfall yang disesuaikan secara terstruktur (modified linear sequential model). Metode ini dipilih karena kebutuhan sistem pada domain manajemen inventaris dan penjadwalan produksi event memiliki aturan bisnis yang pasti dan stabil (deterministic business rules). Pada kasus pengendalian konkurensi (concurrency control) dan transaksi basis data, kepastian arsitektur skema relasi dan integritas data harus dianalisis serta dirancang secara matang sebelum penulisan kode dimulai, guna menghindari cacat struktural (architectural flaws) yang sulit diperbaiki pada tahap produksi.');
  out += p('Pekerjaan proyek Capstone ini dirancang untuk diselesaikan secara tuntas dalam satu semester transisi (Semester Ganjil 2026/2027) dengan rentang waktu 16 minggu kerja. Tahapan pelaksanaan proyek meliputi: (1) Analisis Kebutuhan dan Studi Lapangan, (2) Perancangan Arsitektur dan Basis Data, (3) Implementasi Teknis dan Pengkodean Logika Transaksi, (4) Pengujian Fungsional dan Uji Konkurensi Empiris, serta (5) Penerapan (Deployment) dan Evaluasi Pengguna.');

  const jadwalHeaders = ['Fase / Kegiatan Utama', 'Minggu 1-4', 'Minggu 5-8', 'Minggu 9-12', 'Minggu 13-16', 'Luaran / Artefak'];
  const jadwalData = [
    ['1. Analisis Kebutuhan & Observasi Lapangan', '████████', '░░░░░░░░', '░░░░░░░░', '░░░░░░░░', 'Transkrip wawancara, SRS (SKPL), analisis alur berjalan'],
    ['2. Perancangan Arsitektur & Basis Data', '░░░░░░░░', '████████', '░░░░░░░░', '░░░░░░░░', 'Diagram arsitektur, ERD, Use Case, Sequence, Mockup UI'],
    ['3. Implementasi Backend & Pessimistic Locking', '░░░░░░░░', '░░░░░░░░', '████████', '░░░░░░░░', 'Modul bookingTransaction.js, API Express, UI Next.js'],
    ['4. Pengujian Konkurensi & Evaluasi Kinerja', '░░░░░░░░', '░░░░░░░░', '░░░░░░░░', '████████', 'Data benchmark, matriks uji black-box, log deadlock'],
    ['5. Deployment & Penyusunan Laporan Capstone', '░░░░░░░░', '░░░░░░░░', '░░░░░░░░', '████████', 'Sistem terpasang di mitra, BAST, Laporan Final & Poster']
  ];
  out += table(jadwalHeaders, jadwalData, [2500, 1100, 1100, 1100, 1100, 1600], { title: 'Tabel 2.1 Rencana Jadwal Kerja Pengembangan Sistem Capstone Project' });

  out += p('Kerangka pemikiran konseptual penelitian digambarkan pada Gambar 2.1. Kerangka ini menghubungkan permasalahan bisnis nyata di PT Fortuna Nusa Dream dengan landasan teori rekayasa perangkat lunak (properti ACID transaksi dan Concurrency Control) hingga menghasilkan solusi perangkat lunak teruji.');

  // Embed image2.png via rId15 (Kerangka Pemikiran)
  out += imageBlock('rId15', 'Gambar 2.1 Kerangka Pemikiran Penelitian', 5200000, 3100000);

  // 2.2 Pengumpulan Informasi dan Identifikasi Pengguna
  out += h2('2.2 Pengumpulan Informasi dan Identifikasi Pengguna');
  out += p('Pengumpulan data dan spesifikasi kebutuhan dilakukan melalui tiga teknik utama:');
  out += p('1. Wawancara Mendalam (In-depth Interview):\nDilaksanakan pada 26 Oktober 2026 bersama Bapak Tommy Hendrawan selaku pimpinan dan penanggung jawab operasional PT Fortuna Nusa Dream. Wawancara difokuskan pada pemetaan alur pemesanan event, mekanisme pemeriksaan ketersediaan alat, batasan kapasitas armada pencahayaan, serta dampak operasional dan finansial yang dialami perusahaan jika terjadi kekurangan peralatan di lapangan.');
  out += p('2. Observasi Dokumen dan Data Historis:\nTim menganalisis data historis pemesanan selama satu tahun terakhir, format penawaran harga, formulir detail venue acara, serta struktur data operasional pada basis data MySQL yang dikembangkan pada proyek sebelumnya.');
  out += p('3. Tinjauan Kode Sumber Sistem Berjalan:\nTinjauan difokuskan pada berkas pengontrol event (eventsController.js) untuk mengidentifikasi query SQL yang berpotensi memicu race condition.');

  out += p('Berdasarkan hasil analisis, teridentifikasi tiga kelompok aktor yang berinteraksi dengan sistem, sebagaimana disajikan pada Tabel 2.2.');
  const aktorHeaders = ['Peran / Aktor', 'Karakteristik Pengguna', 'Tugas dan Hak Akses Utama'];
  const aktorData = [
    [
      'Administrator Operasional\n(Admin FND)',
      'Staf internal kantor PT Fortuna Nusa Dream yang bertanggung jawab atas penerimaan pesanan, alokasi inventaris, dan penugasan kru.',
      '• Mengelola data master inventaris peralatan dan kru.\n• Membuat dan memproses pemesanan event baru.\n• Menyesuaikan alokasi alat dan rescheduling tanggal.\n• Melihat log audit transaksi pemesanan (booking logs).\n• Mengonfirmasi pembayaran DP dan pelunasan.'
    ],
    [
      'Klien Pemesan\n(Client / Customer)',
      'Event organizer (EO), wedding planner, perwakilan instansi, atau individu yang menyewa jasa tata cahaya panggung.',
      '• Menelusuri katalog peralatan dan paket pencahayaan.\n• Memeriksa estimasi ketersediaan pada tanggal acara.\n• Mengajukan draf pemesanan event baru.\n• Mengunggah bukti pembayaran dan melihat invoice.'
    ],
    [
      'Pimpinan / Manajemen\n(Owner / Executive)',
      'Pemilik perusahaan yang memerlukan visibilitas manajerial atas pemanfaatan aset dan laporan operasional.',
      '• Memantau dashboard utilisasi peralatan per periode.\n• Memantau laporan pendapatan dan status event berjalan.\n• Mengevaluasi kinerja penanganan konflik jadwal.'
    ]
  ];
  out += table(aktorHeaders, aktorData, [1800, 2800, 3900], { title: 'Tabel 2.2 Karakteristik Aktor dan Pengguna Sistem FND Production' });

  // 2.3 Analisis Proses Bisnis Berjalan
  out += h2('2.3 Analisis Proses Bisnis Berjalan');
  out += p('Proses bisnis pemesanan event yang saat ini berlangsung di PT Fortuna Nusa Dream digambarkan secara berurutan sebagai berikut:');
  out += p('1. Klien menghubungi staf admin PT Fortuna Nusa Dream melalui aplikasi perpesanan WhatsApp untuk menanyakan ketersediaan layanan pada tanggal acara tertentu beserta daftar kebutuhan peralatan atau paket pencahayaan.');
  out += p('2. Admin membuka buku agenda kalender fisik atau Google Sheets terpisah untuk melihat apakah sudah ada event lain yang tercatat pada tanggal tersebut.');
  out += p('3. Jika ada event lain, admin harus menghitung secara manual jumlah unit peralatan yang telah dialokasikan untuk event tersebut, lalu menguranginya dari total stok yang tercatat pada inventaris gudang.');
  out += p('4. Apabila hasil perhitungan manual menunjukkan stok masih tersedia, admin mengirimkan formulir spesifikasi venue kepada klien, merumuskan penawaran harga, dan menerbitkan invoice pembayaran uang muka (DP).');
  out += p('5. Klien melakukan transfer pembayaran dan mengirimkan bukti pembayaran via chat, kemudian admin mencatat status event sebagai "deal" pada buku catatan.');

  out += p('Kelemahan dan titik kritis proses berjalan:');
  out += p('• Keterlambatan Waktu Respons: Proses verifikasi manual memerlukan waktu antara 15 hingga 30 menit per permintaan, menghambat kecepatan layanan pelanggan.');
  out += p('• Risiko Kesalahan Manusia (Human Error): Penghitungan manual multi-alat yang melibatkan puluhan unit rentan terhadap kekeliruan pencatatan atau kelalaian mengurangi stok.');
  out += p('• Kerentanan Alokasi Ganda Tanpa Koordinasi: Ketika dua admin melayani dua klien berbeda untuk tanggal yang sama secara bersamaan, keduanya membaca sisa alat yang sama sebelum salah satunya mencatat ke buku. Hal ini menyebabkan kedua pesanan diterima secara bersamaan dan menimbulkan overbooking.');

  // 2.4 Perancangan Proses Bisnis Usulan
  out += h2('2.4 Perancangan Proses Bisnis Usulan');
  out += p('Proses bisnis usulan mengintegrasikan otomasi validasi ketersediaan inventaris berbasis tanggal langsung ke dalam siklus pemesanan berbasis web dengan penegakan transaksi atomik di tingkat basis data. Alur kerja usulan dirancang sebagai berikut:');
  out += p('1. Klien atau admin menginput tanggal pelaksanaan event, lokasi acara, dan rincian kuantitas peralatan yang dibutuhkan melalui antarmuka web sistem.');
  out += p('2. Ketika formulir disubmit, backend Express.js membuka koneksi basis data transaksi baru (BEGIN TRANSACTION).');
  out += p('3. Sistem mengurutkan ID peralatan yang diminta (ID sorting) dan mengeksekusi query SELECT ... FOR UPDATE untuk mengunci baris data peralatan tersebut secara eksklusif.');
  out += p('4. Sistem menghitung sisa stok riil yang tersedia pada tanggal acara yang bersangkutan dengan mengeksekusi query agregasi SUM(quantity) pada event-event aktif lain yang bertanggal sama.');
  out += p('5. Logika evaluasi ketersediaan dijalankan:\n   a. Jika sisa stok mencukupi untuk seluruh item yang diminta: Sistem memasukkan data event baru, mencatat rincian alokasi ke tabel event_equipment, memperbarui kolom available_stock, mencatat riwayat transaksi berstatus "success" ke tabel booking_logs, dan melakukan COMMIT. Sistem kemudian mengembalikan status HTTP 201 Created kepada pengguna.\n   b. Jika sisa stok tidak mencukupi untuk salah satu item (terjadi bentrok jadwal atau kekurangan stok): Sistem segera membatalkan seluruh operasi dengan mengeksekusi ROLLBACK, mencatat percobaan pemesanan gagal berstatus "conflict" ke tabel booking_logs, dan mengembalikan status HTTP 409 Conflict beserta pesan galat deskriptif mengenai peralatan dan sisa unit yang tersedia.');
  out += p('6. Pengguna menerima umpan balik seketika (< 1 detik). Apabila ditolak, admin atau klien dapat segera memilih peralatan alternatif atau mengganti paket tanpa risiko alokasi ganda.');

  // 2.5 Spesifikasi Kebutuhan Perangkat Lunak
  out += h2('2.5 Spesifikasi Kebutuhan Perangkat Lunak');
  out += p('Spesifikasi kebutuhan perangkat lunak disusun mengacu pada standar IEEE 830 (Software Requirements Specification / SKPL). Kebutuhan fungsional dikelompokkan ke dalam 10 kebutuhan inti yang diberi kode unik SKPL-F-01 hingga SKPL-F-10, sebagaimana disajikan pada Tabel 2.3.');

  const skplFHeaders = ['ID Kebutuhan', 'Deskripsi Kebutuhan Fungsional', 'Aktor Terlibat', 'Kriteria Penerimaan Terukur'];
  const skplFData = [
    ['SKPL-F-01', 'Otentikasi & Otorisasi Pengguna', 'Admin, Klien', 'Sistem memvalidasi email dan password, menerbitkan JWT token, dan membatasi hak akses sesuai peran (RBAC).'],
    ['SKPL-F-02', 'Pencatatan Pemesanan Event Baru', 'Admin, Klien', 'Sistem menerima input data event (nama, jenis, tanggal, lokasi, catatan) beserta daftar peralatan dan kru.'],
    ['SKPL-F-03', 'Pessimistic Locking Inventaris', 'Sistem (Backend)', 'Sistem mengunci baris inventaris yang diminta menggunakan SELECT ... FOR UPDATE di dalam transaksi.'],
    ['SKPL-F-04', 'Validasi Ketersediaan Berbasis Tanggal', 'Sistem (Backend)', 'Sistem menghitung pemakaian alat pada tanggal yang sama dan memastikan remaining_stock >= requested_quantity.'],
    ['SKPL-F-05', 'Pencegahan Deadlock (Resource Ordering)', 'Sistem (Backend)', 'Sistem mengurutkan ID peralatan secara ascending sebelum melakukan penguncian baris di basis data.'],
    ['SKPL-F-06', 'Eksekusi Atomik (Commit & Rollback)', 'Sistem (Backend)', 'Jika validasi berhasil seluruh alokasi disimpan (COMMIT); jika ada kegagalan seluruh perubahan dibatalkan (ROLLBACK).'],
    ['SKPL-F-07', 'Penolakan Konflik & Pesan Galat Informatif', 'Sistem, Pengguna', 'Sistem mengembalikan respons HTTP 409 Conflict disertai nama peralatan dan jumlah sisa unit jika stok tidak mencukupi.'],
    ['SKPL-F-08', 'Audit Trail Pencatatan Log Transaksi', 'Admin, Sistem', 'Setiap percobaan alokasi (berhasil, konflik, atau galat) dicatat secara terstruktur pada tabel booking_logs.'],
    ['SKPL-F-09', 'Pembaruan & Reschedule Event', 'Admin', 'Sistem mendukung perubahan tanggal atau alokasi alat dengan mengembalikan stok lama dan mengunci alokasi baru secara aman.'],
    ['SKPL-F-10', 'Pelepasan Alokasi saat Pembatalan / Selesai', 'Admin, Sistem', 'Event yang diubah statusnya menjadi "cancel" atau "selesai" melepaskan pemakaian alat sehingga unit dapat disewa event lain.']
  ];
  out += table(skplFHeaders, skplFData, [1500, 2600, 1600, 2800], { title: 'Tabel 2.3 Spesifikasi Kebutuhan Fungsional Perangkat Lunak (SKPL-F)' });

  out += p('Kebutuhan non-fungsional sistem (SKPL-NF) mencakup aspek performa, keandalan, keamanan, dan kompatibilitas yang disajikan pada Tabel 2.4.');
  const skplNFHeaders = ['ID Kebutuhan', 'Parameter Kualitas', 'Target / Standar Kebutuhan Non-Fungsional', 'Metode Verifikasi'];
  const skplNFData = [
    ['SKPL-NF-01', 'Integritas Data (ACID)', 'Tingkat overbooking bernilai tepat 0% pada seluruh kondisi pemesanan bersamaan.', 'Uji beban konkurensi (N=2, 5, 20, 50, 100) menggunakan Promise.all().'],
    ['SKPL-NF-02', 'Waktu Respons (Latency)', 'Waktu respons rata-rata untuk pembuatan pemesanan event <= 150 ms pada beban operasional.', 'Pencatatan waktu eksekusi performance.now() pada skrip benchmarking.'],
    ['SKPL-NF-03', 'Ketahanan Deadlock', 'Tidak terjadi deadlock (Innodb_deadlocks = 0) pada saat transaksi konkuren multi-alat diproses.', 'Pemeriksaan status InnoDB via SHOW GLOBAL STATUS LIKE Innodb_deadlocks.'],
    ['SKPL-NF-04', 'Keamanan Sistem', 'Setiap request ke endpoint mutasi diverifikasi melalui JWT Bearer Token dengan hashing bcrypt.', 'Pengujian penetrasi endpoint tanpa header otorisasi (harus 401 Unauthorized).'],
    ['SKPL-NF-05', 'Kompatibilitas Tampilan', 'Antarmuka web responsive dan dapat dioperasikan secara optimal pada desktop (1920x1080) dan tablet.', 'Uji visual antarmuka pada berbagai resolusi browser Chromium & WebKit.']
  ];
  out += table(skplNFHeaders, skplNFData, [1500, 1800, 3200, 2000], { title: 'Tabel 2.4 Spesifikasi Kebutuhan Non-Fungsional Perangkat Lunak (SKPL-NF)' });

  // 2.6 Perancangan Arsitektur Perangkat Lunak
  out += h2('2.6 Perancangan Arsitektur Perangkat Lunak');
  out += p('Sistem manajemen produksi event PT Fortuna Nusa Dream dirancang dengan arsitektur tiga lapis (3-Tier Architecture) yang memisahkan tanggung jawab antara lapisan antarmuka pengguna, lapisan logika bisnis, dan lapisan persistensi data.');
  out += p('1. Presentation Layer (Client Tier):\nLapisan antarmuka dibangun menggunakan framework Next.js 14 berbasis React dengan arsitektur App Router dan TypeScript. Lapisan ini bertanggung jawab menyajikan formulir interaktif pembuatan event, komponen kalender pemilih tanggal, seleksi inventaris dinamis dengan umpan balik visual, serta penanganan notifikasi toast (Sonner) saat menerima respons galat dari server.');
  out += p('2. Application Logic Layer (Backend Tier):\nLapisan logika bisnis dibangun menggunakan runtime Node.js v24 dengan framework Express.js. Komponen utama pada lapisan ini mencakup routing RESTful API, middleware autentikasi JWT, middleware penanganan unggahan berkas gambar referensi (Multer), serta controller terpusat (eventsController.js). Seluruh logika transaksi dan locking dienkapsulasi pada modul utilitas terpisah (bookingTransaction.js) guna menjaga prinsip keterpisahan tanggung jawab (Separation of Concerns).');
  out += p('3. Data Persistence Layer (Database Tier):\nLapisan penyimpanan data menggunakan mesin basis data relasional MySQL 8.0 Community Server dengan storage engine InnoDB. InnoDB dipilih karena mendukung properti transaksi ACID (Atomicity, Consistency, Isolation, Durability), penguncian tingkat baris (row-level locking), dan integritas kunci asing (foreign key constraints). Koneksi dari backend ke MySQL dikelola menggunakan mekanisme connection pooling (mysql2/promise) guna mengoptimalkan penggunaan sumber daya memori server.');

  // 2.7 Perancangan Interaksi dan Proses Perangkat Lunak
  out += h2('2.7 Perancangan Interaksi dan Proses Perangkat Lunak');
  out += p('Interaksi antar-komponen dalam siklus pemesanan event dimodelkan menggunakan diagram UML (Use Case Diagram, Activity Diagram, dan Sequence Diagram).');
  out += p('Sequence diagram siklus pembuatan pemesanan event dengan Pessimistic Locking memperlihatkan interaksi sekuensial berikut:\n1. Klien mengirimkan request POST /api/events dengan payload data acara dan array peralatan ke Express API.\n2. Middleware auth memeriksa validitas JWT token dan mengidentifikasi peran pengguna.\n3. eventsController memanggil fungsi createEventWithLocking(pool, params).\n4. Utilitas meminta koneksi dari pool dan mengirim query BEGIN TRANSACTION ke MySQL InnoDB.\n5. Utilitas mengeksekusi query SELECT id, name, available_stock FROM equipment WHERE id IN (...) FOR UPDATE dengan urutan ID yang telah disortir.\n6. InnoDB menerapkan exclusive row lock pada baris-baris peralatan tersebut. Transaksi konkuren lain yang membutuhkan peralatan yang sama tertahan dalam antrean lock wait.\n7. Utilitas mengeksekusi query validasi konflik tanggal untuk memeriksa total pemakaian peralatan pada tanggal yang sama.\n8. Jika total pemakaian melebihi sisa unit, sistem mengirimkan ROLLBACK ke InnoDB, mencatat log penolakan ke tabel booking_logs, melepas koneksi pool, dan mengembalikan HTTP 409 Conflict ke controller.\n9. Jika stok mencukupi, sistem mengirimkan query INSERT INTO events, INSERT INTO event_equipment, dan UPDATE equipment SET available_stock, disusul oleh perintah COMMIT ke InnoDB.\n10. Seluruh kunci baris dilepaskan, transaksi dicatat berstatus "success" ke tabel booking_logs, dan controller mengirimkan respons HTTP 201 Created.');

  // 2.8 Perancangan Basis Data
  out += h2('2.8 Perancangan Basis Data');
  out += p('Perancangan basis data didasarkan pada model data relasional ternormalisasi hingga bentuk normal ketiga (3NF) untuk menghilangkan redundansi dan anomali pembaruan. Struktur tabel utama, tipe data, kunci, dan aturan integritas dirangkum pada Tabel 2.5.');

  const dbHeaders = ['Nama Kolom', 'Tipe & Ukuran', 'Kunci / Constraint', 'Fungsi & Aturan Integritas'];
  const dbData = [
    ['Tabel: equipment', '', '', 'Menyimpan master data inventaris peralatan tata cahaya.'],
    ['id', 'INT', 'PRIMARY KEY, AUTO_INCREMENT', 'Identifikasi unik peralatan.'],
    ['name', 'VARCHAR(140)', 'NOT NULL, INDEX', 'Nama model peralatan (mis. Moving Beam 230).'],
    ['category', 'VARCHAR(80)', 'NULL', 'Kategori peralatan (Moving Head, Parlet, Efek).'],
    ['total_stock', 'INT', 'NOT NULL, CHECK (>=0)', 'Total kuantitas fisik yang dimiliki perusahaan.'],
    ['available_stock', 'INT', 'NOT NULL, CHECK (>=0)', 'Stok yang belum dialokasikan secara permanen.'],
    ['Tabel: events', '', '', 'Menyimpan data induk pelaksanaan acara.'],
    ['id', 'INT', 'PRIMARY KEY, AUTO_INCREMENT', 'Identifikasi unik event pemesanan.'],
    ['name', 'VARCHAR(180)', 'NOT NULL', 'Nama acara (mis. Wedding Rizky & Sarah).'],
    ['event_date', 'DATE', 'NOT NULL, INDEX', 'Tanggal pelaksanaan acara (kunci validasi waktu).'],
    ['client_id', 'INT', 'FOREIGN KEY -> users(id)', 'Klien pemilik/pemesan event.'],
    ['status', 'ENUM', 'NOT NULL, DEFAULT pending', 'pending, survey, deal, running, selesai, cancel.'],
    ['total_amount', 'DECIMAL(10,2)', 'NOT NULL, DEFAULT 0', 'Total nilai kontrak penyewaan.'],
    ['Tabel: event_equipment', '', '', 'Tabel relasi (junction) alokasi peralatan ke event.'],
    ['id', 'INT', 'PRIMARY KEY, AUTO_INCREMENT', 'Identifikasi unik baris alokasi.'],
    ['event_id', 'INT', 'FOREIGN KEY -> events(id) CASCADE', 'Rujukan ke event induk.'],
    ['equipment_id', 'INT', 'FOREIGN KEY -> equipment(id) CASCADE', 'Rujukan ke peralatan yang dialokasikan.'],
    ['quantity', 'INT', 'NOT NULL, CHECK (>0)', 'Jumlah unit yang dialokasikan ke event ini.'],
    ['Tabel: booking_logs', '', '', 'Tabel audit trail pencatatan riwayat transaksi alokasi.'],
    ['id', 'BIGINT', 'PRIMARY KEY, AUTO_INCREMENT', 'Identifikasi unik log.'],
    ['event_id', 'INT', 'NULL, FOREIGN KEY -> events(id)', 'Rujukan event (NULL jika transaksi ditolak).'],
    ['user_id', 'INT', 'FOREIGN KEY -> users(id)', 'Pengguna yang mengeksekusi aksi.'],
    ['action', 'ENUM', 'NOT NULL (create, update)', 'Aksi pemesanan baru atau pembaruan.'],
    ['result', 'ENUM', 'NOT NULL (success, conflict, error)', 'Status akhir transaksi alokasi.'],
    ['conflict_type', 'VARCHAR(80)', 'NULL', 'Kode galat konflik (mis. INSUFFICIENT_STOCK).'],
    ['error_message', 'TEXT', 'NULL', 'Pesan penjelasan kegagalan transaksi.']
  ];
  out += table(dbHeaders, dbData, [2000, 2000, 2500, 2500], { title: 'Tabel 2.5 Struktur Kamus Data Tabel Basis Data Relasional MySQL' });

  // 2.9 Perancangan Algoritma dan Logika Inti
  out += h2('2.9 Perancangan Algoritma dan Logika Inti');
  out += p('Algoritma inti validasi ketersediaan inventaris berbasis tanggal dengan Pessimistic Locking dirancang untuk menyelesaikan masalah Time-Of-Check to Time-Of-Use (TOCTOU). Formalisasi pseudocode disajikan pada Listing 2.1.');

  const pseudocodeContent = `ALGORITMA createEventWithLocking(pool, params):
  INPUT:
    clientId       : Integer
    name, eventDate: String
    equipmentList  : Array of { equipmentId, quantity }
  OUTPUT:
    { success: Boolean, eventId: Integer, error: String, type: String }

  LANGKAH-LANGKAH:
  1. connection = AWAIT pool.getConnection()
  2. TRY:
  3.    AWAIT connection.beginTransaction()
  4.
  5.    // DEADLOCK AVOIDANCE: Urutkan ID peralatan secara ascending
  6.    sortedIds = extractUnique(equipmentList.equipmentId).sortAscending()
  7.
  8.    // PESSIMISTIC LOCKING: Kunci baris master inventaris
  9.    IF length(sortedIds) > 0 THEN:
  10.      AWAIT connection.query(
  11.        "SELECT id, name, available_stock FROM equipment WHERE id IN (?) FOR UPDATE",
  12.        [sortedIds]
  13.      )
  14.   ENDIF
  15.
  16.   // VALIDASI 1: Cek stok fisik dasar
  17.   FOR EACH item IN equipmentList DO:
  18.      row = AWAIT connection.query("SELECT available_stock FROM equipment WHERE id = ?", [item.equipmentId])
  19.      IF row.available_stock < item.quantity THEN:
  20.         AWAIT connection.rollback()
  21.         RETURN { success: FALSE, type: "INSUFFICIENT_STOCK", error: "Stok tidak mencukupi" }
  22.      ENDIF
  23.   ENDFOR
  24.
  25.   // VALIDASI 2: Cek konflik jadwal bentrok tanggal pada event aktif
  26.   FOR EACH item IN equipmentList DO:
  27.      conflict = AWAIT connection.query(
  28.         "SELECT SUM(ee.quantity) AS booked, eq.available_stock " +
  29.         "FROM event_equipment ee " +
  30.         "JOIN events e ON ee.event_id = e.id " +
  31.         "JOIN equipment eq ON ee.equipment_id = eq.id " +
  32.         "WHERE ee.equipment_id = ? AND e.event_date = ? AND e.status NOT IN ('cancel','selesai')",
  33.         [item.equipmentId, eventDate]
  34.      )
  35.      remaining = conflict.available_stock - conflict.booked
  36.      IF remaining < item.quantity THEN:
  37.         AWAIT connection.rollback()
  38.         RETURN { success: FALSE, type: "EQUIPMENT_SCHEDULE_CONFLICT", error: "Konflik jadwal pada tanggal acara" }
  39.      ENDIF
  40.   ENDFOR
  41.
  42.   // SIMPAN DATA ATOMIK
  43.   resEvent = AWAIT connection.query("INSERT INTO events (...) VALUES (...)")
  44.   eventId = resEvent.insertId
  45.   FOR EACH item IN equipmentList DO:
  46.      AWAIT connection.query("INSERT INTO event_equipment (event_id, equipment_id, quantity) VALUES (?,?,?)", [eventId, item.equipmentId, item.quantity])
  47.      AWAIT connection.query("UPDATE equipment SET available_stock = GREATEST(available_stock - ?, 0) WHERE id = ?", [item.quantity, item.equipmentId])
  48.   ENDFOR
  49.
  50.   AWAIT connection.commit()
  51.   RETURN { success: TRUE, eventId: eventId }
  52.
  53. CATCH Exception e:
  54.   AWAIT connection.rollback()
  55.   THROW e
  56. FINALLY:
  57.   connection.release()`;

  out += codeBlock(pseudocodeContent, 'Listing 2.1 Pseudocode Validasi Ketersediaan Berbasis Tanggal dengan Pessimistic Locking');

  // 2.10 Perancangan Navigasi dan Antarmuka Pengguna
  out += h2('2.10 Perancangan Navigasi dan Antarmuka Pengguna');
  out += p('Struktur navigasi portal admin dirancang berbasis menu vertikal pada panel samping (sidebar navigation). Form pembuatan event baru (New Event Page) dirancang dengan memprioritaskan kemudahan pengisian dan kejelasan umpan balik ketersediaan. Pengguna memilih tanggal acara melalui komponen date-picker, yang secara otomatis memicu pembaruan filter ketersediaan inventaris di bawahnya.');
  out += p('Komponen pemilih peralatan (Equipment Picker) menampilkan daftar alat lengkap dengan foto, spesifikasi daya listrik, dan badge kuantitas stok yang tersedia. Apabila pengguna memasukkan kuantitas melebihi stok yang diizinkan atau apabila backend menolak permintaan karena terjadi bentrok jadwal dengan transaksi paralel, antarmuka segera menampilkan komponen Toast Notifikasi galat berwarna merah dengan teks peringatan deskriptif (misalnya: "Konflik Jadwal: Moving Beam 230 sudah digunakan di event lain pada tanggal yang sama").');

  // 2.11 Perancangan Luaran Perangkat Lunak
  out += h2('2.11 Perancangan Luaran Perangkat Lunak');
  out += p('Luaran utama perangkat lunak bagi pengguna mencakup dua artefak utama:');
  out += p('1. Respons RESTful API Terstandarisasi:\nBackend mengembalikan struktur JSON terstandarisasi. Untuk transaksi sukses: { "success": true, "data": { "eventId": 142 }, "message": "Event berhasil dibuat" } dengan status HTTP 201 Created. Untuk transaksi konflik: { "success": false, "type": "EQUIPMENT_SCHEDULE_CONFLICT", "error": "Konflik Jadwal Peralatan: Moving Beam 230 sudah digunakan di event Konser Musik pada tanggal 2026-12-15. Sisa unit: 2." } dengan status HTTP 409 Conflict.');
  out += p('2. Berkas Manifest Peminjaman Peralatan (Equipment Manifest Sheet):\nDokumen rekapitulasi inventaris terformat yang dapat diunduh dalam format PDF oleh tim logistik gudang sebelum keberangkatan armada ke lokasi acara.');

  // 2.12 Perancangan Integrasi Keamanan dan Penanganan Kegagalan
  out += h2('2.12 Perancangan Integrasi Keamanan dan Penanganan Kegagalan');
  out += p('Keamanan sistem diterapkan secara berlapis: seluruh lalu lintas pertukaran data dilindungi protokol HTTPS, kata sandi dienkripsi menggunakan algoritma bcrypt (salt rounds = 10), dan setiap permintaan API diverifikasi melalui JSON Web Token (JWT) yang disematkan pada Authorization header. Otorisasi berbasis peran (RBAC) membatasi bahwa operasi mutasi inventaris hanya dapat dieksekusi oleh pengguna berstatus admin.');
  out += p('Strategi penanganan kegagalan (Failure Handling) dirancang dengan prinsip Fail-Safe:');
  out += p('• Penanganan Galat Transaksional: Setiap kegagalan kueri atau pengecualian aplikasi di dalam blok try-catch secara otomatis memicu connection.rollback() untuk menjamin tidak ada data parsial atau stok yatim (orphaned stock) yang tertinggal di basis data.');
  out += p('• Pelepasan Koneksi Bersih: Blok finally selalu memanggil connection.release() untuk mengembalikan koneksi ke pool, mencegah terjadinya connection leak yang dapat melumpuhkan server.');
  out += p('• Timeout Transaksi: Konfigurasi innodb_lock_wait_timeout disetel sebesar 5 detik. Jika transaksi menunggu kunci lebih dari 5 detik, InnoDB secara otomatis membatalkan kueri dan melempar galat ER_LOCK_WAIT_TIMEOUT.');

  // 2.13 Rencana Pengujian dan Keterlacakan Rancangan
  out += h2('2.13 Rencana Pengujian dan Keterlacakan Rancangan');
  out += p('Untuk menjamin seluruh kebutuhan yang didefinisikan pada dokumen SKPL terwujud secara presisi dan dapat diuji, disusun Matriks Keterlacakan Rancangan (Traceability Matrix) yang memetakan ID Kebutuhan SKPL ke modul perancangan teknis dan rencana kasus uji, sebagaimana disajikan pada Tabel 2.6.');

  const traceHeaders = ['ID Kebutuhan', 'Rancangan Terkait (Diagram / Modul)', 'Komponen Implementasi', 'ID Kasus Uji'];
  const traceData = [
    ['SKPL-F-01', 'Arsitektur Lapisan Keamanan, Tabel users', 'middlewares/auth.js, authController.js', 'U-01'],
    ['SKPL-F-02', 'Use Case Pembuatan Event, Form UI Next.js', 'app/admin/events/new, eventsController.js', 'U-02'],
    ['SKPL-F-03', 'Sequence Diagram Alur Booking, InnoDB Locking', 'bookingTransaction.js (SELECT FOR UPDATE)', 'U-03, U-09'],
    ['SKPL-F-04', 'Pseudocode Validasi Ketersediaan Tanggal', 'bookingTransaction.js (Conflict Aggregation)', 'U-04, U-10'],
    ['SKPL-F-05', 'Algoritma Deadlock Avoidance (Resource Ordering)', 'bookingTransaction.js (sortedIds)', 'U-05, U-11'],
    ['SKPL-F-06', 'Mekanisme Transaksi ACID (Commit & Rollback)', 'bookingTransaction.js (beginTransaction)', 'U-06'],
    ['SKPL-F-07', 'Desain Luaran Respons REST API HTTP 409', 'eventsController.js, Toast Sonner', 'U-07'],
    ['SKPL-F-08', 'Perancangan Skema Tabel booking_logs', 'bookingTransaction.js (writeBookingLog)', 'U-08'],
    ['SKPL-F-09', 'Alur Reschedule dan Pembaruan Alokasi Event', 'bookingTransaction.js (updateEventWithLocking)', 'U-12'],
    ['SKPL-NF-01', 'Pencegahan Overbooking (Integritas ACID 0%)', 'MySQL InnoDB Engine + Locking', 'U-09 (Stress Test)'],
    ['SKPL-NF-02', 'Latensi Waktu Respons Rata-rata <= 150 ms', 'benchmark-locking.js', 'U-10 (Latency)'],
    ['SKPL-NF-03', 'Pencegahan Deadlock (Deadlocks Count = 0)', 'benchmark-locking.js, InnoDB Status', 'U-11 (Deadlock)']
  ];
  out += table(traceHeaders, traceData, [1400, 2800, 3100, 1200], { title: 'Tabel 2.6 Matriks Keterlacakan Rancangan ke Kasus Pengujian' });

  return out;
}

module.exports = { getBab2 };

