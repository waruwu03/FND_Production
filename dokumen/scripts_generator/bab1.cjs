// generator/bab1.cjs
const { p, h1, h2, table } = require('./helpers.cjs');

function getBab1() {
  let out = '';

  out += h1('BAB I\nPENDAHULUAN');

  // 1.1 Latar Belakang Masalah
  out += h2('1.1 Latar Belakang Masalah');
  out += p('Penyelenggaraan event modern, seperti konser musik, resepsi pernikahan, festival seni, dan konferensi perusahaan berskala besar, sangat bergantung pada koordinasi dan ketersediaan sumber daya produksi yang terbatas. Salah satu elemen produksi paling krusial adalah tata cahaya panggung (stage lighting). PT Fortuna Nusa Dream (dikenal secara komersial sebagai FND Production) adalah perusahaan penyedia jasa penyewaan sistem pencahayaan panggung profesional dan manajemen teknis acara yang beroperasi di wilayah Jakarta, Bogor, Depok, Tangerang, dan Bekasi (Jabodetabek). Dalam menjalankan operasional hariannya, PT Fortuna Nusa Dream mengelola berbagai inventaris bernilai tinggi dengan kapasitas terbatas, seperti moving head beam 230W, moving head spot/wash, LED PAR 54x3W RGBW, fresnel LED 300W, profile spotlight, followspot 330W, strobe light, mesin efek kabut (haze/dry ice), hingga konsol pengontrol digital DMX GrandMA2.');
  out += p('Karakteristik utama dari bisnis penyewaan peralatan produksi event adalah keterikatan alokasi sumber daya terhadap dimensi waktu atau tanggal pelaksanaan acara. Peralatan yang disewa untuk sebuah festival pada hari Sabtu di suatu lokasi tidak dapat digunakan pada waktu yang sama di lokasi lain, kecuali jumlah stok fisik di gudang masih mencukupi untuk memenuhi kedua permintaan tersebut secara bersamaan. Berdasarkan hasil wawancara mendalam dengan pimpinan operasional PT Fortuna Nusa Dream pada 26 Oktober 2026, perusahaan rata-rata menangani 1 hingga 3 klien dalam satu hari pada akhir pekan (weekend peak). Pada proses operasional sebelumnya yang berjalan secara parsial dan manual, pencatatan jadwal event dilakukan melalui aplikasi perpesanan WhatsApp dan spreadsheet (Google Sheets / Microsoft Excel) yang terpisah dari pencatatan stok fisik di gudang penyimpanan.');
  out += p('Proses manual tersebut menimbulkan inefisiensi dan risiko operasional yang signifikan. Setiap kali ada calon klien yang mengajukan penawaran, staf admin harus memeriksa buku jadwal kalender secara manual, menanyakan ketersediaan unit ke tim logistik gudang, dan menghitung sisa alat secara manual. Proses ini memakan waktu rata-rata 15 hingga 30 menit per pertanyaan penawaran. Lebih berbahaya lagi, ketika dua admin operasional atau satu admin dan satu klien memproses pemesanan untuk tanggal yang sama secara berdekatan, verifikasi manual sering kali gagal mendeteksi bentrok jadwal sebelum pesanan dikonfirmasi.');
  out += p('Pengembangan sistem manajemen produksi event berbasis web (FND Production System) menggunakan arsitektur modern (Express.js, Next.js, dan basis data relasional MySQL) bertujuan mendigitalisasi dan memusatkan seluruh alur operasional tersebut ke dalam satu sistem terintegrasi. Namun, migrasi dari sistem manual ke sistem web terdistribusi memunculkan tantangan baru di bidang rekayasa perangkat lunak, yaitu risiko persaingan data (race condition) dan ketidakkonsistenan alokasi sumber daya saat terjadi akses bersamaan (concurrent access).');
  out += p('Pada fungsi pembuatan pemesanan event (event booking cycle), alur kerja aplikasi secara umum melibatkan tiga tahapan sekuensial: (1) membaca jumlah stok alat yang tersedia di basis data, (2) memeriksa apakah sisa stok mencukupi untuk tanggal yang diminta, dan (3) menyimpan alokasi peminjaman baru serta mengurangi kuantitas stok. Celah kritis terjadi apabila dua atau lebih permintaan pemesanan masuk ke server API dalam selang waktu milidetik yang hampir bersamaan untuk peralatan yang sama pada tanggal acara yang sama. Jika fungsi pemeriksaan ketersediaan hanya menggunakan query pembacaan biasa (SELECT non-locking), kedua permintaan akan membaca angka stok yang sama sebelum salah satunya selesai menyimpan data ke tabel. Kondisi anomali ini dikenal dalam teori rekayasa perangkat lunak sebagai Time-Of-Check to Time-Of-Use (TOCTOU). Akibatnya, kedua transaksi menganggap stok masih tersedia dan meloloskan alokasi, yang menyebabkan total peralatan yang dialokasikan melebihi kapasitas fisik gudang yang sebenarnya, atau dikenal dengan istilah overbooking (double booking).');
  out += p('Tinjauan kode sumber awal pada fungsi alokasi pembuatan event di sistem FND Production memperlihatkan adanya kelemahan struktural pada tingkat basis data. Pemeriksaan ketersediaan peralatan dijalankan menggunakan query SELECT biasa tanpa penguncian baris (row-level locking), dan query pembaruan stok menggunakan ekspresi "UPDATE equipment SET available_stock = GREATEST(available_stock - ?, 0)". Logika GREATEST memastikan nilai kolom available_stock tidak pernah menjadi negatif pada tabel inventaris. Meskipun tampak aman secara visual pada antarmuka admin, mekanisme ini justru menyamarkan terjadinya overbooking, karena pelampauan kapasitas tidak dapat dideteksi dari kolom stok, melainkan baru terungkap jika dilakukan agregasi penjumlahan (SUM) pada tabel relasi peminjaman (event_equipment).');
  out += p('Dampak dari terjadinya overbooking pada industri produksi acara sangat fatal. Berbeda dengan kekurangan kru yang dalam batas toleransi tertentu masih dapat dibantu oleh rekanan freelance, kekurangan peralatan tata cahaya di panggung tidak dapat ditoleransi oleh penyelenggara acara. Ketiadaan lighting yang telah dijanjikan dalam kontrak kontrak kerjasama dapat membatalkan pertunjukan langsung, merusak citra profesional PT Fortuna Nusa Dream, dan menimbulkan tuntutan ganti rugi hukum dari pihak klien. Apabila overbooking baru disadari beberapa hari sebelum acara, perusahaan terpaksa melakukan sub-rental darurat ke vendor kompetitor dengan harga sewa yang jauh lebih tinggi daripada tarif sewa ke klien, yang menyebabkan kerugian finansial langsung hingga 30–50% dari total nilai kontrak.');
  out += p('Penelitian terdahulu telah mengkaji pengendalian konkurensi pada domain reservasi. Hermawan dan Suharso (2025) menerapkan kontrol transaksi pada sistem pemesanan meja biliar berbasis web dan membuktikan bahwa transaksi mampu menolak permintaan yang bertabrakan dari 10 percobaan serentak. Namun, penelitian tersebut hanya meneliti objek sumber daya tunggal yang bersifat biner (meja biliar berstatus kosong atau terisi). Miyata et al. (2026) membandingkan arsitektur pengendalian konkurensi pada sistem pemesanan berskala mikro (microservices) dan melaporkan bahwa pengamanan pada lapisan aplikasi masih menghasilkan double booking, sedangkan kendala di tingkat basis data menjamin integritas data meskipun menurunkan throughput puncak hingga 18,1 request per second (rps). Namun, penelitian-penelitian tersebut belum secara spesifik mengkaji penguncian baris eksplisit (pessimistic locking) di dalam transaksi basis data relasional yang melibatkan banyak jenis inventaris (multi-item equipment) dengan kapasitas kuantitas berbeda yang terikat pada kalender tanggal pelaksanaan.');
  out += p('Guna menutup kesenjangan teknis tersebut, proyek Capstone ini menerapkan pendekatan Database Transaction yang dikombinasikan dengan Pessimistic Locking (SELECT ... FOR UPDATE) pada mesin penyimpanan MySQL InnoDB. Pendekatan ini menjamin bahwa saat sebuah transaksi memeriksa ketersediaan peralatan pada tanggal tertentu, baris data inventaris yang bersangkutan dikunci secara eksklusif (exclusive lock). Transaksi konkuren lain yang berusaha mengakses peralatan yang sama dipaksa menunggu (wait state) dalam antrean hingga transaksi pertama selesai melakukan COMMIT (jika valid) atau ROLLBACK (jika gagal/stok tidak cukup). Untuk mencegah terjadinya kondisi kebuntuan sistem (deadlock) saat beberapa transaksi memesan kombinasi alat yang saling silang, algoritma dilengkapi dengan strategi Deadlock Avoidance melalui pengurutan identifikasi peralatan secara konsisten (resource ordering / sorted IDs) sebelum proses penguncian dijalankan.');

  // 1.2 Rumusan Masalah
  out += h2('1.2 Rumusan Masalah');
  out += p('Berdasarkan latar belakang masalah yang telah diuraikan, rumusan masalah dalam penelitian Capstone Project ini adalah:');
  const rumusanList = [
    '1. Bagaimana merancang mekanisme validasi ketersediaan peralatan berbasis tanggal pada siklus pemesanan event di PT Fortuna Nusa Dream?',
    '2. Bagaimana mengimplementasikan Database Transaction dan Pessimistic Locking pada backend Express.js dan MySQL InnoDB untuk mencegah terjadinya overbooking saat multi-pengguna melakukan pemesanan secara bersamaan?',
    '3. Bagaimana performa sistem yang dihasilkan ditinjau dari integritas data (eliminasi overbooking), waktu respons (latency), throughput (transaksi per detik), dan pencegahan deadlock dibandingkan dengan implementasi tanpa penguncian?'
  ];
  for (const r of rumusanList) {
    out += p(r, { spacingAfter: 80, bold: false });
  }

  // 1.3 Tujuan dan Target Produk
  out += h2('1.3 Tujuan dan Target Produk');
  out += p('Tujuan yang ingin dicapai melalui pengerjaan proyek Capstone ini dirumuskan secara selaras dengan rumusan masalah:');
  const tujuanList = [
    '1. Menghasilkan rancangan alur bisnis, arsitektur teknis, dan algoritma validasi ketersediaan inventaris berbasis tanggal yang terintegrasi penuh dalam siklus pemesanan event (pembuatan event baru, perubahan/reschedule, dan pembatalan).',
    '2. Mengimplementasikan mekanisme kontrol konkurensi berbasis Database Transaction atomik dan Pessimistic Locking (SELECT ... FOR UPDATE) yang dilengkapi pengurutan ID peralatan guna meniadakan risiko race condition pada MySQL InnoDB.',
    '3. Menguji dan membuktikan efektivitas sistem secara empiris melalui pengujian beban konkurensi (stress testing) terukur guna memastikan tercapainya target integritas data 100% (0% overbooking) dan ketahanan terhadap deadlock.'
  ];
  for (const t of tujuanList) {
    out += p(t, { spacingAfter: 80 });
  }

  out += p('Adapun target produk terukur yang ditetapkan pada semester berjalan ini mencakup:');
  const targetList = [
    '• Target Fungsional: Sistem mampu memvalidasi ketersediaan peralatan secara real-time berdasarkan tanggal acara, menolak pemesanan yang melebihi kapasitas sisa dengan memberikan pesan galat deskriptif (HTTP 409 Conflict), serta mencatat log audit transaksi pemesanan pada tabel booking_logs.',
    '• Target Kualitas Integritas Data: Menghilangkan anomali overbooking hingga tingkat 0% pada simulasi pengujian serentak hingga 100 permintaan bersamaan.',
    '• Target Keandalan Concurrency: Tingkat kejadian deadlock bernilai 0 (nol) melalui penerapan strict resource ordering.',
    '• Target Performa Sistem: Waktu respons rata-rata untuk pembuatan pemesanan event dengan penguncian baris berada di bawah 150 milidetik pada pengujian beban produksi lokal.'
  ];
  for (const tg of targetList) {
    out += p(tg, { spacingAfter: 60, italic: true });
  }

  // 1.4 Ruang Lingkup dan Batasan
  out += h2('1.4 Ruang Lingkup dan Batasan');
  out += p('Agar penelitian dan implementasi perangkat lunak tetap terfokus pada penyelesaian masalah inti dalam batasan waktu satu semester transisi, ditetapkan ruang lingkup dan batasan sebagai berikut:');
  const lingkupList = [
    '1. Pengguna dan Peran (Actors): Sistem mencakup dua peran pengguna utama, yaitu Administrator Operasional PT Fortuna Nusa Dream (memiliki hak penuh membuat, mengubah, menyetujui, dan membatalkan alokasi event) dan Klien (dapat melihat katalog peralatan dan mengajukan permintaan pemesanan acara).',
    '2. Siklus Pemesanan (Booking Lifecycle): Siklus hidup pemesanan event yang dicakup meliputi pembuatan pemesanan baru (create event with equipment allocation), pembaruan data pemesanan (rescheduling tanggal atau perubahan kuantitas alat), dan pembatalan/penyelesaian event yang mengembalikan ketersediaan stok.',
    '3. Entitas Sumber Daya: Fokus analisis ketersediaan kuantitatif berbasis tanggal diarahkan pada peralatan tata cahaya panggung (equipment) sebagai sumber daya utama yang memiliki batas fisik absolut di gudang. Penugasan kru teknis diakomodasi sebagai validasi ketersediaan jadwal biner (kru tidak boleh bertugas di lebih dari satu event aktif pada tanggal yang sama).',
    '4. Platform dan Lingkungan Teknologi: Implementasi backend dibangun menggunakan Node.js (v24 LTS) dengan framework Express.js dan pustaka mysql2/promise; frontend admin dibangun menggunakan Next.js 14 App Router, TypeScript, dan Tailwind CSS; basis data menggunakan MySQL Community Server versi 8.0 dengan mesin penyimpanan InnoDB bertransaksi standar ACID (isolation level: REPEATABLE READ).',
    '5. Batasan Sistem: Sistem tidak mencakup integrasi pembayaran otomatis melalui pihak ketiga (payment gateway), pelacakan armada kendaraan gudang secara real-time via GPS, serta perhitungan depresiasi finansial nilai buku aset peralatan.'
  ];
  for (const l of lingkupList) {
    out += p(l, { spacingAfter: 80 });
  }

  // 1.5 Manfaat Produk
  out += h2('1.5 Manfaat Produk');
  out += p('Pengembangan produk perangkat lunak ini diharapkan memberikan manfaat teoretis dan praktis, antara lain:');
  out += p('1. Manfaat Teoretis dan Akademis:\nMemberikan kontribusi konkret dalam khazanah rekayasa perangkat lunak mengenai implementasi Concurrency Control pada arsitektur sistem berbasis web, khususnya perbandingan empiris antara sistem tanpa penguncian (non-locking) dan sistem dengan penguncian pesimistik (pessimistic locking) pada pengelolaan inventaris multi-sumber daya yang bergantung pada dimensi tanggal.', { spacingAfter: 100 });
  out += p('2. Manfaat Praktis bagi PT Fortuna Nusa Dream:\na. Mengeliminasi 100% risiko overbooking atau alokasi ganda peralatan, sehingga melindungi reputasi profesional perusahaan dan mencegah kerugian finansial akibat biaya sewa darurat ke vendor rekanan.\nb. Mengotomatisasi dan mempercepat proses verifikasi ketersediaan peralatan dari 15–30 menit menjadi instan (< 1 detik), meningkatkan produktivitas admin operasional dalam merespons penawaran klien.\nc. Menyediakan catatan audit transaksi pemesanan (booking logs) yang akurat dan transparan untuk memudahkan pelacakan histori operasional dan evaluasi utilisasi inventaris.', { spacingAfter: 120 });

  return out;
}

module.exports = { getBab1 };

