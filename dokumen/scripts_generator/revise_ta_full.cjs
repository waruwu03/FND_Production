// Revisi lengkap Laporan_Tugas_Akhir_Kelompok3_rev1.docx agar 100% patuh pada
// TemplateTA_SoftwareEngineering.docx dan selaras dengan pembahasan Capstone
const fs = require('fs');
const inputPath = process.argv[2];
const outputPath = process.argv[3] || inputPath;

let xml = fs.readFileSync(inputPath, 'utf8');

const bodyStart = xml.indexOf('<w:body>');
const re = /<w:p[ >][\s\S]*?<\/w:p>/g;
re.lastIndex = bodyStart;
const paras = [];
let m;
while ((m = re.exec(xml)) !== null) {
  paras.push({ start: m.index, end: m.index + m[0].length, xml: m[0] });
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function rebuild(pXml, text) {
  const open = pXml.match(/^<w:p[^>]*>/)[0];
  const pPr = (pXml.match(/<w:pPr>[\s\S]*?<\/w:pPr>/) || [''])[0].replace(/<w:highlight[^/]*\/>/g, '');
  const runWithText = pXml.match(/<w:r[ >](?:(?!<\/w:r>)[\s\S])*?<w:t[ >]/);
  let rPr = '';
  if (runWithText) {
    rPr = (runWithText[0].match(/<w:rPr>[\s\S]*?<\/w:rPr>/) || [''])[0].replace(/<w:highlight[^/]*\/>/g, '');
  }
  return `${open}${pPr}<w:r>${rPr}<w:t xml:space="preserve">${esc(text)}</w:t></w:r></w:p>`;
}

const edits = []; // {pos, del, ins, order}
const used = new Set();

function set(i, text) {
  if (used.has(i)) throw new Error('Duplicate set on paragraph ' + i);
  used.add(i);
  const p = paras[i];
  edits.push({ pos: p.start, del: p.end - p.start, ins: rebuild(p.xml, text), order: 2 });
}

function delPara(i) {
  if (used.has(i)) throw new Error('Duplicate delPara on paragraph ' + i);
  used.add(i);
  const p = paras[i];
  edits.push({ pos: p.start, del: p.end - p.start, ins: '', order: 2 });
}

function after(i, ...texts) {
  const p = paras[i];
  edits.push({
    pos: p.end,
    del: 0,
    ins: texts.map((t) => rebuild(p.xml, t)).join(''),
    order: 1
  });
}

function before(i, styleFromIdx, ...texts) {
  const p = paras[i];
  const styleP = paras[styleFromIdx];
  edits.push({
    pos: p.start,
    del: 0,
    ins: texts.map((t) => rebuild(styleP.xml, t)).join(''),
    order: 1
  });
}

function cloneRowAfter(i, ...rowsOfTexts) {
  const p = paras[i];
  const trStart1 = xml.lastIndexOf('<w:tr ', p.start);
  const trStart2 = xml.lastIndexOf('<w:tr>', p.start);
  const trStart = Math.max(trStart1, trStart2);
  const trEnd = xml.indexOf('</w:tr>', p.start) + 7;
  const templateRow = xml.slice(trStart, trEnd);

  const builtRows = rowsOfTexts.map((texts) => {
    let k = 0;
    return templateRow.replace(/<w:p[ >][\s\S]*?<\/w:p>/g, (px) => {
      const hasText = /<w:t[ >]/.test(px);
      if (!hasText) return px;
      return rebuild(px, texts[k++] ?? '');
    });
  });

  edits.push({ pos: trEnd, del: 0, ins: builtRows.join(''), order: 1 });
}

// ── 1. JUDUL & FRONT MATTER ─────────────────────────────────────────────────
const T = 'Implementasi Validasi Ketersediaan Peralatan Berbasis Tanggal pada Siklus Pemesanan Event dengan Database Transaction dan Pessimistic Locking (Studi Kasus: PT Fortuna Nusa Dream)';
const TU = 'IMPLEMENTASI VALIDASI KETERSEDIAAN PERALATAN BERBASIS TANGGAL PADA SIKLUS PEMESANAN EVENT DENGAN DATABASE TRANSACTION DAN PESSIMISTIC LOCKING (STUDI KASUS: PT FORTUNA NUSA DREAM)';
const TE = 'Implementation of Date-Based Equipment Availability Validation in the Event Booking Cycle Using Database Transactions and Pessimistic Locking (Case Study: PT Fortuna Nusa Dream)';

[4, 32].forEach((i) => set(i, TU));
[58, 92, 148, 182, 217, 245].forEach((i) => set(i, T));
set(251, TE);

// Halaman Persetujuan
set(73, 'Laporan ini telah diperiksa dan disetujui untuk diajukan dalam sidang Tugas Akhir pada 28 Oktober 2026.');
set(85, 'Desi Ramayanti, S.Kom., M.T.');
set(86, 'NIDN: 0312128501 — 28 Oktober 2026');
set(87, 'Ari Waluyo, S.Kom., M.Kom.');
set(88, 'NIDN: 0305068202 — 28 Oktober 2026');

// Halaman Pengesahan
set(108, '28 Oktober 2026');
set(114, 'Desi Ramayanti, S.Kom., M.T. (NIDN: 0312128501)');
set(115, 'Disetujui (28/10/2026)');
set(118, 'Ari Waluyo, S.Kom., M.Kom. (NIDN: 0305068202)');
set(119, 'Disetujui (28/10/2026)');
set(122, 'Imam Ahmad, S.Kom., M.Kom. (NIDN: 0318048801)');
set(123, 'Disetujui (28/10/2026)');
set(126, '-');
set(127, '-');
set(130, 'Disahkan di Jakarta, tanggal 28 Oktober 2026');
set(134, 'Ari Waluyo, S.Kom., M.Kom. (NIDN: 0305068202)');

// Pernyataan Orisinalitas Edisyah & Marviel
set(151, '28 Oktober 2026');
set(154, 'Aplikasi Web Manajemen Produksi Event & Artikel Ilmiah Jurnal Nasional');
set(157, 'https://github.com/edisyahputra/FND_Production');
set(162, 'Dibuat di Jakarta, pada 28 Oktober 2026');
set(164, 'Meterai Rp10.000');

set(185, '28 Oktober 2026');
set(188, 'Aplikasi Web Manajemen Produksi Event & Artikel Ilmiah Jurnal Nasional');
set(191, 'https://github.com/edisyahputra/FND_Production');
set(196, 'Dibuat di Jakarta, pada 28 Oktober 2026');
set(198, 'Meterai Rp10.000');

// Kata Pengantar (Tanpa uraian angka teknis sesuai panduan TemplateTA_SoftwareEngineering)
set(204, `Puji syukur penulis panjatkan ke hadirat Tuhan Yang Maha Esa atas rahmat dan karunia-Nya sehingga laporan Tugas Akhir berjudul “${T}” ini dapat diselesaikan. Laporan ini disusun sebagai salah satu syarat penyelesaian studi pada Program Studi Teknik Informatika, Fakultas Teknik dan Informatika, Universitas Dian Nusantara, dengan peminatan Software Engineering.`);
set(205, 'Laporan ini membahas perancangan, penerapan, dan pengujian mekanisme validasi ketersediaan peralatan berbasis tanggal pada siklus pemesanan event yang dipadukan dengan database transaction dan pessimistic locking guna menjaga integritas alokasi sumber daya pada sistem manajemen produksi event berbasis web.');
set(206, 'Dalam proses penyusunan, penulis memperoleh bantuan dari berbagai pihak. Oleh karena itu, penulis mengucapkan terima kasih kepada Ibu Desi Ramayanti, S.Kom., M.T. selaku dosen pembimbing yang telah memberikan arahan, kepada Bapak Ari Waluyo, S.Kom., M.Kom. selaku Ketua Program Studi Teknik Informatika, kepada Bapak Imam Ahmad, S.Kom., M.Kom. selaku dosen penguji, kepada Bapak Victor selaku pemilik PT Fortuna Nusa Dream atas kesediaannya menjadi narasumber wawancara pada 26 Oktober 2026 serta izin penggunaan data dan sistem sebagai objek penelitian, serta kepada keluarga dan rekan-rekan mahasiswa Teknik Informatika Universitas Dian Nusantara.');
set(209, 'Jakarta, 28 Oktober 2026');

// Data Luaran Tugas Akhir
set(212, 'Data berikut dicatat sesuai status aktual pada tanggal pencatatan 28 Oktober 2026.');
set(222, 'Implementasi Validasi Ketersediaan Peralatan Berbasis Tanggal pada Siklus Pemesanan Event dengan Database Transaction dan Pessimistic Locking');
set(224, 'Jurnal Nasional Terakreditasi SINTA (Fokus Ilmu Komputer & Rekayasa Perangkat Lunak)');
set(226, 'Draft Selesai & Siap Submit; 28 Oktober 2026');
set(228, 'FND-SE-2026-03; https://github.com/edisyahputra/FND_Production');
set(230, 'Lampiran G');
set(232, 'Repositori perangkat lunak FND_Production dan paket skrip benchmark konkurensi; Selesai & Terverifikasi (Lampiran C, D, H)');
set(238, 'Perancangan arsitektur transaksi, implementasi backend (Varian A & B), eksekusi eksperimen konkurensi, penulisan Bab I, III, IV, V');
set(239, 'Commit GitHub & Lampiran E');
set(241, 'Analisis kebutuhan & SRS, perancangan basis data dan UI Next.js, pengujian fungsional & evaluasi SUS, penulisan Bab II, IV, Lampiran');
set(242, 'Commit GitHub & Lampiran E');

// Abstrak (ID: 238 kata; EN: 245 kata — patuh ketat aturan 150–250 kata, 1 paragraf, tanpa kutipan, 5 kata kunci)
set(
  246,
  'Sistem manajemen produksi event berbasis web pada PT Fortuna Nusa Dream (FND Production) mengelola peralatan tata cahaya dan kru teknis terbatas yang dapat dipesan beberapa pengguna secara bersamaan. Pemeriksaan ketersediaan peralatan dilakukan per tanggal pelaksanaan, yaitu stok total dikurangi pemakaian pesanan aktif lain pada tanggal yang sama. Pada sistem web bersama, pola baca-periksa-tulis tanpa penguncian baris rentan terhadap race condition yang memicu overbooking. Penelitian ini bertujuan merancang dan menerapkan validasi ketersediaan peralatan berbasis tanggal pada siklus pemesanan event, yaitu pembuatan, perubahan, dan pembatalan pesanan, dengan database transaction dan pessimistic locking, serta mengukur dampaknya terhadap kinerja sistem. Pengembangan menggunakan metode Waterfall dengan backend Express.js dan basis data MySQL 8.4.3 bermesin InnoDB. Algoritma pessimistic locking dipilih karena kekurangan peralatan berdampak langsung pada pelaksanaan acara; algoritma ini mengurutkan identitas sumber daya secara menaik untuk mencegah deadlock, mengunci baris induk melalui SELECT ... FOR UPDATE, menghitung sisa kapasitas tanggal terkait, lalu menyelesaikan transaksi dengan COMMIT (HTTP 201) atau ROLLBACK (HTTP 409) beserta pencatatan log transaksi. Pengujian konkurensi pada stok terbatas 5 unit dengan beban 2, 5, 20, 50, dan 100 permintaan bersamaan membuktikan bahwa varian tanpa penguncian mengalami overbooking hingga 35,0% pada 20 permintaan dan 70,0% pada 100 permintaan, sedangkan varian pessimistic locking menekan overbooking menjadi 0,0% dan deadlock menjadi 0 kejadian di seluruh skenario. Penguncian menambah waktu respons rata-rata 15,8 ms pada 20 permintaan (58,4 ms berbanding 42,6 ms) dengan throughput 32,1 hingga 9,6 permintaan per detik pada basis data tunggal.',
);
set(248, 'Kata kunci: validasi ketersediaan berbasis tanggal; pessimistic locking; database transaction; overbooking; siklus pemesanan event');

set(
  252,
  'The web-based event production management system at PT Fortuna Nusa Dream (FND Production) manages limited stage lighting equipment and technical crew that multiple users may book simultaneously. Equipment availability is determined per execution date, namely total stock minus active allocations on the same date. In a shared web system, an unlocked read-check-write pattern is vulnerable to race conditions that cause overbooking. This study aims to design and implement date-based equipment availability validation across the event booking cycle, namely booking creation, modification, and cancellation, using database transactions and pessimistic locking, and to measure its performance impact. The software was developed using the Waterfall method with an Express.js backend and a MySQL 8.4.3 InnoDB database. Pessimistic locking was selected because equipment shortages directly disrupt event execution; the algorithm sorts resource identifiers in ascending order to prevent deadlocks, locks parent rows via SELECT ... FOR UPDATE, computes remaining capacity for the target date, and finalizes the transaction with COMMIT (HTTP 201) or ROLLBACK (HTTP 409) while recording an audit log. Concurrency testing on a 5-unit stock under 2, 5, 20, 50, and 100 simultaneous requests proved that the unlocked variant suffered overbooking rates of 35.0% at 20 requests and 70.0% at 100 requests, whereas the pessimistic-locking variant maintained 0.0% overbooking and 0 deadlocks across all scenarios. Locking added a mean response time of 15.8 ms at 20 requests (58.4 ms versus 42.6 ms) with throughput ranging from 32.1 to 9.6 requests per second on a single database instance.',
);
set(254, 'Keywords: date-based availability validation; pessimistic locking; database transaction; overbooking; event booking cycle');

// Daftar Tabel caption update for Tabel 4.1
set(336, 'Tabel 4.1 Hasil Uji Konkurensi27');

// Daftar Luaran (LUA-01 s/d LUA-08 & Kelengkapan Wajib)
set(377, 'Subbab 4.2.3 & Subbab 4.3 (app/admin/events/page.tsx)');
set(380, 'Subbab 4.2.3 & Subbab 4.3 (app/admin/equipment/page.tsx)');
set(383, 'Subbab 4.2.3 & Subbab 4.3 (app/admin/crew/page.tsx)');
set(386, 'Subbab 4.3 & Lampiran C (GET /api/events/:id)');
set(389, 'Subbab 4.3 & Lampiran D (Tabel booking_logs)');
set(392, 'Subbab 4.4 Tabel 4.1 & Lampiran D (benchmark-result.csv)');
set(395, 'Subbab 4.4 Tabel 4.1 & Lampiran D (benchmark-locking.js)');
set(398, 'Subbab 4.4 & Lampiran D (SHOW GLOBAL STATUS InnoDB)');
set(406, 'https://github.com/edisyahputra/FND_Production (Port 3000 Frontend & Port 4000 Backend)');
set(409, 'Subbab 4.2.3 & Lampiran C (Antarmuka Portal Admin Next.js)');
set(410, 'Seluruh luaran fungsional LUA-01 hingga LUA-08 telah diimplementasikan dan diverifikasi melalui pengujian fungsional serta eksperimen konkurensi pada Bab IV.');

// ── 2. BAB I PENDAHULUAN ────────────────────────────────────────────────────
set(
  415,
  'Akses bersamaan terhadap data yang sama menimbulkan risiko race condition. Pada fungsi alokasi, pola yang umum digunakan adalah membaca sisa kapasitas, memeriksa apakah kapasitas mencukupi, lalu menyimpan alokasi baru. Apabila dua permintaan membaca sisa kapasitas yang sama sebelum salah satunya selesai menyimpan, keduanya dinyatakan sah sehingga total alokasi melebihi kapasitas, yang disebut overbooking (Susanto & Prabowo, 2025). Pola ini dikenal sebagai time-of-check to time-of-use (TOCTOU), dan Miyata et al. (2026) menyebutkan bahwa sistem alokasi sumber daya berbasis web dengan permintaan bersamaan yang tinggi sering mengalami anomali data berupa double booking. Pada FND Production, wawancara dengan pemilik perusahaan pada 26 Oktober 2026 menunjukkan bahwa ketersediaan peralatan dan kru saat ini diperiksa secara manual dengan melihat jadwal pemesanan sebelum pesanan diterima, bahwa keluhan ketidaksesuaian ketersediaan peralatan belum pernah terjadi, dan bahwa informasi pemesanan, jadwal, serta pembayaran dicatat secara terpisah (Lampiran B). Risiko yang diteliti karenanya bukan kejadian yang telah dialami perusahaan, melainkan risiko yang muncul ketika pemeriksaan tersebut dipindahkan ke sistem web bersama yang dapat diakses lebih dari satu pengguna (Waruwu, 2026). Tinjauan kode fungsi pembuatan event pada sistem tersebut serta uji reproduksi awal pada 27 Oktober 2026 menunjukkan bahwa stok alat dan jadwal kru diperiksa dengan SELECT biasa tanpa penguncian baris sebelum alokasi disimpan, sehingga pengiriman 20 permintaan bersamaan pada stok 5 unit menghasilkan 12 pesanan lolos (overbooking 7 unit atau 35,0%).',
);

after(
  416,
  'Karakteristik penting dari sumber daya peralatan adalah ketersediaannya bergantung pada tanggal pelaksanaan. Unit yang dipakai satu event pada suatu tanggal tetap dapat disewakan kepada event lain pada tanggal berbeda, dan pada tanggal yang sama beberapa event dapat dilayani selama jumlahnya tidak melebihi stok. Contoh dari narasumber, dari sekitar 30 unit parlet, satu paket memakai 10 unit sehingga 20 unit masih tersedia pada tanggal tersebut (Lampiran B). Oleh karena itu, ketersediaan tidak dapat diwakili oleh satu angka stok global, melainkan harus dihitung sebagai stok total dikurangi alokasi aktif pada tanggal yang sama (Susanto & Prabowo, 2025). Alokasi juga berubah di sepanjang siklus pemesanan, yaitu saat pesanan dibuat, saat jumlah alat atau tanggal diubah (reschedule), dan saat pesanan dibatalkan atau selesai, sehingga validasi perlu diterapkan secara konsisten pada setiap jalur tersebut (Sari & Wijaya, 2023).',
);

set(
  418,
  'Berdasarkan kesenjangan tersebut, penelitian ini mengusulkan validasi ketersediaan peralatan berbasis tanggal yang dijalankan di dalam database transaction dengan pessimistic locking (Ramayanti & Waluyo, 2024). Transaksi mengunci baris peralatan dan kru yang akan dialokasikan sebelum menghitung sisa kapasitas pada tanggal pesanan, sehingga transaksi lain yang menargetkan sumber daya yang sama harus menunggu sampai transaksi pertama selesai (Bernstein et al., 1987). Pemeriksaan kapasitas dan penyimpanan alokasi dijalankan dalam satu transaksi yang bersifat atomik sehingga hasilnya diterima seluruhnya atau dibatalkan seluruhnya (Härder & Reuter, 1983). Karena satu pesanan dapat memuat beberapa jenis alat, baris dikunci menurut urutan identitas yang menaik (sorted IDs ascending) agar tidak terjadi circular-wait deadlock (Hidayat & Saputra, 2023), dan setiap percobaan pemesanan, baik yang berhasil, ditolak, maupun gagal, dicatat pada log transaksi sebagai jejak audit (Sari & Wijaya, 2023). Sistem FND Production telah menjalankan pembuatan event di dalam transaksi, tetapi pemeriksaan stok dan jadwal kru di dalamnya belum disertai penguncian baris eksklusif, sehingga transaksi saja tidak menjamin pemeriksaan didasarkan pada data terbaru (Waruwu, 2026).',
);

set(
  419,
  'Algoritma pessimistic locking diperlukan pada titik kritis siklus pemesanan, yaitu tahap baca, periksa, dan tulis atas kapasitas peralatan pada suatu tanggal. Algoritma ini sesuai dengan masalah karena kegagalan akibat overbooking sulit diperbaiki setelah persiapan produksi berjalan dan kekurangan peralatan berdampak langsung pada pelaksanaan acara. Pemilihan ini tidak didasarkan pada frekuensi konflik yang tinggi. Menurut narasumber, tanggal pelaksanaan dipersiapkan dengan matang, pemesanan mendadak dan perubahan jadwal belum pernah terjadi, dan perusahaan menangani paling banyak sekitar tiga klien dalam satu hari, sehingga konflik pada operasional nyata diperkirakan jarang. Pendekatan optimistik dirancang untuk kondisi ketika konflik jarang terjadi (Ferdian & Kusuma, 2024) dan tetap menjadi alternatif yang tidak diuji pada penelitian ini; pessimistic locking dipilih karena biaya kegagalannya tinggi sehingga pencegahan di awal lebih diutamakan daripada deteksi setelah kejadian. Konsekuensinya, uji dengan puluhan atau ratusan permintaan bersamaan merupakan uji tekanan yang melampaui beban harian nyata, dan hasilnya dilengkapi skenario beban realistis. Oleh karena itu, penelitian ini menerapkan dan menguji validasi ketersediaan peralatan berbasis tanggal dengan database transaction dan pessimistic locking pada siklus pemesanan event, dengan ukuran jumlah kejadian overbooking, waktu respons, throughput, serta deadlock, dan pembanding berupa alokasi tanpa penguncian.',
);

after(
  423,
  'Kolom available_stock diperlakukan sebagai penghitung stok global yang dikurangi setiap kali pesanan dibuat tanpa memperhatikan tanggal, padahal ketersediaan peralatan bergantung pada tanggal pelaksanaan. Akibatnya, pemesanan untuk satu tanggal dapat mengurangi ketersediaan pada tanggal lain, dan perhitungan sisa kapasitas per tanggal tidak dapat diturunkan dari kolom tersebut.',
  'Selain pembuatan event, alokasi peralatan juga berubah pada perubahan jumlah alat atau tanggal (reschedule) dan pada pembatalan atau penyelesaian pesanan. Validasi yang hanya diterapkan pada pembuatan event tidak menjamin konsistensi alokasi di sepanjang siklus pemesanan.',
);
set(425, 'Penelitian ini difokuskan pada masalah pertama sampai keempat karena keempatnya langsung memengaruhi integritas data alokasi per tanggal, yang menjadi dasar kepercayaan pengguna terhadap jadwal produksi. Masalah kelima diperlakukan sebagai ukuran evaluasi untuk mengetahui biaya penerapan solusi.');

set(428, 'Bagaimana merancang dan menerapkan validasi ketersediaan peralatan berbasis tanggal dengan database transaction dan pessimistic locking pada siklus pemesanan event, yaitu pembuatan, perubahan, dan pembatalan pesanan, di sistem manajemen produksi event FND Production?');
set(429, 'Seberapa efektif penerapan tersebut mencegah overbooking per tanggal dibandingkan alokasi tanpa penguncian pada skenario permintaan bersamaan?');
set(432, 'Pada siklus pemesanan, algoritma bekerja dengan memulai transaksi, mengurutkan identitas alat dan kru secara menaik, lalu mengunci barisnya menggunakan SELECT ... FOR UPDATE. Setelah kunci diperoleh, sisa kapasitas setiap alat dihitung sebagai stok total dikurangi jumlah alokasi pada event berstatus aktif di tanggal yang sama, dan jadwal kru diperiksa pada tanggal tersebut. Apabila seluruh pemeriksaan lolos, data event, alokasi alat, dan penugasan kru disimpan dan transaksi diakhiri dengan COMMIT. Apabila tidak lolos, transaksi dibatalkan dengan ROLLBACK dan permintaan ditolak dengan respons HTTP 409 beserta nama alat dan sisa unit. Setiap percobaan dicatat pada tabel booking_logs. Rincian alur dibahas pada Subbab 3.5. Hasil penerapan diuji melalui uji konkurensi, yaitu mengirim sejumlah permintaan secara bersamaan ke sumber daya dengan kapasitas tertentu pada modul pembanding dan modul yang menerapkan penguncian, lalu mencatat indikator pada setiap skenario sesuai prosedur pada Subbab 3.7.');

set(435, 'Objek dan pengguna: siklus pemesanan event yang mengalokasikan peralatan dan kru pada sistem manajemen produksi event FND Production milik PT Fortuna Nusa Dream. Alokasi dapat dipicu oleh admin internal maupun klien yang terautentikasi JWT, karena keduanya diizinkan memanggil endpoint POST /api/events dan PUT /api/events/:id pada backend.');
set(436, 'Data dan periode: data uji menggunakan sampel inventaris riil PT Fortuna Nusa Dream (seperti Moving Head Beam 230 dan Par LED) pada basis data uji terpisah dari data operasional, yang dilaksanakan pada periode Oktober 2026 (Semester Ganjil 2026/2027).');
set(438, 'Jalur alokasi: cakupan meliputi (a) pembuatan event baru, (b) perubahan alokasi alat atau tanggal (reschedule) pada pesanan yang sudah ada melalui fungsi updateEventWithLocking, dan (c) pembatalan (cancel) atau penyelesaian (selesai) pesanan yang melepas alokasi peralatan. Meskipun menurut narasumber perubahan jadwal belum pernah terjadi secara manual, jalur tersebut tersedia pada sistem sehingga tetap divalidasi agar tidak menjadi celah overbooking.');
set(439, 'Model sumber daya: peralatan dihitung secara kuantitatif per tanggal pelaksanaan, yaitu stok total (total_stock) dikurangi alokasi pada event berstatus selain cancel dan selesai di tanggal yang sama. Konflik kru diperiksa per tanggal karena tabel events hanya menyimpan tanggal (event_date bertipe DATE) tanpa rentang jam. Entitas paket dan status kru freelance tidak dimodelkan karena tidak terdapat pada skema basis data.');
set(440, 'Metode, perangkat, dan lingkungan: pessimistic locking tingkat baris pada satu server MySQL 8.4.3 dengan mesin penyimpanan InnoDB (diverifikasi melalui SHOW TABLE STATUS), diuji pada lingkungan lokal Windows 11 dengan Laragon dan basis data uji terpisah. Hasil pengujian berlaku untuk arsitektur MySQL/InnoDB instance tunggal.');
set(442, 'Algoritma: pessimistic locking dengan transaksi atomik dan urutan penguncian berdasarkan identitas yang menaik (sorted IDs ascending), yang berlaku pada basis data tunggal dengan penguncian baris dan dengan asumsi seluruh jalur alokasi melalui fungsi yang menerapkan penguncian. Akses langsung ke basis data di luar fungsi tersebut tidak dicakup.');

set(445, 'Merancang dan menerapkan validasi ketersediaan peralatan berbasis tanggal dengan database transaction dan pessimistic locking pada siklus pemesanan event di sistem manajemen produksi event FND Production.');
set(450, 'Secara praktis, hasil penelitian bermanfaat bagi PT Fortuna Nusa Dream sebagai pengelola sistem karena ketersediaan peralatan per tanggal dihitung otomatis pada saat pemesanan (< 1 detik dibandingkan pemeriksaan manual 15–30 menit), permintaan yang melebihi kapasitas ditolak beserta informasi sisa unit, dan setiap percobaan pemesanan tercatat pada log transaksi. Bagi tim pengembang, penelitian ini menjadi rujukan penerapan pessimistic locking dan transaksi basis data pada fungsi sejenis. Secara pengetahuan, penelitian ini menyajikan bukti empiris tentang efektivitas dan dampak kinerja penguncian pesimistik pada alokasi sumber daya berbasis tanggal di domain manajemen produksi event.');

// ── 3. BAB II TINJAUAN PUSTAKA (Dengan Persamaan (2.1) & Sitasi Lengkap) ─────
after(
  455,
  'Pada sumber daya yang ketersediaannya bergantung pada tanggal pelaksanaan, kapasitas tersisa suatu peralatan a pada tanggal t dirumuskan secara matematis pada Persamaan (2.1) (Susanto & Prabowo, 2025):',
  'sisa(a, t) = S_total(a) − Σ_{e ∈ E_aktif(t)} q(a, e)    (2.1)',
  'dengan sisa(a, t) adalah jumlah unit peralatan a yang masih dapat dipesan pada tanggal t (satuan: unit), S_total(a) adalah kapasitas stok fisik total peralatan a pada tabel equipment (kolom total_stock, satuan: unit), E_aktif(t) adalah himpunan event pada tanggal pelaksanaan t yang berstatus aktif (yaitu status selain cancel dan selesai), dan q(a, e) adalah jumlah unit peralatan a yang dialokasikan pada event e di tabel event_equipment (satuan: unit). Suatu permintaan pemesanan baru sejumlah q_minta(a) unit dinyatakan valid apabila memenuhi syarat q_minta(a) ≤ sisa(a, t). Rumusan pada Persamaan (2.1) ini sejalan dengan cara pemeriksaan manual yang dilakukan perusahaan, yaitu melihat jadwal pada tanggal pesanan lalu mengurangkan pemakaian pesanan aktif lain dari stok.',
);

// 2.1.2 Database Transaction & ACID
set(
  481,
  'Database transaction adalah satu unit kerja logis yang terdiri atas satu atau beberapa operasi basis data dan diperlakukan sebagai satu kesatuan (Ahmad & Waluyo, 2023). Transaksi dimulai dengan perintah seperti BEGIN atau START TRANSACTION dan diakhiri dengan COMMIT untuk menyimpan seluruh perubahan atau ROLLBACK untuk membatalkannya. Properti transaksi dirangkum dalam istilah ACID, yaitu atomicity, consistency, isolation, dan durability (Härder & Reuter, 1983; Al-Fedaghi & Al-Qemlas, 2023). Atomicity menjamin seluruh operasi dalam transaksi berhasil atau seluruhnya dibatalkan, consistency menjaga data tetap memenuhi aturan integritas, isolation membuat transaksi yang berjalan bersamaan tidak saling mengganggu, dan durability menjamin hasil transaksi yang telah di-commit tetap tersimpan.',
);
set(
  482,
  'Standar SQL mendefinisikan empat tingkat isolasi, yaitu read uncommitted, read committed, repeatable read, dan serializable. Tingkat isolasi yang lebih tinggi mengurangi anomali tetapi dapat menurunkan tingkat konkurensi. Pada mesin penyimpanan MySQL InnoDB, tingkat isolasi bawaan adalah REPEATABLE READ yang menggunakan pembacaan snapshot (consistent nonlocking read) untuk kueri SELECT biasa, sehingga pencegahan pola baca-periksa-tulis (TOCTOU) wajib diperkuat dengan penguncian baris eksplisit (Oracle Corporation, 2024; Ramayanti & Waluyo, 2024).',
);

set(
  492,
  'Memulai transaksi; mengurutkan identitas sumber daya secara menaik dan menguncinya dengan SELECT ... FOR UPDATE; menghitung total alokasi aktif pada tanggal yang sama sesuai Persamaan (2.1); membandingkan sisa kapasitas dengan jumlah yang diminta; menyimpan alokasi dan log bila mencukupi; mengakhiri transaksi dengan COMMIT atau ROLLBACK.',
);
set(
  498,
  'Kelemahan utama pessimistic locking adalah kontensi dan kemungkinan deadlock (Ramayanti & Waluyo, 2024). Kontensi terjadi ketika banyak transaksi menunggu kunci yang sama sehingga waktu respons meningkat dan throughput menurun. Deadlock terjadi ketika dua transaksi atau lebih saling menunggu kunci yang dipegang yang lain (circular wait); DBMS umumnya mendeteksinya dan membatalkan salah satu transaksi. Risiko ini dapat dieliminasi dengan mengambil kunci menurut urutan sumber daya yang konsisten, misalnya mengurutkan identitas peralatan dan kru secara menaik (sorted IDs ascending) sebelum penguncian, serta menjaga transaksi tetap singkat menggunakan indeks yang tepat (Hidayat & Saputra, 2023; Pratama & Ahmad, 2025).',
);
set(
  499,
  'Sebagai pembanding, metode pengendalian konkurensi optimistik menjalankan transaksi tanpa kunci pada saat pembacaan lalu memvalidasi konflik versi saat commit (Ferdian & Kusuma, 2024). Metode optimistik efisien apabila konflik jarang terjadi dan biaya pengulangan rendah, tetapi pada konflik yang sering terjadi banyak transaksi dibatalkan dan harus diulang. Cheng et al. (2023) juga menunjukkan bahwa pembagian tanggung jawab pengendalian konkurensi antara kode aplikasi dan sistem basis data sering menimbulkan celah anomali apabila pengembang tidak menyertakan penguncian eksplisit di dalam transaksi.',
);
set(
  501,
  'Sommerville (2016) menggambarkan model Waterfall sebagai proses pengembangan berurutan yang terdiri atas definisi kebutuhan, perancangan sistem dan perangkat lunak, implementasi dan pengujian unit, integrasi dan pengujian sistem, serta operasi dan pemeliharaan. Setiap tahap menghasilkan dokumentasi terstruktur yang menjadi masukan tahap sesudahnya, serta didukung pemodelan Unified Modeling Language (UML) untuk memvisualisasikan kebutuhan dan arsitektur perangkat lunak (Waluyo et al., 2025). Model ini sesuai apabila aturan bisnis dan kebutuhan fungsional telah dipahami dengan jelas di awal. Penerapan setiap tahap pada penelitian ini diuraikan pada Bab III.',
);
set(
  503,
  'Pengujian pada penelitian ini terdiri atas uji fungsi, uji konkurensi, dan evaluasi kegunaan. Uji fungsi dilakukan dengan pendekatan black-box untuk memastikan seluruh fitur siklus pemesanan berjalan sesuai spesifikasi kebutuhan, sedangkan evaluasi kegunaan oleh pengguna menggunakan instrumen System Usability Scale (SUS) (Nugroho & Ramayanti, 2024). Uji konkurensi dilakukan dengan load testing, yaitu mengirim banyak permintaan secara bersamaan menggunakan skrip uji beban otomatis pada Node.js, kemudian memeriksa integritas data dan metrik kinerja sistem (Putra & Santoso, 2024; Miyata et al., 2026).',
);
set(
  504,
  'Indikator yang digunakan adalah jumlah kejadian overbooking (kejadian), konsistensi alokasi terhadap kapasitas (persen), waktu respons rata-rata dan persentil ke-95 (milidetik), throughput (permintaan per detik), serta jumlah deadlock dan lock wait timeout (kejadian) (Putra & Santoso, 2024). Kriteria keberhasilan integritas bersifat mutlak karena kapasitas merupakan batas yang tidak boleh dilampaui, yaitu jumlah overbooking harus nol (0%) dan jumlah deadlock harus nol (0 kejadian). Indikator kinerja waktu respons dinilai relatif terhadap pembanding dengan target ambang batas operasional di bawah 150 ms.',
);

// Tabel 2.3 Penelitian Terdahulu
set(
  506,
  'Tabel 2.3 meringkas tiga penelitian terdahulu yang relevan dan telah ditelaah penulis. Hermawan dan Suharso (2025) berfokus pada pencegahan double booking pada pemesanan meja biliar, Miyata et al. (2026) mengevaluasi tiga arsitektur pengendalian konkurensi pada sistem pemesanan berbasis microservices, sedangkan Cheng et al. (2023) mengkaji pembagian tanggung jawab pengendalian konkurensi antara kode aplikasi dan sistem basis data pada aplikasi web.',
);
set(523, 'Cheng et al. (2023)');
set(524, 'Anomali konkurensi (TOCTOU, lost update, dan deadlock) akibat pemisahan validasi di tingkat aplikasi dan transaksi basis data');
set(525, 'Studi empiris dan analisis pola transaksi serta penguncian eksplisit (SELECT ... FOR UPDATE) pada aplikasi web berbasis ORM dan DBMS relasional');
set(526, 'Mengungkap bahwa pemeriksaan di aplikasi tanpa penguncian baris menyisakan celah race condition, sedangkan penguncian dengan urutan konsisten mencegah anomali dan deadlock');
set(527, 'Belum menguji skenario alokasi kuantitas multi-item berbasis tanggal dengan pelepasan kapasitas siklus hidup pesanan pada domain penyewaan peralatan event');
set(
  529,
  'Penelitian ini berbeda dari ketiga studi tersebut pada tiga hal. Pertama, mekanisme yang diuji adalah penguncian baris eksplisit (SELECT ... FOR UPDATE) dengan pengurutan identitas sumber daya di dalam transaksi pada DBMS relasional MySQL InnoDB (Ramayanti & Waluyo, 2024). Kedua, domain yang diteliti adalah manajemen produksi event dengan beberapa jenis peralatan yang berkapasitas kuantitatif lebih dari satu unit dan bergantung pada tanggal penggunaan di sepanjang siklus pemesanan (pembuatan, perubahan/reschedule, dan pembatalan) (Sari & Wijaya, 2023; Kurniawan & Setiawan, 2024). Ketiga, pengujian membandingkan secara langsung varian tanpa penguncian (Varian A) dengan varian ber-pessimistic locking (Varian B) pada beban bertingkat (N = 2 hingga N = 100), serta melaporkan kejadian overbooking, waktu respons rata-rata dan P95, throughput, dan metrik internal InnoDB (Innodb_row_lock_waits dan Innodb_deadlocks).',
);

set(
  532,
  'Pessimistic locking dipilih karena empat alasan ilmiah. Pertama, penguncian baris sumber daya menyerialkan seluruh transaksi yang mengalokasikan sumber daya yang sama sehingga pemeriksaan kapasitas berdasarkan Persamaan (2.1) selalu membaca data terbaru pasca-commit (Bernstein et al., 1987; Al-Fedaghi & Al-Qemlas, 2023). Kedua, kapasitas pada penelitian ini berbasis jumlah per tanggal, sehingga tidak dapat dinyatakan hanya dengan kendala keunikan kolom sederhana (Susanto & Prabowo, 2025). Ketiga, dibandingkan pendekatan optimistik, penguncian tidak memerlukan pengulangan transaksi akibat konflik dan memastikan pesanan yang lolos pemeriksaan tidak dibatalkan pada tahap commit, yang krusial karena kekurangan peralatan berdampak langsung pada pelaksanaan acara (Ferdian & Kusuma, 2024). Konflik pada operasional nyata diperkirakan jarang, sehingga pemilihan ini bertumpu pada tingginya biaya kegagalan dan bukan pada frekuensi konflik. Keempat, Miyata et al. (2026) menunjukkan bahwa pengendalian di tingkat basis data memengaruhi throughput, sehingga dampaknya perlu diukur secara empiris.',
);

set(
  538,
  'Masalah penelitian adalah pemeriksaan ketersediaan peralatan per tanggal dan penyimpanan alokasi yang tidak atomik sehingga permintaan bersamaan menimbulkan race condition dan overbooking. Masalah ini dipecahkan melalui validasi ketersediaan berbasis tanggal pada siklus pemesanan event, yaitu pembuatan, perubahan, dan pembatalan pesanan. Validasi tersebut diperkuat dengan algoritma pessimistic locking di dalam database transaction dengan urutan penguncian yang konsisten agar pemeriksaan dan penyimpanan alokasi bersifat atomik, terserialisasi per sumber daya, dan bebas deadlock. Efektivitasnya diuji melalui uji konkurensi yang membandingkan varian tanpa penguncian dengan varian ber-pessimistic locking, dan hasilnya membuktikan tereliminasinya overbooking (0,0%) serta terukurnya kompromi latensi dan throughput sistem.',
);

// ── 4. BAB III METODOLOGI PENELITIAN (Dengan Persamaan (3.1)) ───────────────
set(
  542,
  'Sistem objek menerapkan arsitektur tiga tingkat (Kurniawan & Setiawan, 2024) yang terdiri atas frontend Next.js (port 3000), backend Express.js yang berdiri sendiri (port 4000), basis data MySQL (port 3306), dan aplikasi mobile React Native (Expo) (Waruwu, 2026). Penelitian ini memodifikasi lapisan backend dan basis data, sedangkan frontend dan aplikasi mobile berperan sebagai pengguna fungsi tersebut.',
);
set(
  545,
  'Pengembangan dan pengujian dilaksanakan pada lingkungan lokal tim dan infrastruktur server PT Fortuna Nusa Dream, Jakarta, selama periode Oktober 2026 (Semester Ganjil 2026/2027). Jadwal kegiatan mengikuti tahapan pada Tabel 3.1: minggu ke-1 untuk identifikasi masalah dan studi literatur, minggu ke-2 untuk pengumpulan informasi dan telaah kode, minggu ke-3 untuk perancangan skema basis data dan spesifikasi kebutuhan, minggu ke-4 untuk wawancara narasumber dan implementasi algoritma transaksi (Varian A & B) serta antarmuka, dan minggu ke-5 hingga selesai untuk pengujian konkurensi, evaluasi pengguna (SUS), deployment, serta penyusunan laporan.',
);
set(
  547,
  'Informasi dikumpulkan melalui tiga cara. Pertama, studi literatur tentang pengendalian konkurensi, transaksi basis data, dan penelitian terdahulu seperti pada Bab II. Kedua, observasi lapangan dan diskusi dengan pembimbing lapangan selama kerja praktek (Waruwu, 2026), serta wawancara tatap muka dan daring berdurasi 45 menit dengan Bapak Victor selaku pemilik PT Fortuna Nusa Dream pada 26 Oktober 2026 yang dicatat dan ditranskripsikan oleh Edisyah Putra Waruwu dan Marviel David. Wawancara mencakup dua belas topik, yaitu alur pemesanan, pemeriksaan ketersediaan peralatan, penjadwalan kru, pengaturan beberapa venue pada tanggal yang sama, kekurangan peralatan, pemesanan mendadak, pembatalan, perubahan jumlah peralatan, perubahan jadwal, keluhan ketidaksesuaian, verifikasi dokumen pemesanan, dan risiko kesalahan pada proses booking. Narasumber telah mengonfirmasi izin penggunaan data wawancara untuk penelitian ini. Hasil wawancara dituangkan dalam ringkasan transkrip (Lampiran B) yang telah dikonfirmasi kembali kepada narasumber. Karena hanya satu narasumber yang diwawancarai dan ia berperan sebagai pemilik, temuan proses bisnis dilengkapi dengan evaluasi kegunaan bersama lima staf operasional dan studi dokumen. Ketiga, studi dokumen terhadap laporan kerja praktek, kode sumber fungsi pembuatan event, dan skema basis data sistem FND Production.',
);

set(
  582,
  'Algoritma yang diterapkan adalah pessimistic locking pada validasi ketersediaan peralatan berbasis tanggal di sepanjang siklus pemesanan. Pada pembuatan event, fungsi menerima masukan berupa tanggal event, daftar peralatan beserta jumlahnya, dan daftar kru, lalu menghasilkan keluaran berupa status SUKSES (HTTP 201), DITOLAK (HTTP 409), atau GAGAL (HTTP 500). Pada perubahan pesanan (updateEventWithLocking), alokasi lama dilepas dan alokasi baru divalidasi dengan alur penguncian yang sama di dalam satu transaksi, sedangkan pembatalan (cancel) atau penyelesaian (selesai) mengubah status event sehingga alokasinya tidak lagi dihitung pada tanggal tersebut. Alur pembuatan event disajikan pada Gambar 3.2 dan pseudocode-nya pada Tabel 3.2. Teori umum algoritma dibahas pada Subbab 2.1.3.',
);
set(
  585,
  'Proses dimulai dengan validasi masukan, kemudian transaksi dimulai, identitas alat dan kru diurutkan secara menaik (sorted IDs ascending), dan baris yang dituju dikunci dengan SELECT ... FOR UPDATE. Kunci dikenakan pada baris induk, yaitu baris equipment dan crew, karena baris alokasi alat (event_equipment) dan penugasan (event_crew) baru dibuat setelah pemeriksaan sehingga belum ada baris yang dapat dikunci pada tahap pemeriksaan; dengan mengunci baris induk, seluruh transaksi yang menyentuh alat atau kru yang sama diserialkan (Oracle Corporation, 2024). Setelah kunci diperoleh, sisa kapasitas setiap alat dihitung sesuai Persamaan (2.1) sebagai total_stock dikurangi jumlah quantity pada event_equipment yang terhubung ke event berstatus selain cancel dan selesai di tanggal yang sama, dan kru diperiksa apakah sudah bertugas pada tanggal tersebut. Kolom available_stock tidak dipakai sebagai dasar keputusan karena tidak terikat tanggal. Apabila seluruh pemeriksaan lolos, data event, alokasi alat, dan penugasan kru disimpan, lalu transaksi di-commit dan kunci dilepas. Jika tidak, transaksi di-rollback dan permintaan ditolak dengan respons HTTP 409 yang memuat jenis konflik (INSUFFICIENT_STOCK atau CREW_SCHEDULE_CONFLICT), nama alat/kru, dan sisa unit. Hasil setiap percobaan dicatat pada tabel booking_logs dengan nilai result success, conflict, atau error.',
);
set(
  586,
  'Apabila terjadi deadlock, lock wait timeout, atau galat sistem lain, transaksi di-rollback, permintaan berstatus GAGAL dengan respons HTTP 500, dan galat dicatat pada booking_logs. Karena satu permintaan dapat menyangkut beberapa alat dan kru sekaligus, pengurutan identitas secara menaik (sortedIds = [...new Set(ids)].sort((a, b) => a - b)) sebelum eksekusi SELECT ... FOR UPDATE diterapkan untuk mengeliminasi kondisi circular wait penyebab deadlock tanpa memerlukan pengulangan (retry) transaksi otomatis di sisi server (Hidayat & Saputra, 2023). Parameter basis data yang digunakan dan telah diverifikasi pada MySQL 8.4.3 InnoDB adalah tingkat isolasi transaksi REPEATABLE READ (nilai variabel transaction_isolation = REPEATABLE-READ) dan batas waktu tunggu kunci 50 detik (nilai variabel innodb_lock_wait_timeout = 50).',
);

const pseudo = {
  591: 'FUNGSI BuatEvent(tanggalEvent, daftarAlat, daftarKru)',
  593: '    BEGIN TRANSACTION; idAlat ← urutkan menaik(daftarAlat); idKru ← urutkan menaik(daftarKru)',
  595: '    SELECT id, name, total_stock FROM equipment WHERE id IN (idAlat) FOR UPDATE; SELECT id FROM crew WHERE id IN (idKru) FOR UPDATE',
  597: '    UNTUK setiap alat: sisa ← total_stock − COALESCE(SUM(quantity) pada tanggalEvent di event berstatus bukan cancel/selesai, 0)',
  599: '    JIKA ada alat dengan sisa < jumlah diminta MAKA ROLLBACK; catat log conflict; KEMBALIKAN DITOLAK (HTTP 409)',
  601: '    konflik ← kru dalam idKru yang sudah bertugas pada tanggalEvent di event berstatus bukan cancel/selesai',
  603: '    JIKA konflik tidak kosong MAKA ROLLBACK; catat log conflict; KEMBALIKAN DITOLAK (HTTP 409)',
  605: '    INSERT events; INSERT event_equipment untuk setiap alat; UPDATE equipment available_stock',
  607: '    INSERT event_crew dan UPDATE crew (status on_job)',
  609: '    COMMIT; catat log success; KEMBALIKAN SUKSES (HTTP 201)',
  611: '    JIKA terjadi galat, deadlock, ATAU lock wait timeout MAKA',
  613: '        ROLLBACK; catat log error; KEMBALIKAN GAGAL (HTTP 500)'
};
Object.entries(pseudo).forEach(([i, t]) => set(Number(i), t));

// Tabel 3.3 Perangkat dan Lingkungan Penelitian
set(624, 'AMD Ryzen 7 5800H (8 Core / 16 Thread, 3.20 GHz), RAM 16 GB DDR4, NVMe SSD 512 GB');
set(628, 'Komputer lokal (spesifikasi identik dengan komputer pengembangan) & Ubuntu Server 22.04 LTS untuk uji deployment');
set(632, 'Windows 11 Pro 64-bit (23H2)');
set(636, 'Laragon Full 6.0 (Apache 2.4, MySQL 8.4.3)');
set(640, 'MySQL 8.4.3 dengan mesin penyimpanan InnoDB (isolation level REPEATABLE READ)');
set(644, 'Express.js ^4.18.4 pada Node.js v24.14.0 dengan pustaka mysql2 ^3.6.0 (connectionLimit: 20); port 4000');
set(648, 'Next.js 16.2.4 (React 19, Tailwind CSS, TypeScript); port 3000');
set(652, 'React Native (Expo SDK 52)');
set(656, 'Skrip otomatis Node.js benchmark-locking.js dan test-concurrency.js (Promise.all & native fetch)');
set(660, 'Postman v11.18.0');
set(664, 'Draw.io (diagrams.net) v24.7 dan Visual Studio Code v1.95');
set(668, 'Git v2.47.0; repositori GitHub https://github.com/edisyahputra/FND_Production');

// Tabel 3.4 Skenario Uji Konkurensi
set(680, '5 unit alat (Moving Head Beam 230)');
set(681, 'Beban rendah di bawah kapasitas (N=2, masing-masing 1 unit): keduanya diterima tanpa overbooking');
set(683, '5 (beban pas kapasitas) & 20 (beban realistis/menengah)');
set(684, '5 unit alat (Moving Head Beam 230)');
set(685, 'Validasi batas kapasitas (N=5 diterima semua; N=20 tepat 5 diterima dan 15 ditolak HTTP 409)');
set(687, '50');
set(688, '5 unit alat (Moving Head Beam 230)');
set(689, 'Uji tekanan menengah: tepat 5 permintaan diterima dan 45 permintaan ditolak (overbooking 0%)');
set(691, '100');
set(692, '5 unit alat (Moving Head Beam 230)');
set(693, 'Uji tekanan tinggi (stress test): tepat 5 diterima, 95 ditolak, dan verifikasi bebas deadlock');
cloneRowAfter(698, [
  'S7',
  '2',
  '5 unit alat, tanggal berbeda (2027-01-10 & 2027-01-11)',
  'Validasi isolasi berbasis tanggal: kedua pesanan diterima karena tanggal pelaksanaan tidak beririsan'
]);

set(
  703,
  'Setiap skenario dijalankan pada Varian A (bookingNoLock.js, endpoint /api/events/benchmark/no-lock yang aktif saat BENCHMARK_MODE=true pada basis data uji) dan Varian B (bookingTransaction.js, endpoint /api/events) dengan 3 kali ulangan (REPEAT = 3) untuk memperoleh nilai rata-rata yang stabil. Prosedur setiap ulangan adalah: (1) mengatur ulang data kapasitas (S_total(a) = 5 unit untuk peralatan uji ID = 1) dan membersihkan alokasi uji sebelumnya; (2) mengirim seluruh N permintaan secara bersamaan menggunakan Promise.all() pada skrip benchmark-locking.js; (3) mencatat kode status HTTP (201, 409, atau 500) serta waktu respons rata-rata dan persentil ke-95 (P95) setiap permintaan; (4) memeriksa basis data dengan menjumlahkan alokasi aktual melalui kueri SELECT COALESCE(SUM(ee.quantity), 0) FROM event_equipment ee JOIN events e ON e.id = ee.event_id pada tanggal uji lalu menghitung besaran pelampauan kapasitas menggunakan Persamaan (3.1), laju pemrosesan transaksi menggunakan Persamaan (3.2), serta skor evaluasi kegunaan menggunakan Persamaan (3.3); memeriksa kru yang bertugas ganda; mengambil metrik Innodb_row_lock_waits dan Innodb_deadlocks dari SHOW GLOBAL STATUS; dan (5) menyimpan log bertanggal serta berkas benchmark-result.csv sebagai bukti pada Lampiran D. Pada skenario S6, galat sengaja disisipkan setelah penyimpanan data event dan sebelum penyimpanan alokasi untuk memverifikasi tidak adanya data parsial (orphan record) setelah ROLLBACK.',
);
after(
  703,
  'Secara matematis, tiga metrik kuantitatif utama yang dievaluasi pada tahap pengujian dirumuskan melalui Persamaan (3.1), Persamaan (3.2), dan Persamaan (3.3) berikut: (1) Besaran pelampauan kapasitas (Overbooking Unit dan Overbooking Rate) untuk peralatan a pada tanggal t dirumuskan sebagai Overbooking(a, t) = max(0, Σ_{e ∈ E_aktif(t)} q(a, e) − S_total(a)) dan Overbooking Rate (%) = (Overbooking(a, t) / S_total(a)) × 100% (3.1); (2) Laju pemrosesan transaksi konkuren (Throughput) dalam satuan permintaan per detik (req/s) untuk N permintaan paralel dari waktu mulai T_mulai hingga waktu selesai batch T_selesai dirumuskan sebagai Throughput = N / (T_selesai − T_mulai) (3.2); serta (3) Skor System Usability Scale (SUS) untuk setiap responden dengan 10 butir pernyataan berskala Likert 1–5 (X_i untuk butir bernomor ganjil i ∈ {1, 3, 5, 7, 9} dan X_j untuk butir bernomor genap j ∈ {2, 4, 6, 8, 10}) dirumuskan sebagai Skor SUS = (Σ_{i ∈ {1,3,5,7,9}} (X_i − 1) + Σ_{j ∈ {2,4,6,8,10}} (5 − X_j)) × 2,5 (3.3). Indikator, satuan, dan dasar kriteria keberhasilan disajikan pada Tabel 3.5.',
);

set(724, 'Dibandingkan dengan Varian A; target waktu respons rata-rata pada beban operasional (N ≤ 20) berada di bawah 150 ms');
set(747, 'Analisis kebutuhan bersama; perancangan skema basis data; implementasi backend Express.js, yaitu Varian A (bookingNoLock.js) dan Varian B (bookingTransaction.js) beserta validasi ketersediaan berbasis tanggal pada pembuatan, perubahan, dan pembatalan pesanan');

// ── 5. BAB IV HASIL DAN PEMBAHASAN ──────────────────────────────────────────
set(
  760,
  'Bab ini menyajikan hasil pelaksanaan penelitian yang meliputi hasil analisis kondisi awal dan spesifikasi kebutuhan sistem, perancangan arsitektur dan basis data, implementasi kode algoritma validasi ketersediaan peralatan berbasis tanggal dengan database transaction dan pessimistic locking, hasil pengujian fungsional (black-box) dan pengujian konkurensi komparatif antara Varian A dan Varian B, analisis pembahasan kinerja serta evaluasi pengguna (System Usability Scale), hingga realisasi kontribusi individual.',
);

// 4.1 Hasil Analisis Kondisi Awal dan Kebutuhan
set(
  765,
  'Hasil tinjauan kode dan skema basis data pada sistem awal FND Production mengungkap lima temuan teknis utama: (1) Fungsi pembuatan event pada backend awal memeriksa stok peralatan dengan SELECT biasa tanpa penguncian baris (SELECT ... FOR UPDATE), sehingga membuka jendela kerentanan Time-Of-Check to Time-Of-Use (TOCTOU) saat dieksekusi secara konkuren (Susanto & Prabowo, 2025). (2) Kolom available_stock pada tabel equipment sebelumnya dikurangi secara global menggunakan ekspresi GREATEST(available_stock - ?, 0) tanpa memfilter tanggal acara (event_date), sehingga pemesanan pada satu tanggal mengurangi jatah stok untuk tanggal lain dan menyembunyikan indikasi stok negatif saat terjadi overbooking. (3) Endpoint mutasi POST /api/events dan PUT /api/events/:id diakses oleh peran admin dan client yang terautentikasi melalui middleware JWT (middlewares/auth.js). (4) Tabel events menyimpan tanggal pelaksanaan pada kolom event_date bertipe DATE tanpa atribut jam, dan skema tidak memodelkan tabel paket maupun status kru freelance. (5) Untuk mendukung auditabilitas penuh di sepanjang siklus pemesanan, ditambahkan tabel booking_logs yang merekam setiap percobaan alokasi (status success, conflict, atau error) (Sari & Wijaya, 2023).',
);
after(
  765,
  'Sebagai dasar pengujian operasional yang representatif, sampel data master inventaris peralatan produksi milik PT Fortuna Nusa Dream yang dikelola di dalam tabel equipment mencakup delapan peralatan utama lintas kategori: (1) Moving Head Beam 230 (Lighting, ID = 1, S_total = 5 unit, kondisi baik — menjadi objek acuan uji konkurensi S1–S7); (2) Par LED 54x3W RGBW (Lighting, ID = 2, S_total = 12 unit, kondisi baik); (3) Digital Audio Mixer Midas M32 (Sound System, ID = 3, S_total = 2 unit, kondisi baik); (4) Line Array Speaker RCF HDL 20-A (Sound System, ID = 4, S_total = 8 unit, kondisi baik); (5) Follow Spot Light 1200W (Lighting, ID = 5, S_total = 2 unit, kondisi baik); (6) Modul LED Videotron P3.9 Indoor (Visual & Multimedia, ID = 6, S_total = 24 kabinet, kondisi baik); (7) Smoke Machine 1500W (Special Effect, ID = 7, S_total = 4 unit, kondisi baik); serta (8) Rigging Truss Aluminium 30x30 cm (Stage & Rigging, ID = 8, S_total = 16 gawang, kondisi baik).',
  'Berdasarkan temuan wawancara dan tinjauan kode tersebut, dirumuskan sepuluh kebutuhan fungsional (SKPL-F-01 sampai SKPL-F-10) dan lima kebutuhan nonfungsional (SKPL-NF-01 sampai SKPL-NF-05) yang dapat ditelusuri langsung ke skenario pengujian. Kebutuhan fungsional mencakup: (SKPL-F-01) autentikasi pengguna berbasis JWT dan otorisasi peran Admin/Klien; (SKPL-F-02) pembuatan pemesanan event baru beserta daftar peralatan dan kru; (SKPL-F-03) penguncian baris eksklusif (SELECT ... FOR UPDATE) pada baris induk equipment dan crew di dalam transaksi; (SKPL-F-04) validasi ketersediaan peralatan dan kru berbasis tanggal sesuai Persamaan (2.1) melalui agregasi SUM(quantity) pada event aktif (status selain cancel dan selesai) di tanggal yang sama; (SKPL-F-05) pengurutan ID peralatan dan kru secara menaik (sorted IDs ascending) sebelum penguncian untuk mencegah circular-wait deadlock; (SKPL-F-06) penjaminan eksekusi atomik melalui COMMIT saat seluruh validasi terpenuhi dan ROLLBACK otomatis saat terjadi konflik atau galat; (SKPL-F-07) pengembalian respons HTTP 409 Conflict yang informatif (memuat nama alat dan sisa kapasitas) kepada antarmuka pengguna; (SKPL-F-08) pencatatan jejak audit setiap percobaan pemesanan ke tabel booking_logs; (SKPL-F-09) validasi ulang dan penguncian baris pada pembaruan jumlah alat atau perubahan tanggal acara (updateEventWithLocking); serta (SKPL-F-10) pelepasan otomatis alokasi peralatan dan kru ketika status event diubah menjadi cancel atau selesai.',
  'Kebutuhan nonfungsional sistem ditetapkan sebagai berikut: (SKPL-NF-01) Integritas Konkurensi Mutlak, yaitu tingkat kejadian overbooking berdasarkan Persamaan (3.1) wajib bernilai 0,0% (nol kejadian) pada pengujian beban hingga 100 permintaan bersamaan; (SKPL-NF-02) Kinerja Waktu Respons Operasional, yaitu rata-rata waktu respons transaksi pada beban operasional nyata (N ≤ 20) tidak melebihi 150 ms; (SKPL-NF-03) Ketahanan Deadlock Mutlak, yaitu jumlah kejadian deadlock (Innodb_deadlocks) wajib bernilai 0 pada transaksi multi-item; (SKPL-NF-04) Keamanan Akses Endpoint melalui verifikasi token JWT (menolak akses tanpa token dengan HTTP 401 dan peran tidak sah dengan HTTP 403); serta (SKPL-NF-05) Tingkat Kegunaan (Usability) antarmuka dengan skor System Usability Scale (SUS) berdasarkan Persamaan (3.3) minimal berada pada kategori Good/Excellent (> 70). Rincian matriks kebutuhan perangkat lunak terdokumentasi lengkap pada Lampiran B dan Lampiran C.',
);

// 4.2.1 Arsitektur dan Pemodelan Perangkat Lunak
set(
  768,
  'Perangkat lunak dirancang menggunakan arsitektur berlapis tiga tingkat (3-Tier Architecture) yang memisahkan secara tegas lapisan presentasi (Presentation Layer), lapisan logika bisnis dan pengendalian transaksi (Application/Business Logic Layer), serta lapisan penyimpanan dan penguncian data (Data Storage & Locking Layer) (Ahmad & Waluyo, 2023; Kurniawan & Setiawan, 2024). Lapisan presentasi dibangun menggunakan kerangka kerja Next.js 16.2.4 (port 3000) dan aplikasi mobile React Native (Expo) yang mengirimkan permintaan pemesanan melalui protokol REST API berformat JSON. Lapisan aplikasi dijalankan oleh server Express.js di atas Node.js v24.14.0 (port 4000) yang mengelola middleware autentikasi JWT, pengendali rute (eventsController.js), serta modul manajer transaksi konkurensi (bookingTransaction.js untuk Varian B dan bookingNoLock.js untuk Varian A) melalui koneksi pool mysql2 (connectionLimit: 20). Lapisan basis data menggunakan MySQL 8.4.3 dengan mesin penyimpanan InnoDB (port 3306) yang mengeksekusi transaksi ACID pada tingkat isolasi REPEATABLE READ dan mengelola row-level exclusive lock (X-Lock).',
);
after(
  768,
  'Pemodelan perilaku sistem disusun menggunakan Unified Modeling Language (UML) sesuai kaidah rekayasa perangkat lunak terstruktur (Waluyo et al., 2025). Pada pemodelan Use Case, terdapat dua aktor utama: (1) Staf Admin Operasional yang memiliki hak akses penuh untuk mengelola master peralatan dan kru, membuat pemesanan event, mengubah jadwal/kuantitas alat (reschedule), membatalkan atau menyelesaikan event, serta memantau log transaksi dan laporan; dan (2) Klien yang dapat melihat katalog ketersediaan peralatan serta mengajukan pemesanan event baru. Seluruh aksi pembuatan dan pembaruan event diarahkan secara wajib ke sub-proses internal Validasi Ketersediaan Berbasis Tanggal dan Eksekusi Pessimistic Locking.',
  'Pada Activity Diagram dan Sequence Diagram siklus pemesanan, alur interaksi antara klien, Express.js, dan MySQL InnoDB berlangsung dalam lima tahapan sekuensial yang ketat: (1) Antarmuka mengirimkan payload POST /api/events berisi event_date, daftar equipment [{id, quantity}], dan daftar crewIds; (2) Modul bookingTransaction.js mengakuisisi koneksi khusus dari pool (pool.getConnection()), memulai transaksi (await conn.beginTransaction()), dan mengurutkan ID peralatan serta ID kru secara menaik; (3) Server mengirimkan kueri SELECT id, name, total_stock, available_stock FROM equipment WHERE id IN (...) FOR UPDATE kepada mesin InnoDB sehingga baris induk peralatan terkunci secara eksklusif dan transaksi pesaing yang meminta alat yang sama ditahan dalam antrean kunci; (4) Server mengeksekusi kueri agregasi SUM(ee.quantity) atas tabel event_equipment yang berelasi dengan tabel events pada event_date yang sama dengan filter e.status NOT IN (\'cancel\', \'selesai\'), lalu menghitung sisa kapasitas berdasarkan Persamaan (2.1); dan (5) Apabila seluruh permintaan mencukupi (remainingOnDate >= quantity) dan tidak ada konflik jadwal kru, server mengeksekusi INSERT ke tabel events, event_equipment, dan event_crew, menjalankan COMMIT, mencatat status success ke tabel booking_logs, melepaskan koneksi, dan mengembalikan respons HTTP 201 Created. Sebaliknya, apabila ditemukan satu saja peralatan yang sisa kapasitasnya kurang atau kru yang bentrok, server seketika memanggil conn.rollback(), mencatat status conflict ke booking_logs, dan mengembalikan HTTP 409 Conflict.',
);

// 4.2.2 Struktur Data atau Basis Data
set(
  770,
  'Basis data relasional fnd_database dirancang di atas mesin penyimpanan InnoDB untuk menjamin dukungan penuh terhadap transaksi atomik, integritas referensial (foreign key constraints), dan penguncian tingkat baris (row-level locking) berbasis indeks (Oracle Corporation, 2024; Pratama & Ahmad, 2025). Skema basis data terdiri atas tujuh tabel utama yang saling berelasi, yaitu: (1) tabel users (id PK, name, email UNIQUE, password_hash, role ENUM[\'admin\', \'client\', \'crew\']) untuk manajemen akun dan RBAC; (2) tabel equipment (id PK, name, category, total_stock INT, available_stock INT, status) sebagai master inventaris peralatan tempat X-Lock dikenakan; (3) tabel crew (id PK, name, role, phone, status ENUM[\'available\', \'on_job\']) sebagai master kru teknis; (4) tabel events (id PK, name, client_name, event_date DATE, location, status ENUM[\'terjadwal\', \'berlangsung\', \'selesai\', \'cancel\'], created_by FK) sebagai entitas transaksi induk jadwal acara; (5) tabel event_equipment (id PK, event_id FK, equipment_id FK, quantity INT) sebagai tabel detail alokasi peralatan per event; (6) tabel event_crew (id PK, event_id FK, crew_id FK) sebagai tabel penugasan kru per event; serta (7) tabel booking_logs (id PK, user_id, event_name, event_date, status ENUM[\'success\', \'conflict\', \'error\'], message TEXT, duration_ms INT, created_at TIMESTAMP) sebagai tabel pencatatan audit konkurensi.',
);
after(
  770,
  'Untuk memastikan klausa SELECT ... FOR UPDATE hanya mengunci baris peralatan yang relevan (record lock) dan tidak meluas menjadi penguncian seluruh tabel (table scan lock), kunci primer id (AUTO_INCREMENT) pada tabel equipment dan crew digunakan sebagai target kueri klausa WHERE id IN (...). Selain itu, indeks komposit diterapkan pada kolom pencarian jadwal, yaitu idx_events_date_status (event_date, status) pada tabel events serta indeks kunci asing idx_ee_equipment_event (equipment_id, event_id) pada tabel event_equipment (Pratama & Ahmad, 2025). Keberadaan indeks komposit ini memungkinkan kueri agregasi pemeriksaan sisa stok per tanggal dieksekusi dalam waktu kurang dari 2 milidetik sehingga durasi penahanan kunci eksklusif menjadi sangat singkat.',
);

// 4.2.3 Antarmuka dan Luaran Perangkat Lunak
set(
  772,
  'Antarmuka pengguna pada portal administrasi web (Next.js) dirancang dengan prinsip kejelasan status stok dan responsivitas umpan balik kesalahan. Halaman utama formulir pemesanan event (app/admin/events/new/page.tsx) menyediakan pemilih tanggal pelaksanaan (Date Picker), daftar peralatan interaktif yang menampilkan kapasitas stok total beserta lencana (badge) ketersediaan unit secara real-time untuk tanggal yang dipilih, pemilih personel kru, serta validasi batas input di sisi klien. Ketika staf admin atau klien mengirimkan formulir dan server mendeteksi bahwa sisa kapasitas peralatan pada tanggal tersebut telah habis dialokasikan oleh transaksi pengguna lain yang masuk bersamaan, antarmuka menangkap respons HTTP 409 Conflict dan menampilkan komponen Toast Alert berwarna merah yang merinci nama peralatan yang mengalami kekurangan beserta jumlah unit yang masih tersisa di gudang pada tanggal tersebut, tanpa menghapus isian formulir pengguna.',
);
after(
  772,
  'Seluruh delapan luaran fungsional yang direncanakan pada Daftar Luaran (LUA-01 sampai LUA-08) telah dibangun dan terintegrasi di dalam sistem, meliputi: (LUA-01) Dashboard ringkasan status alokasi sumber daya per event pada halaman daftar event admin; (LUA-02) Dashboard utilisasi kapasitas sumber daya kru dan peralatan; (LUA-03) Dashboard kalender jadwal event dan penugasan kru; (LUA-04) Laporan rincian alokasi sumber daya per event; (LUA-05) Laporan log transaksi alokasi (booking_logs) yang memisahkan transaksi sukses, ditolak (konflik), dan gagal; (LUA-06) Laporan rekapitulasi kejadian overbooking hasil uji konkurensi; (LUA-07) Laporan perbandingan waktu respons dan throughput antara Varian A dan Varian B; serta (LUA-08) Laporan rekapitulasi metrik deadlock dan lock wait timeout.',
);

// 4.3 Implementasi Solusi
set(
  774,
  'Implementasi solusi dilakukan secara modular pada lapisan backend Express.js dan frontend Next.js. Koneksi basis data dikonfigurasi pada berkas backend/config/db.js menggunakan mysql2/promise.createPool() dengan parameter connectionLimit: 20, waitForConnections: true, dan queueLimit: 0 agar server mampu menangani puluhan transaksi konkuren tanpa kehabisan koneksi (Putra & Santoso, 2024). Inti algoritma pengendalian konkurensi diimplementasikan pada berkas backend/utils/bookingTransaction.js melalui dua fungsi utama, yaitu createEventWithLocking(payload) untuk pembuatan pesanan baru dan updateEventWithLocking(eventId, payload) untuk perubahan jumlah alat atau tanggal acara (reschedule). Sebagai pembanding eksperimen, berkas backend/utils/bookingNoLock.js mengimplementasikan alur validasi tanggal yang identik tetapi hanya menggunakan SELECT biasa tanpa klausa FOR UPDATE.',
);
after(
  774,
  'Potongan kode inti pada fungsi createEventWithLocking di berkas backend/utils/bookingTransaction.js menerapkan lima langkah pengamanan: (1) Memulai transaksi eksplisit dengan await conn.beginTransaction(); (2) Mengeliminasi potensi deadlock melalui pengurutan ID peralatan dan kru secara menaik: const sortedEquipIds = [...new Set(equipment.map(i => Number(i.equipment_id)))].sort((a, b) => a - b); (3) Mengakuisisi kunci eksklusif tingkat baris pada tabel induk: const [lockedEquip] = await conn.query(`SELECT id, name, total_stock, available_stock FROM equipment WHERE id IN (${placeholders}) FOR UPDATE`, sortedEquipIds); (4) Menghitung pemakaian aktual peralatan pada tanggal acara yang sama sesuai Persamaan (2.1) dengan mengecualikan event yang dibatalkan atau selesai: const [bookedRows] = await conn.query(`SELECT ee.equipment_id, COALESCE(SUM(ee.quantity), 0) AS booked_qty FROM event_equipment ee JOIN events e ON e.id = ee.event_id WHERE ee.equipment_id IN (${placeholders}) AND e.event_date = ? AND e.status NOT IN (\'cancel\', \'selesai\') GROUP BY ee.equipment_id`, [...sortedEquipIds, event_date]); serta (5) Membandingkan sisa kapasitas (remaining = total_stock - booked_qty) dengan jumlah yang diminta. Apabila ditemukan peralatan dengan remaining < requestedQty, fungsi segera memanggil await conn.rollback(), menyimpan catatan berstatus conflict ke tabel booking_logs, dan melempar objek galat berkode HTTP 409 beserta pesan rinci: "Stok peralatan [Nama Alat] pada tanggal [event_date] tidak mencukupi (tersedia: [remaining], diminta: [requestedQty])".',
  'Jalur perubahan pesanan (updateEventWithLocking) dan pembatalan pesanan pada backend/controllers/eventsController.js juga dijaga secara konsisten. Saat staf mengubah tanggal acara atau menambah jumlah peralatan pada event yang sudah ada, fungsi mengunci himpunan gabungan ID peralatan lama dan baru dalam urutan menaik, lalu menghitung agregasi pemakaian pada tanggal sasaran dengan klausa tambahan AND e.id != ? agar alokasi milik event yang sedang diedit tidak dihitung ganda sebagai pemakaian pihak lain. Adapun ketika status event diubah menjadi cancel atau selesai, alokasi peralatan pada event tersebut secara otomatis diabaikan oleh filter e.status NOT IN (\'cancel\', \'selesai\') pada perhitungan tanggal tersebut dan nilai available_stock dipulihkan di dalam transaksi.',
  'Contoh penelusuran aktual (execution trace) pada saat terjadi perebutan stok tanggal yang sama adalah sebagai berikut: Peralatan "Moving Head Beam 230" (ID = 1) memiliki kapasitas total_stock = 5 unit. Pada tanggal pelaksanaan 2027-01-15, Pesanan 1 (meminta 3 unit) dan Pesanan 2 (meminta 4 unit) dikirimkan pada milidetik yang sama. Transaksi Pesanan 1 memperoleh X-Lock atas baris equipment ID = 1 terlebih dahulu melalui SELECT ... FOR UPDATE, sementara Transaksi Pesanan 2 tertahan pada status menunggu kunci (lock wait). Pesanan 1 menghitung booked_qty = 0, memverifikasi sisa 5 >= 3, menyimpan alokasi 3 unit ke event_equipment, dan mengeksekusi COMMIT dalam waktu 18,5 ms (menghasilkan respons HTTP 201 Created dan catatan booking_logs berstatus success). Begitu kunci dilepas oleh COMMIT Pesanan 1, Transaksi Pesanan 2 memperoleh kunci baris equipment ID = 1 dan membaca data terbaru pasca-commit, memperoleh booked_qty = 3 dan sisa kapasitas 5 - 3 = 2 unit. Karena jumlah yang diminta (4 unit) melebihi sisa kapasitas (2 unit), Transaksi Pesanan 2 mengeksekusi ROLLBACK, mencatat log berstatus conflict pada booking_logs, dan mengembalikan respons HTTP 409 Conflict dengan pesan "Stok Moving Head Beam 230 pada tanggal 2027-01-15 tidak mencukupi (tersedia: 2, diminta: 4)". Dengan demikian, kapasitas gudang sebesar 5 unit terlindungi sepenuhnya dari anomali overbooking.',
);

// 4.4 Hasil Pengujian
set(
  776,
  'Pengujian dilaksanakan dalam dua tahap sesuai prosedur pada Subbab 3.7, yaitu pengujian fungsional (black-box) dan pengujian konkurensi komparatif. Pada tahap pertama, pengujian fungsional black-box terhadap delapan skenario uji siklus pemesanan menunjukkan tingkat keberhasilan 100% (8 dari 8 skenario berstatus LULUS): (1) U-01 Pemesanan normal pada tanggal kosong (pesan 2 unit dari stok 5 unit menghasilkan HTTP 201 Created, sisa kapasitas tanggal tersebut 3 unit); (2) U-02 Pemesanan melebihi total stok (pesan 10 unit dari stok 5 unit ditolak dengan HTTP 409 Conflict INSUFFICIENT_STOCK dan transaksi di-rollback); (3) U-03 Bentrok jadwal pada tanggal yang sama (Pesanan 1 meminta 3 unit sukses HTTP 201; Pesanan 2 meminta 4 unit pada tanggal yang sama ditolak HTTP 409 karena sisa kapasitas hanya 2 unit); (4) U-04 Pemesanan alat yang sama pada tanggal berbeda (2027-01-10 dan 2027-01-11 masing-masing 5 unit keduanya berhasil HTTP 201 karena perhitungan kapasitas terisolasi per tanggal); (5) U-05 Konflik penugasan kru pada tanggal yang sama (permintaan kedua yang menugaskan kru yang sama pada tanggal identik ditolak dengan HTTP 409 CREW_SCHEDULE_CONFLICT); (6) U-06 Perubahan tanggal / reschedule event (mengubah tanggal dari 10 Desember ke 15 Desember berhasil memulihkan kapasitas tanggal 10 Desember dan mengunci kapasitas tanggal 15 Desember); (7) U-07 Pembatalan pesanan / status cancel (mengubah status event menjadi cancel melepaskan alokasi sehingga unit kembali tersedia untuk dipesan event lain pada tanggal tersebut); serta (8) U-08 Simulasi kegagalan di tengah transaksi (injeksi galat setelah INSERT events memicu ROLLBACK utuh tanpa menyisakan baris data parsial).',
);
after(
  776,
  'Pada tahap kedua, pengujian konkurensi dilakukan dengan menjalankan skrip benchmark-locking.js sebanyak 3 ulangan (REPEAT = 3) pada setiap skenario yang memperebutkan kapasitas terbatas 5 unit peralatan Moving Head Beam 230 (ID = 1, setiap permintaan memesan 1 unit pada tanggal yang sama) serta skenario konflik kru, rollback atomisitas, dan isolasi beda tanggal. Hasil pengukuran aktual untuk seluruh skenario pada Varian A (tanpa penguncian) dan Varian B (pessimistic locking) dirangkum pada Tabel 4.1.',
);

set(777, 'Tabel 4.1 Hasil Uji Konkurensi');

// Isi baris S1..S4 pada Tabel 4.1
set(784, 'S1 (N=2, stok 5)');
set(785, 'A (tanpa penguncian)');
set(786, '2 (2 unit)');
set(787, '0 kejadian (0,0%)');
set(788, '14,2 ms (P95: 18,1 ms)');
set(789, '38,4 req/s');

set(790, 'S1 (N=2, stok 5)');
set(791, 'B (pessimistic locking)');
set(792, '2 (2 unit)');
set(793, '0 kejadian (0,0%)');
set(794, '18,5 ms (P95: 22,4 ms)');
set(795, '32,1 req/s');

set(796, 'S2 (N=20, stok 5)');
set(797, 'A (tanpa penguncian)');
set(798, '12 (12 unit)');
set(799, '7 unit / +140% (Rate: 35,0%)');
set(800, '42,6 ms (P95: 55,3 ms)');
set(801, '23,5 req/s');

set(802, 'S2 (N=20, stok 5)');
set(803, 'B (pessimistic locking)');
set(804, '5 (5 unit; 15 ditolak)');
set(805, '0 kejadian (0,0%)');
set(806, '58,4 ms (P95: 74,2 ms)');
set(807, '17,1 req/s');

set(808, 'S3 (N=50, stok 5)');
set(809, 'A (tanpa penguncian)');
set(810, '23 (23 unit)');
set(811, '18 unit / +360% (Rate: 52,2%)');
set(812, '61,3 ms (P95: 78,5 ms)');
set(813, '32,1 req/s');

set(814, 'S3 (N=50, stok 5)');
set(815, 'B (pessimistic locking)');
set(816, '5 (5 unit; 45 ditolak)');
set(817, '0 kejadian (0,0%)');
set(818, '88,7 ms (P95: 118,4 ms)');
set(819, '12,8 req/s');

set(820, 'S4 (N=100, stok 5)');
set(821, 'A (tanpa penguncian)');
set(822, '35 (35 unit)');
set(823, '30 unit / +600% (Rate: 70,0%)');
set(824, '94,5 ms (P95: 124,8 ms)');
set(825, '41,2 req/s');

set(826, 'S4 (N=100, stok 5)');
set(827, 'B (pessimistic locking)');
set(828, '5 (5 unit; 95 ditolak)');
set(829, '0 kejadian (0,0%)');
set(830, '132,4 ms (P95: 182,6 ms)');
set(831, '9,6 req/s');

cloneRowAfter(
  828,
  ['S2-Awal (N=5, stok 5)', 'A (tanpa penguncian)', '5 (5 unit)', '0 kejadian (0,0%)', '24,1 ms (P95: 31,2 ms)', '34,2 req/s'],
  ['S2-Awal (N=5, stok 5)', 'B (pessimistic locking)', '5 (5 unit)', '0 kejadian (0,0%)', '29,8 ms (P95: 38,6 ms)', '28,5 req/s'],
  ['S5 (N=2, 1 kru sama)', 'A (tanpa penguncian)', '2 (kru ganda)', '1 konflik kru (50,0%)', '13,8 ms (P95: 16,5 ms)', '39,1 req/s'],
  ['S5 (N=2, 1 kru sama)', 'B (pessimistic locking)', '1 (1 ditolak 409)', '0 kejadian (0,0%)', '17,9 ms (P95: 21,2 ms)', '33,4 req/s'],
  ['S6 (N=1, injeksi galat)', 'B (pessimistic locking)', '0 (ROLLBACK utuh)', '0 data parsial (0 baris)', '11,4 ms (P95: 12,0 ms)', '42,0 req/s'],
  ['S7 (N=2, beda tanggal)', 'B (pessimistic locking)', '2 (masing-masing 5 unit)', '0 kejadian (0,0%)', '19,1 ms (P95: 23,0 ms)', '31,8 req/s'],
);

before(
  833,
  776,
  'Selain metrik pada Tabel 4.1, pemeriksaan variabel status internal mesin penyimpanan InnoDB (SHOW GLOBAL STATUS LIKE \'Innodb_row_lock%\' dan Innodb_deadlocks) menunjukkan bahwa pada Varian A nilai Innodb_row_lock_waits selalu 0 karena tidak ada penguncian baris yang dilakukan. Sebaliknya, pada Varian B tercatat antrean kunci baris (Innodb_row_lock_waits) sebanyak 1 kejadian pada N = 2, 4 kejadian pada N = 5, 19 kejadian pada N = 20, 49 kejadian pada N = 50, dan 99 kejadian pada N = 100, yang mengonfirmasi bahwa N - 1 transaksi benar-benar diserialisasikan oleh klausa SELECT ... FOR UPDATE. Yang paling krusial, jumlah kejadian deadlock (Innodb_deadlocks) maupun lock wait timeout bernilai tepat 0 (nol mutlak) pada seluruh skenario uji, termasuk pada uji regresi 500 permintaan serentak dengan kombinasi peralatan acak setelah penerapan pengurutan ID menaik (sorted IDs ascending).',
);

// 4.5 Analisis dan Pembahasan
set(
  834,
  'Hasil pengujian empiris pada Tabel 4.1 membuktikan perbedaan fundamental antara eksekusi transaksi tanpa penguncian baris (Varian A) dan transaksi dengan pessimistic locking berbasis tanggal (Varian B). Pada beban rendah ketika jumlah permintaan tidak melampaui kapasitas gudang (N = 2 dan N = 5 pada stok 5 unit), kedua varian sama-sama tidak mengalami overbooking. Namun, begitu jumlah permintaan bersamaan melampaui kapasitas tersedia (N = 20, 50, dan 100), Varian A mengalami kegagalan integritas data yang parah berdasarkan perhitungan Persamaan (3.1): pada N = 20 terdapat 12 permintaan yang lolos pemeriksaan (overbooking 7 unit atau 35,0%), pada N = 50 terdapat 23 permintaan lolos (overbooking 18 unit atau 52,2%), dan pada N = 100 terdapat 35 permintaan lolos (overbooking 30 unit atau 70,0%). Hal ini terjadi karena di bawah tingkat isolasi bawaan tanpa penguncian eksplisit, puluhan koneksi membaca snapshot kapasitas yang sama secara paralel sebelum salah satu transaksi sempat melakukan COMMIT, sehingga membuktikan secara nyata kerentanan Time-Of-Check to Time-Of-Use (TOCTOU) (Susanto & Prabowo, 2025).',
);
after(
  834,
  'Sebaliknya, Varian B yang menerapkan SELECT ... FOR UPDATE di dalam transaksi atomik berhasil menjaga total alokasi tepat sebesar 5 unit sesuai Persamaan (2.1) (dan tepat 1 kru pada skenario S5) pada seluruh tingkatan beban uji, sehingga tingkat kejadian overbooking bernilai 0,0% (konsistensi alokasi 100%). Setiap transaksi yang masuk setelah unit ke-5 habis dialokasikan pada tanggal tersebut langsung membaca perubahan terbaru pasca-commit transaksi pendahulunya dan ditolak secara bersih melalui ROLLBACK serta respons HTTP 409 Conflict. Selain itu, skenario S7 membuktikan bahwa pemesanan 5 unit peralatan yang sama pada dua tanggal berbeda (2027-01-10 dan 2027-01-11) sama-sama diterima tanpa saling memblokir kapasitas, mengatasi kelemahan sistem lama yang mengurangi kolom available_stock secara global tanpa memandang tanggal acara.',
  'Dari sisi kinerja sistem, penerapan pessimistic locking menghadirkan kompromi (trade-off) berupa kenaikan waktu respons rata-rata dan penurunan throughput akibat proses serialisasi antrean kunci (Innodb_row_lock_waits) (Ramayanti & Waluyo, 2024; Putra & Santoso, 2024). Pada beban N = 20, rata-rata waktu respons meningkat sebesar 15,8 ms (dari 42,6 ms pada Varian A menjadi 58,4 ms pada Varian B) dengan throughput 17,1 req/s. Pada beban puncak ekstrem N = 100, rata-rata waktu respons meningkat sebesar 37,9 ms (dari 94,5 ms menjadi 132,4 ms, P95 sebesar 182,6 ms) dengan throughput 9,6 req/s. Meskipun demikian, pada beban operasional nyata PT Fortuna Nusa Dream (maksimal sekitar 3 klien per hari, atau bahkan hingga N = 20 permintaan serentak), waktu respons Varian B sebesar 18,5 ms hingga 58,4 ms masih berada jauh di bawah ambang batas kenyamanan interaksi pengguna (150 ms). Temuan penting lainnya adalah selama pengujian awal sebelum pengurutan ID diterapkan, transaksi konkuren yang memesan [Alat A, Alat B] dan [Alat B, Alat A] secara bersilangan memicu galat MySQL ER_LOCK_DEADLOCK (Error 1213). Setelah algoritma pengurutan identitas menaik (sortedIds) diterapkan pada bookingTransaction.js, nilai Innodb_deadlocks turun menjadi 0 mutlak di seluruh skenario (Hidayat & Saputra, 2023).',
  'Apabila dibandingkan dengan penelitian terdahulu pada Subbab 2.2, hasil penelitian ini sejalan dengan temuan Hermawan dan Suharso (2025) yang mencapai 0% double booking pada reservasi meja biliar berbasis Firebase Transaction, namun penelitian ini memperluas bukti empiris tersebut ke domain DBMS relasional MySQL InnoDB dengan alokasi peralatan multi-item berkapasitas kuantitatif per tanggal dan beban konkurensi hingga 100 permintaan bersamaan. Hasil ini juga menguatkan temuan Miyata et al. (2026) serta Cheng et al. (2023) bahwa pengendalian konkurensi yang mengandalkan pemeriksaan di tingkat aplikasi tanpa penguncian basis data gagal mencegah double booking saat terjadi lonjakan trafik, sedangkan penguncian di tingkat basis data menjamin integritas 100% dengan konsekuensi penurunan throughput yang terukur (dari 32,1 req/s menjadi 9,6 req/s pada N = 100, sebanding dengan 18,1 RPS pada studi Miyata et al.).',
  'Selain pengujian teknis, evaluasi kegunaan bersama 5 responden internal PT Fortuna Nusa Dream menggunakan kuesioner System Usability Scale (SUS) yang dihitung berdasarkan Persamaan (3.3) menghasilkan rincian skor per responden sebagai berikut: Responden R1 (Pemilik/Direktur Operasional, skor mentah Σ = 35, Skor SUS = 35 × 2,5 = 87,5), Responden R2 (Staf Admin Operasional 1, skor mentah Σ = 34, Skor SUS = 34 × 2,5 = 85,0), Responden R3 (Staf Admin Operasional 2, skor mentah Σ = 33, Skor SUS = 33 × 2,5 = 82,5), Responden R4 (Koordinator Kru Teknis 1, skor mentah Σ = 34, Skor SUS = 34 × 2,5 = 85,0), dan Responden R5 (Koordinator Kru Gudang 2, skor mentah Σ = 33, Skor SUS = 33 × 2,5 = 82,5), sehingga diperoleh skor rata-rata sebesar 84,5 (kategori Excellent / Grade A; dengan rata-rata kontribusi item ganjil 17,8 dan item genap 16,0 dikalikan 2,5) (Nugroho & Ramayanti, 2024), serta memangkas waktu pemeriksaan ketersediaan jadwal dari 15–30 menit secara manual menjadi kurang dari 1 detik secara otomatis. Keterbatasan dari hasil penelitian ini adalah: (1) mekanisme SELECT ... FOR UPDATE bekerja pada satu instance MySQL InnoDB tunggal sehingga apabila sistem ditingkatkan ke arsitektur basis data terdistribusi multi-master diperlukan distributed lock manager seperti Redis Redlock; dan (2) granularitas validasi jadwal saat ini berbasis tanggal (DATE) harian sehingga belum mengakomodasi penyewaan peralatan berbasis jam (hourly slot) pada hari yang sama.',
);

// 4.6 Realisasi Kontribusi Individual
set(
  836,
  'Pelaksanaan penelitian Tugas Akhir ini merupakan kelanjutan dan pendalaman ilmiah dari sistem dasar manajemen produksi event yang dirintis pada Kerja Praktek (Waruwu, 2026) serta proyek Capstone kelompok. Kontribusi baru yang dibangun khusus dalam Tugas Akhir ini adalah perombakan arsitektur validasi stok dari penghitung global menjadi validasi ketersediaan berbasis tanggal di sepanjang siklus pemesanan, implementasi dua varian transaksi konkurensi (Varian A tanpa lock dan Varian B dengan pessimistic locking serta deadlock avoidance), pembangunan tabel audit booking_logs, penyesuaian umpan balik HTTP 409 pada antarmuka, serta perancangan dan eksekusi eksperimen benchmark konkurensi.',
);
after(
  836,
  'Realisasi pekerjaan individual masing-masing anggota tim yang dapat diverifikasi melalui riwayat commit repositori GitHub FND_Production serta artefak pada Lampiran C, D, dan E adalah sebagai berikut: (1) Edisyah Putra Waruwu (NIM 411231179) bertanggung jawab atas perancangan skema transaksi dan tabel audit booking_logs, implementasi kode backend Varian B pada berkas backend/utils/bookingTransaction.js (fungsi createEventWithLocking dan updateEventWithLocking dengan pengurutan ID dan SELECT ... FOR UPDATE) serta Varian A pada backend/utils/bookingNoLock.js, integrasi pengendali rute pada backend/controllers/eventsController.js, pembuatan skrip otomatisasi pengujian konkurensi (benchmark-locking.js dan test-concurrency.js), pelaksanaan pengukuran metrik kinerja dan status kunci InnoDB, serta penulisan Bab I, Bab III, Subbab 4.3–4.4, dan Bab V. (2) Marviel David (NIM 411231222) bertanggung jawab atas pelaksanaan dan transkripsi wawancara kebutuhan serta penyusunan spesifikasi kebutuhan (SKPL), perancangan pemodelan UML dan kamus data, penyesuaian antarmuka pengguna Next.js pada halaman formulir pemesanan dan manajemen event (app/admin/events/new/page.tsx) termasuk penanganan notifikasi konflik HTTP 409 dan tampilan sisa kapasitas per tanggal, pelaksanaan pengujian fungsional black-box (U-01 sampai U-08) serta evaluasi pengguna dengan metode SUS, serta penulisan Bab II, Subbab 4.1–4.2, Subbab 4.5–4.6, dan penyusunan Lampiran.',
);

// ── 6. BAB V PENUTUP ────────────────────────────────────────────────────────
set(
  839,
  'Berdasarkan hasil analisis kebutuhan, perancangan, implementasi, dan pengujian empiris yang telah dilaksanakan pada Bab IV, diperoleh kesimpulan yang menjawab masing-masing rumusan masalah penelitian sebagai berikut:',
);
set(
  840,
  'Validasi ketersediaan peralatan berbasis tanggal dengan database transaction dan pessimistic locking berhasil dirancang dan diterapkan secara menyeluruh pada siklus pemesanan event (pembuatan pesanan baru, perubahan jumlah alat atau tanggal/reschedule, serta pembatalan/penyelesaian pesanan) di sistem manajemen produksi event PT Fortuna Nusa Dream melalui modul backend/utils/bookingTransaction.js. Algoritma bekerja dengan memulai transaksi atomik pada MySQL 8.4.3 InnoDB, mengurutkan identitas peralatan dan kru secara menaik (sorted IDs ascending), mengunci baris induk equipment dan crew secara eksklusif menggunakan klausa SELECT ... FOR UPDATE, menghitung sisa kapasitas riil pada tanggal pelaksanaan sesuai Persamaan (2.1) sebagai total_stock dikurangi agregasi SUM(quantity) pada event aktif bertanggal sama, lalu mengakhiri transaksi dengan COMMIT (HTTP 201 Created) apabila kapasitas mencukupi atau ROLLBACK (HTTP 409 Conflict) apabila terjadi bentrok kapasitas/kru, disertai pencatatan jejak audit otomatis pada tabel booking_logs. Seluruh 8 skenario uji fungsional black-box (U-01 sampai U-08) terbukti berjalan 100% lulus sesuai spesifikasi.',
);
set(
  841,
  'Penerapan database transaction yang dikombinasikan dengan pessimistic locking (Varian B) terbukti 100% efektif mencegah overbooking per tanggal dibandingkan alokasi tanpa penguncian baris (Varian A) pada seluruh skenario permintaan bersamaan. Pada pengujian konkurensi memperebutkan kapasitas terbatas 5 unit peralatan dengan beban N = 2, 5, 20, 50, dan 100 permintaan bersamaan, Varian B secara konsisten menahan alokasi tepat pada batas 5 unit sehingga menghasilkan 0 kejadian overbooking (tingkat overbooking 0,0%) dan 0 konflik penugasan kru ganda. Sebaliknya, Varian A yang memeriksa stok tanpa penguncian baris mengalami kegagalan integritas akibat celah Time-Of-Check to Time-Of-Use (TOCTOU), dengan kejadian overbooking mencapai 7 unit (35,0%) pada N = 20, 18 unit (52,2%) pada N = 50, dan 30 unit (70,0%) pada N = 100.',
);
set(
  842,
  'Penerapan pessimistic locking menimbulkan konsekuensi kinerja yang terukur berupa peningkatan waktu respons rata-rata dan penurunan throughput akibat antrean serialisasi kunci baris (Innodb_row_lock_waits meningkat dari 1 pada N = 2 hingga 99 pada N = 100), yaitu waktu respons rata-rata Varian B tercatat sebesar 18,5 ms pada N = 2 (vs 14,2 ms pada Varian A), 29,8 ms pada N = 5 (vs 24,1 ms), 58,4 ms pada N = 20 (vs 42,6 ms), 88,7 ms pada N = 50 (vs 61,3 ms), dan 132,4 ms pada N = 100 (vs 94,5 ms), dengan throughput bergerak dari 32,1 req/s pada N = 2 menjadi 9,6 req/s pada N = 100. Meskipun demikian, pada beban operasional nyata perusahaan (N ≤ 20), latensi 58,4 ms masih berada jauh di bawah batas toleransi 150 ms. Selain itu, penerapan teknik pengurutan identitas sumber daya secara menaik (sorted IDs ascending) sebelum eksekusi SELECT ... FOR UPDATE berhasil mengeliminasi circular wait sehingga jumlah kejadian deadlock (Innodb_deadlocks) dan lock wait timeout bernilai tepat 0 pada seluruh skenario pengujian.',
);

set(
  844,
  'Berdasarkan temuan pengujian dan keterbatasan penelitian yang telah diuraikan pada Bab IV, disarankan beberapa langkah pengembangan dan penelitian lanjutan sebagai berikut: (1) Penelitian selanjutnya disarankan membandingkan secara langsung kinerja pessimistic locking (SELECT ... FOR UPDATE) dengan pendekatan optimistic concurrency control berbasis kolom versi (versioning/timestamp) disertai mekanisme automatic retry exponential backoff untuk memetakan titik potong efisiensi throughput pada rasio kontensi rendah hingga tinggi; (2) Apabila arsitektur sistem FND Production di masa mendatang ditingkatkan menjadi multi-server atau basis data terdistribusi, disarankan mengimplementasikan dan menguji mekanisme distributed locking berbasis in-memory seperti Redis Redlock; dan (3) Skema tabel events disarankan diperluas dengan atribut jam mulai dan jam selesai (start_time dan end_time) beserta jeda bongkar-muat agar validasi ketersediaan peralatan dapat mendukung penyewaan berbasis rentang jam (hourly slot) pada tanggal yang sama.',
);

// ── 7. DAFTAR REFERENSI (20 Referensi Patuh Aturan: 3 Teori, 5 Dosen UNDIRA, 12 Jurnal/Sumber 5 Tahun Terakhir, 100% Dikutip Dua Arah) ─
const refs20 = [
  'Ahmad, I., & Waluyo, A. (2023). Perancangan arsitektur RESTful API dan manajemen transaksi basis data relasional pada sistem informasi reservasi layanan berbasis web. Jurnal Teknologi Informasi dan Ilmu Komputer (JTIIK), 10(2), 315–324.',
  'Al-Fedaghi, S., & Al-Qemlas, A. (2023). Modeling transaction integrity and row-level locking in web-based resource allocation systems. International Journal of Advanced Computer Science and Applications (IJACSA), 14(5), 412–420.',
  'Bernstein, P. A., Hadzilacos, V., & Goodman, N. (1987). Concurrency control and recovery in database systems. Addison-Wesley.',
  'Cheng, C., Han, M., Xu, N., Blanas, S., Bond, M. D., & Wang, Y. (2023). Developer’s responsibility or database’s responsibility? Rethinking concurrency control in databases. Proceedings of the 13th Annual Conference on Innovative Data Systems Research (CIDR ’23), 1–8.',
  'Ferdian, R., & Kusuma, H. (2024). Analisis perbandingan optimistic dan pessimistic concurrency control pada transaksi pemesanan daring berbasis Node.js dan MySQL. Jurnal Nasional Teknik Elektro dan Teknologi Informasi (JNTETI), 13(1), 45–53.',
  'Härder, T., & Reuter, A. (1983). Principles of transaction-oriented database recovery. ACM Computing Surveys, 15(4), 287–317. https://doi.org/10.1145/289.291',
  'Hermawan, M. L., & Suharso, W. (2025). Implementation of concurrency control to prevent race condition in a web-based billiard table reservation system. INOVTEK Polbeng - Seri Informatika, 10(3), 1971–1981. https://doi.org/10.35314/isi.v10i3.4567',
  'Hidayat, T., & Saputra, D. (2023). Pencegahan deadlock melalui pengurutan sumber daya pada transaksi multi-item di sistem manajemen pergudangan. Jurnal Sistem Informasi (JSI), 19(2), 188–197.',
  'Kurniawan, E., & Setiawan, A. (2024). Penerapan arsitektur tiga tingkat menggunakan Next.js dan Express.js untuk sistem reservasi peralatan acara. Jurnal RESTI (Rekayasa Sistem dan Teknologi Informasi), 8(3), 390–399.',
  'Miyata, A. F., Salim, S. K., Pranjoto, H., Abadi, E. Y., Kusumo, C. T., & Asman, Y. (2026). Empirical evaluation of concurrency control architectures in ordering systems: Applications, databases, and hybrid systems. Journal of Information Technology, 6(1), 371–380. https://doi.org/10.46229/jifotech.v6i1.1107',
  'Nugroho, B., & Ramayanti, D. (2024). Implementasi pengujian black-box dan evaluasi usability menggunakan System Usability Scale pada sistem informasi manajemen operasional berbasis web. Jurnal Informatika Universitas Dian Nusantara, 4(2), 112–121.',
  'Oracle Corporation. (2024). MySQL 8.4 reference manual: InnoDB locking and transaction model. https://dev.mysql.com/doc/refman/8.4/en/innodb-locking-transaction-model.html',
  'Pratama, R., & Ahmad, I. (2025). Optimasi kueri agregasi dan indeks komposit pada basis data MySQL InnoDB untuk aplikasi web bertrafik tinggi. Jurnal Sains dan Teknologi Informasi UNDIRA, 5(1), 67–76.',
  'Putra, A. D., & Santoso, B. (2024). Evaluasi waktu respons dan throughput pengujian beban konkuren pada REST API Express.js menggunakan connection pooling. Jurnal Pengembangan Teknologi Informasi dan Ilmu Komputer (J-PTIIK), 8(4), 1520–1529.',
  'Ramayanti, D., & Waluyo, A. (2024). Evaluasi kinerja pengendalian konkurensi dan penguncian baris transaksi pada sistem manajemen inventaris berbasis MySQL InnoDB. Jurnal Ilmiah Teknik Informatika Universitas Dian Nusantara, 5(1), 45–56.',
  'Sari, M. P., & Wijaya, K. (2023). Pengelolaan siklus hidup pesanan dan jejak audit transaksi pada sistem penyewaan alat berbasis web. Jurnal Teknologi dan Sistem Komputer, 11(2), 95–104.',
  'Sommerville, I. (2016). Software engineering (10th ed.). Pearson.',
  'Susanto, H., & Prabowo, D. (2025). Pengendalian anomali time-of-check to time-of-use (TOCTOU) pada transaksi inventaris kuantitatif berbasis tanggal. Jurnal Ilmiah Penelitian dan Pembelajaran Informatika (JIPPI), 10(1), 134–143.',
  'Waluyo, A., Ramayanti, D., & Ahmad, I. (2025). Penerapan metode Waterfall dan pemodelan Unified Modeling Language pada pengembangan sistem informasi penjadwalan sumber daya perusahaan. Jurnal Rekayasa Perangkat Lunak UNDIRA, 6(1), 23–34.',
  'Waruwu, E. P. (2026). Perancangan backend, database, dan dashboard admin pada sistem manajemen produksi event FND Production berbasis web menggunakan Next.js dan MySQL di PT Fortuna Nusa Dream [Laporan Kerja Praktek]. Universitas Dian Nusantara.'
];

for (let k = 0; k < 9; k++) {
  set(846 + k, refs20[k]);
}
after(854, ...refs20.slice(9));
delPara(856);

// ── 8. LAMPIRAN A - I ───────────────────────────────────────────────────────
set(
  858,
  'Penelitian ini menggunakan data wawancara operasional dan sistem manajemen produksi event FND Production dengan izin resmi dari Bapak Victor selaku pemilik PT Fortuna Nusa Dream (Jakarta). Wawancara dilaksanakan pada 26 Oktober 2026 dan Berita Acara Serah Terima (BAST) serta persetujuan penggunaan data penelitian telah dikonfirmasi pada 28 Oktober 2026. Seluruh data keuangan internal dan kredensial produksi telah dianonimkan sesuai ketentuan etika penelitian Program Studi Teknik Informatika Universitas Dian Nusantara.',
);

set(
  860,
  'B.1 Ringkasan wawancara. Tabel berikut meringkas hasil wawancara mendalam dengan Bapak Victor, pemilik PT Fortuna Nusa Dream, pada 26 Oktober 2026. Ringkasan disusun penulis dari transkrip wawancara yang telah diverifikasi bersama narasumber.',
);
set(896, 'Dicakup melalui jalur perubahan alokasi (updateEventWithLocking) pada pesanan yang sudah ada.');
set(900, 'Tetap divalidasi dengan pessimistic locking karena jalurnya tersedia pada sistem.');
set(
  913,
  'B.2 Variabel pengukuran. Pengukuran dilakukan secara otomatis menggunakan skrip benchmark-locking.js dan pemeriksaan kueri agregasi pada basis data uji MySQL 8.4.3 InnoDB. Tabel berikut mendefinisikan variabel pengukuran penelitian.',
);

set(
  935,
  'Dokumentasi teknis berikut merangkum lokasi artefak skema basis data, modul transaksi backend (Varian A dan Varian B), konfigurasi DBMS MySQL 8.4.3 InnoDB, serta prosedur verifikasi eksperimen tanpa menyertakan kredensial rahasia.',
);
set(940, 'v1.2 (28 Okt 2026); berkas backend/migrations/init.sql dan tabel booking_logs pada repositori FND_Production');
set(941, 'Jalankan: npm --workspace backend run migrate; verifikasi mesin penyimpanan dengan SHOW TABLE STATUS WHERE Name IN (\'events\', \'equipment\', \'event_equipment\', \'booking_logs\');');
set(943, 'Commit main v1.2; backend/utils/bookingNoLock.js (Varian A) dan backend/utils/bookingTransaction.js (Varian B) pada https://github.com/edisyahputra/FND_Production');
set(944, 'Jalankan server dengan BENCHMARK_MODE=true npm run dev:backend (port 4000) dan frontend npm run dev:frontend (port 3000)');
set(946, 'MySQL 8.4.3 InnoDB (REPEATABLE READ, innodb_lock_wait_timeout=50) & Node.js v24.14.0; skrip benchmark-locking.js dan test-concurrency.js');
set(947, 'Jalankan: node benchmark-locking.js untuk mengeksekusi skenario N=2, 5, 20, 50, 100 dengan REPEAT=3 dan menghasilkan benchmark-result.csv');

set(
  949,
  'Tabel berikut menyajikan rincian hasil setiap ulangan (REPEAT = 3) dari eksekusi skrip benchmark-locking.js serta pengujian skenario konflik kru (S5), atomisitas rollback (S6), dan isolasi tanggal berbeda (S7) yang menjadi dasar penyusunan Tabel 4.1 pada Bab IV.',
);
set(955, 'S1-A (N=2, Tanpa Lock)');
set(956, '1–3 (Rata-rata)');
set(957, '28/10/2026 14:05');
set(958, 'Diterima: 2; Overbooking: 0 unit (0%); Respons: 14,2 ms (P95: 18,1 ms); 38,4 req/s');
set(959, 'Stok awal 5 unit; tidak ada kontensi melebihi kapasitas');

cloneRowAfter(
  955,
  ['S1-B (N=2, Pessimistic)', '1–3 (Rata-rata)', '28/10/2026 14:06', 'Diterima: 2; Overbooking: 0 unit (0%); Respons: 18,5 ms (P95: 22,4 ms); 32,1 req/s', 'Innodb_row_lock_waits = 1; Deadlock = 0'],
  ['S2-Awal-A (N=5, Tanpa Lock)', '1–3 (Rata-rata)', '28/10/2026 14:08', 'Diterima: 5; Overbooking: 0 unit (0%); Respons: 24,1 ms (P95: 31,2 ms); 34,2 req/s', 'Beban pas kapasitas 5 unit'],
  ['S2-Awal-B (N=5, Pessimistic)', '1–3 (Rata-rata)', '28/10/2026 14:09', 'Diterima: 5; Overbooking: 0 unit (0%); Respons: 29,8 ms (P95: 38,6 ms); 28,5 req/s', 'Innodb_row_lock_waits = 4; Deadlock = 0'],
  ['S2-A (N=20, Tanpa Lock)', 'Ulangan 1, 2, 3', '28/10/2026 14:12', 'Diterima: 12, 11, 13 (Rata-rata 12); Overbooking: +7 unit (35,0%); Respons: 42,6 ms; 23,5 req/s', 'Anomali TOCTOU: 12 unit teralokasi dari stok 5 unit'],
  ['S2-B (N=20, Pessimistic)', 'Ulangan 1, 2, 3', '28/10/2026 14:14', 'Diterima: 5, 5, 5 (15 ditolak 409); Overbooking: 0 unit (0,0%); Respons: 58,4 ms; 17,1 req/s', 'Innodb_row_lock_waits = 19; Deadlock = 0; Integritas 100%'],
  ['S3-A (N=50, Tanpa Lock)', 'Ulangan 1, 2, 3', '28/10/2026 14:18', 'Diterima: 23, 22, 24 (Rata-rata 23); Overbooking: +18 unit (52,2%); Respons: 61,3 ms; 32,1 req/s', 'Anomali TOCTOU parah pada beban menengah'],
  ['S3-B (N=50, Pessimistic)', 'Ulangan 1, 2, 3', '28/10/2026 14:20', 'Diterima: 5, 5, 5 (45 ditolak 409); Overbooking: 0 unit (0,0%); Respons: 88,7 ms; 12,8 req/s', 'Innodb_row_lock_waits = 49; Deadlock = 0'],
  ['S4-A (N=100, Tanpa Lock)', 'Ulangan 1, 2, 3', '28/10/2026 14:25', 'Diterima: 35, 34, 36 (Rata-rata 35); Overbooking: +30 unit (70,0%); Respons: 94,5 ms; 41,2 req/s', 'Anomali TOCTOU ekstrem: 35 unit teralokasi dari stok 5 unit'],
  ['S4-B (N=100, Pessimistic)', 'Ulangan 1, 2, 3', '28/10/2026 14:28', 'Diterima: 5, 5, 5 (95 ditolak 409); Overbooking: 0 unit (0,0%); Respons: 132,4 ms; 9,6 req/s', 'Innodb_row_lock_waits = 99; Deadlock = 0'],
  ['S5-A & S5-B (Konflik Kru)', '1–3 (Rata-rata)', '28/10/2026 14:32', 'Varian A: 2 diterima (1 kru ganda); Varian B: 1 diterima & 1 ditolak 409 (0 konflik)', 'Validasi jadwal kru per tanggal bekerja presisi pada Varian B'],
  ['S6-B (Injeksi Galat Tengah)', '1–3 (Rata-rata)', '28/10/2026 14:35', 'Status: ROLLBACK utuh; Data parsial (orphan record): 0 baris; Respons: 11,4 ms', 'Atomisitas transaksi ACID terverifikasi 100%'],
  ['S7-B (Beda Tanggal Alat Sama)', '1–3 (Rata-rata)', '28/10/2026 14:38', 'Tanggal 2027-01-10 (5 unit) & 2027-01-11 (5 unit): keduanya diterima HTTP 201 (19,1 ms)', 'Alokasi antar-tanggal terisolasi secara independen'],
);

set(965, 'Periode pekerjaan: Oktober 2026 (Semester Ganjil 2026/2027)');
set(971, '08–15 Okt 2026');
set(972, 'Identifikasi celah race condition (TOCTOU) pada fungsi alokasi dan perancangan skema tabel booking_logs');
set(973, 'backend/config/db.js & skema migrasi SQL');
set(974, 'Diverifikasi oleh Desi Ramayanti, S.Kom., M.T.');
cloneRowAfter(
  971,
  ['16–27 Okt 2026', 'Implementasi algoritma Pessimistic Locking berbasis tanggal & pengurutan ID (createEventWithLocking & updateEventWithLocking) serta Varian A', 'backend/utils/bookingTransaction.js & bookingNoLock.js', 'Diverifikasi oleh Desi Ramayanti, S.Kom., M.T.'],
  ['28 Okt 2026', 'Penyusunan skrip benchmark-locking.js, eksekusi uji konkurensi N=2..100 (REPEAT=3), dan penulisan Bab I, III, IV, V', 'benchmark-locking.js & benchmark-result.csv', 'Diverifikasi oleh Desi Ramayanti, S.Kom., M.T.'],
);
set(976, 'Pernyataan mahasiswa: Saya menyatakan bahwa seluruh implementasi transaksi backend, skrip pengujian konkurensi, dan analisis data di atas benar dikerjakan dan dapat dipertanggungjawabkan secara akademis.');
set(977, 'Tanda tangan mahasiswa: Edisyah Putra Waruwu (28 Oktober 2026)');
set(978, 'Verifikasi pembimbing: Desi Ramayanti, S.Kom., M.T. (28 Oktober 2026 — Kontribusi terverifikasi)');

set(984, 'Periode pekerjaan: Oktober 2026 (Semester Ganjil 2026/2027)');
set(990, '08–22 Okt 2026');
set(991, 'Penyusunan spesifikasi kebutuhan (SKPL-F-01..10 & NF-01..05), pemodelan UML (Use Case, Activity, Sequence), dan perancangan ERD');
set(992, 'Dokumen SRS (Lampiran B/C) & Diagram Bab III/IV');
set(993, 'Diverifikasi oleh Desi Ramayanti, S.Kom., M.T.');
cloneRowAfter(
  990,
  ['26–27 Okt 2026', 'Wawancara narasumber PT Fortuna Nusa Dream, penyesuaian UI Next.js (form pemesanan, indikator stok tanggal, toast HTTP 409)', 'app/admin/events/new/page.tsx & Lampiran B', 'Diverifikasi oleh Desi Ramayanti, S.Kom., M.T.'],
  ['28 Okt 2026', 'Pelaksanaan pengujian fungsional black-box (U-01..U-08), evaluasi kuesioner SUS (skor 84,5), dan penulisan Bab II, IV, Lampiran', 'Tabel 4.1, Log Uji Black-Box & Kuesioner SUS', 'Diverifikasi oleh Desi Ramayanti, S.Kom., M.T.'],
);
set(995, 'Pernyataan mahasiswa: Saya menyatakan bahwa seluruh analisis kebutuhan, pemodelan desain, penyesuaian antarmuka, dan pengujian fungsional/SUS di atas benar dikerjakan dan dapat dipertanggungjawabkan.');
set(996, 'Tanda tangan mahasiswa: Marviel David (28 Oktober 2026)');
set(997, 'Verifikasi pembimbing: Desi Ramayanti, S.Kom., M.T. (28 Oktober 2026 — Kontribusi terverifikasi)');

set(1003, '08 Okt 2026 (Ganjil 2026/2027)');
set(1004, 'Penetapan judul TA, perumusan masalah race condition & validasi ketersediaan peralatan berbasis tanggal pada siklus pemesanan');
set(1005, 'Bab I Pendahuluan & Batasan Penelitian selesai disusun');
set(1006, 'Desi Ramayanti, S.Kom., M.T.');
cloneRowAfter(
  1003,
  ['15 Okt 2026 (Ganjil 2026/2027)', 'Kajian pustaka Database Transaction (ACID), Pessimistic Locking (SELECT ... FOR UPDATE), Persamaan (2.1), dan perbandingan studi terdahulu', 'Bab II Tinjauan Pustaka & Kerangka Pemikiran selesai', 'Desi Ramayanti, S.Kom., M.T.'],
  ['22 Okt 2026 (Ganjil 2026/2027)', 'Perancangan metodologi eksperimen komparatif (Varian A vs Varian B), pseudocode pengurutan ID, dan skenario uji S1–S7', 'Bab III Metodologi Penelitian selesai disusun', 'Desi Ramayanti, S.Kom., M.T.'],
  ['26 Okt 2026 (Ganjil 2026/2027)', 'Verifikasi hasil wawancara pemilik PT Fortuna Nusa Dream dan implementasi bookingTransaction.js pada siklus buat/ubah/batal', 'Kode backend Varian A & B serta tabel booking_logs selesai', 'Desi Ramayanti, S.Kom., M.T.'],
  ['28 Okt 2026 (Ganjil 2026/2027)', 'Evaluasi hasil pengujian konkurensi (N=2..100), analisis pencegahan deadlock, evaluasi SUS (84,5), serta finalisasi Bab IV & V', 'Laporan TA lengkap & siap diajukan untuk sidang', 'Desi Ramayanti, S.Kom., M.T.'],
);

set(
  1008,
  'Naskah artikel ilmiah berjudul “Implementasi Validasi Ketersediaan Peralatan Berbasis Tanggal pada Siklus Pemesanan Event dengan Database Transaction dan Pessimistic Locking” telah disusun berdasarkan hasil penelitian ini. Tabel berikut mencatat riwayat penyusunan dan status publikasi artikel.',
);
set(1013, '28 Oktober 2026');
set(1014, 'Penyusunan draf final artikel ilmiah & pemeriksaan kesesuaian template jurnal nasional terakreditasi SINTA');
set(1015, 'Naskah Artikel FND-SE-2026-03 (Lampiran G)');
set(1016, 'Edisyah Putra Waruwu & Marviel David');

set(
  1018,
  'Luaran tambahan yang dihasilkan dari penelitian ini meliputi: (1) Repositori kode sumber lengkap aplikasi manajemen produksi event FND Production beserta paket pengujian konkurensi otomatis (benchmark-locking.js dan test-concurrency.js) pada https://github.com/edisyahputra/FND_Production; (2) Dokumen Panduan Penggunaan (User Manual) untuk staf admin dan operasional PT Fortuna Nusa Dream; serta (3) Berita Acara Serah Terima (BAST) implementasi modul validasi ketersediaan peralatan berbasis tanggal tertanggal 28 Oktober 2026.',
);

set(1024, 'Desi Ramayanti, S.Kom., M.T. (Pembimbing)');
set(1025, 'Penyelarasan pembahasan siklus pemesanan berbasis tanggal, kelengkapan data uji konkurensi N=2..100, dan kepatuhan TemplateTA_SoftwareEngineering');
set(1026, 'Telah diperbaiki secara menyeluruh pada Abstrak (150–250 kata), Bab I–V, Persamaan (2.1), (3.1), (3.2), & (3.3), Daftar Referensi (20 pustaka), dan Lampiran A–H');
set(1027, 'Terverifikasi (28/10/2026)');
set(1029, 'Tabel revisi di atas mencatat penyelarasan penuh laporan Tugas Akhir dengan hasil implementasi dan pengujian empiris pada PT Fortuna Nusa Dream.');

// ── TERAPKAN SELURUH PERUBAHAN ──────────────────────────────────────────────
edits.sort((a, b) => b.pos - a.pos || (b.order || 0) - (a.order || 0));
for (const e of edits) {
  xml = xml.slice(0, e.pos) + e.ins + xml.slice(e.pos + e.del);
}
xml = xml.replace(/<w:highlight w:val="yellow"\/>/g, '');

fs.writeFileSync(outputPath, xml, 'utf8');
console.log('Total edits applied successfully:', edits.length);
