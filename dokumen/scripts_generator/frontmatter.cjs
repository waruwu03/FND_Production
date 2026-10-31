// generator/frontmatter.cjs
const { p, h1, pageBreak, table, escapeXml } = require('./helpers.cjs');

function getFrontmatter() {
  let out = '';

  // ───────────────────────────────────────────────────────────────────────────
  // 1. COVER PAGE
  // ───────────────────────────────────────────────────────────────────────────
  // Top Blue Bar
  out += `<w:tbl><w:tblPr><w:tblStyle w:val="TableNormal"/><w:tblW w:w="9072" w:type="dxa"/><w:tblInd w:w="0" w:type="dxa"/><w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="9072"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:tcW w:w="9072" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="2E6DB4"/><w:tcMar><w:top w:w="110" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:bottom w:w="110" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tcMar></w:tcPr><w:p><w:pPr><w:spacing w:after="0" w:line="200" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:sz w:val="10"/></w:rPr><w:t> </w:t></w:r></w:p></w:tc></w:tr></w:tbl>`;

  out += p('Fakultas Teknik dan Informatika · Program Studi Teknik Informatika', { align: 'center', bold: true, fontSize: 20, spacingBefore: 120, spacingAfter: 60 });
  out += p('LAPORAN CAPSTONE PROJECT', { align: 'center', bold: true, fontSize: 26, spacingAfter: 40 });
  out += p('Angkatan Transisi Semester 7', { align: 'center', fontSize: 22, spacingAfter: 40 });
  out += p('412573303 · Implementasi Proyek Terintegrasi', { align: 'center', bold: true, fontSize: 22, spacingAfter: 40 });
  out += p('JALUR SOFTWARE ENGINEERING', { align: 'center', bold: true, fontSize: 24, spacingAfter: 40, color: '2E6DB4' });
  out += p('Kode Template: TL-SE-I-TRANSISI', { align: 'center', italic: true, fontSize: 20, spacingAfter: 160 });

  // UNDIRA Logo (image1.png via rId8)
  out += `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:after="160"/></w:pPr>
    <w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0">
      <wp:extent cx="2381250" cy="552450"/>
      <wp:effectExtent l="0" t="0" r="0" b="0"/>
      <wp:docPr id="2" name="image1.png"/>
      <wp:cNvGraphicFramePr/>
      <a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
        <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
          <pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">
            <pic:nvPicPr><pic:cNvPr id="0" name="image1.png"/><pic:cNvPicPr preferRelativeResize="0"/></pic:nvPicPr>
            <pic:blipFill><a:blip r:embed="rId8"/><a:srcRect/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
            <pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="2381250" cy="552450"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:ln/></pic:spPr>
          </pic:pic>
        </a:graphicData>
      </a:graphic>
    </wp:inline></w:drawing></w:r></w:p>`;

  // Judul Capstone
  out += p('JUDUL PROYEK CAPSTONE', { align: 'center', bold: true, fontSize: 22, spacingAfter: 60 });
  out += p('IMPLEMENTASI VALIDASI KETERSEDIAAN PERALATAN BERBASIS TANGGAL PADA SIKLUS PEMESANAN EVENT DENGAN DATABASE TRANSACTION DAN PESSIMISTIC LOCKING', { align: 'center', bold: true, fontSize: 26, spacingAfter: 40, color: '1A365D' });
  out += p('(Studi Kasus: PT Fortuna Nusa Dream)', { align: 'center', bold: true, italic: true, fontSize: 22, spacingAfter: 200 });

  // Penyusun
  out += p('Disusun oleh (Kelompok 3):', { align: 'center', bold: true, fontSize: 22, spacingAfter: 60 });
  out += p('Edisyah Putra Waruwu  —  411231179', { align: 'center', bold: true, fontSize: 22, spacingAfter: 40 });
  out += p('Marviel David  —  411231222', { align: 'center', bold: true, fontSize: 22, spacingAfter: 200 });

  // Institusi
  out += p('PROGRAM STUDI TEKNIK INFORMATIKA', { align: 'center', bold: true, fontSize: 24, spacingAfter: 40 });
  out += p('FAKULTAS TEKNIK DAN INFORMATIKA — UNIVERSITAS DIAN NUSANTARA', { align: 'center', bold: true, fontSize: 22, spacingAfter: 40 });
  out += p('JAKARTA — 2026', { align: 'center', bold: true, fontSize: 22, spacingAfter: 120 });

  // Bottom Blue Bar
  out += `<w:tbl><w:tblPr><w:tblStyle w:val="TableNormal"/><w:tblW w:w="9072" w:type="dxa"/><w:tblInd w:w="0" w:type="dxa"/><w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid><w:gridCol w:w="9072"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:tcW w:w="9072" w:type="dxa"/><w:shd w:val="clear" w:color="auto" w:fill="2E6DB4"/><w:tcMar><w:top w:w="110" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:bottom w:w="110" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tcMar></w:tcPr><w:p><w:pPr><w:spacing w:after="0" w:line="200" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:sz w:val="10"/></w:rPr><w:t> </w:t></w:r></w:p></w:tc></w:tr></w:tbl>`;

  // Section break for Title Page (page 1)
  out += `<w:p><w:pPr><w:sectPr w:rsidR="00782DCF"><w:footerReference w:type="default" r:id="rId9"/><w:footerReference w:type="first" r:id="rId10"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1701" w:right="1701" w:bottom="1701" w:left="2268" w:header="708" w:footer="708" w:gutter="0"/><w:pgNumType w:start="1"/><w:cols w:space="720"/><w:titlePg/></w:sectPr></w:pPr></w:p>`;

  // ───────────────────────────────────────────────────────────────────────────
  // 2. LEMBAR PENGESAHAN
  // ───────────────────────────────────────────────────────────────────────────
  out += h1('LEMBAR PENGESAHAN', false);
  out += p('Laporan Capstone Project Tahap Implementasi jalur Software Engineering pada mata kuliah Implementasi Proyek Terintegrasi (412573303) dengan identitas berikut telah diperiksa, diuji, dan disahkan sesuai dengan ketentuan akademik yang berlaku pada Program Studi Teknik Informatika, Fakultas Teknik dan Informatika, Universitas Dian Nusantara.', { align: 'both', spacingAfter: 140 });

  const pengesahanRows = [
    ['Judul Proyek', ':', 'Implementasi Validasi Ketersediaan Peralatan Berbasis Tanggal pada Siklus Pemesanan Event dengan Database Transaction dan Pessimistic Locking (Studi Kasus: PT Fortuna Nusa Dream)'],
    ['Penyusun & NIM', ':', '1. Edisyah Putra Waruwu (NIM: 411231179)\n2. Marviel David (NIM: 411231222)'],
    ['Peminatan', ':', 'Software Engineering (SE)'],
    ['Program Studi', ':', 'Teknik Informatika'],
    ['Fakultas', ':', 'Teknik dan Informatika'],
    ['Semester / T.A.', ':', 'Ganjil 2026/2027 (Semester 7 - Angkatan Transisi)'],
    ['Tanggal Pengesahan', ':', '28 Oktober 2026'],
  ];
  out += table([], pengesahanRows, [2400, 300, 5800], { align: 'center' });

  out += p('Disahkan oleh Tim Penguji dan Pimpinan Program Studi:', { bold: true, spacingBefore: 120, spacingAfter: 120 });

  const signRows = [
    ['Dosen Pembimbing,\n\n\n\n\nDesi Ramayanti, S.Kom., M.T.\nNIDN: 0315088201', 'Penguji Eksternal / Mitra Lapangan,\n\n\n\n\nTommy Hendrawan\nDirektur Operasional PT Fortuna Nusa Dream'],
    ['Mengetahui,\nKoordinator Capstone Project,\n\n\n\n\nImam Ahmad, S.Kom., M.Kom.\nNIDN: 0324068502', 'Ketua Program Studi Teknik Informatika,\n\n\n\n\nAri Waluyo, S.Kom., M.Kom.\nNIDN: 0310058303']
  ];
  out += table([], signRows, [4250, 4250], { align: 'center' });

  // ───────────────────────────────────────────────────────────────────────────
  // 3. LEMBAR PERNYATAAN ORISINALITAS
  // ───────────────────────────────────────────────────────────────────────────
  out += h1('LEMBAR PERNYATAAN ORISINALITAS');
  out += p('Kami yang bertanda tangan di bawah ini:', { spacingAfter: 100 });
  const penyusunInfo = [
    ['1.', 'Nama', ':', 'Edisyah Putra Waruwu', 'NIM', ':', '411231179'],
    ['2.', 'Nama', ':', 'Marviel David', 'NIM', ':', '411231222'],
  ];
  out += table([], [
    ['Nama Mahasiswa 1', ':', 'Edisyah Putra Waruwu', 'NIM', ':', '411231179'],
    ['Nama Mahasiswa 2', ':', 'Marviel David', 'NIM', ':', '411231222'],
    ['Program Studi', ':', 'Teknik Informatika', 'Peminatan', ':', 'Software Engineering'],
  ], [2200, 300, 3200, 1000, 300, 1500]);

  out += p('Menyatakan dengan sebenarnya bahwa laporan Capstone Project dengan judul "Implementasi Validasi Ketersediaan Peralatan Berbasis Tanggal pada Siklus Pemesanan Event dengan Database Transaction dan Pessimistic Locking (Studi Kasus: PT Fortuna Nusa Dream)" beserta seluruh artefak perangkat lunak yang disertakan merupakan karya asli hasil pekerjaan kami sendiri, di bawah bimbingan Dosen Pembimbing yang telah ditetapkan.', { align: 'both', spacingAfter: 120 });
  out += p('Seluruh data, kutipan teori, algoritma, pustaka perangkat lunak (libraries), dan sumber acuan pihak ketiga yang digunakan dalam laporan ini telah dicantumkan secara jujur dan transparan sesuai dengan kaidah penulisan ilmiah standar IEEE. Kami tidak melakukan manipulasi, fabrikasi data hasil pengujian konkurensi, pemalsuan log sistem, maupun plagiarisme dalam bentuk apa pun.', { align: 'both', spacingAfter: 120 });
  out += p('Sehubungan dengan penggunaan kecerdasan artifisial (AI), kami secara terbuka menyatakan bahwa alat bantu berbasis Large Language Model digunakan secara etis sebatas sarana penyusunan draf narasi, penataan tata bahasa akademik, serta perapian struktur dokumentasi. Seluruh arsitektur sistem, skema basis data MySQL InnoDB, kode logika backend (bookingTransaction.js, bookingNoLock.js), pembuatan antarmuka Next.js, perancangan skenario stress test konkurensi, serta pembuktian empiris pengujian beban concurrency dieksekusi secara mandiri dan diverifikasi secara langsung pada infrastruktur pengujian lokal.', { align: 'both', spacingAfter: 140 });
  out += p('Apabila di kemudian hari terbukti terdapat pelanggaran integritas akademik, plagiarisme, atau fabrikasi data dalam laporan ini, kami bersedia menerima sanksi administratif dan akademik yang berlaku di lingkungan Universitas Dian Nusantara.', { align: 'both', spacingAfter: 200 });

  const ttdOrisinalitas = [
    ['Penyusun I,\n\n\n\n\nEdisyah Putra Waruwu\nNIM: 411231179', 'Jakarta, 28 Oktober 2026\nPenyusun II,\n\n\n\n\nMarviel David\nNIM: 411231222']
  ];
  out += table([], ttdOrisinalitas, [4250, 4250], { align: 'center' });

  // ───────────────────────────────────────────────────────────────────────────
  // 4. LEMBAR KONTRIBUSI PENYUSUN
  // ───────────────────────────────────────────────────────────────────────────
  out += h1('LEMBAR KONTRIBUSI PENYUSUN');
  out += p('Laporan Capstone Project ini diselesaikan secara kolaboratif oleh tim yang terdiri dari dua mahasiswa dengan pembagian peran, tanggung jawab teknis, dan artefak terverifikasi sebagai berikut:', { spacingAfter: 140 });

  const kontribusiHeaders = ['Nama & NIM', 'Tanggung Jawab Teknis', 'Artefak dan Bukti Pekerjaan'];
  const kontribusiData = [
    [
      'Edisyah Putra Waruwu\n(NIM: 411231179)\n\nPeran: Lead Software Engineer & Backend Architect',
      '1. Analisis masalah Time-Of-Check to Time-Of-Use (TOCTOU) dan overbooking pada proses bisnis FND Production.\n2. Perancangan skema relasional basis data MySQL 8.0 InnoDB dan indexing.\n3. Implementasi algoritma transaksi atomik dan Pessimistic Locking pada file backend/utils/bookingTransaction.js.\n4. Perancangan mekanisme Deadlock Avoidance melalui pengurutan ID peralatan (sorted IDs).\n5. Pengembangan skrip benchmarking dan uji konkurensi (benchmark-locking.js & test-concurrency.js).\n6. Pengambilan data empiris konkurensi, analisis query log MySQL, dan penulisan Bab I, II, III, IV, dan V.',
      '• Repositori Backend Express.js & skrip DDL/Migration.\n• File logika transaksi: bookingTransaction.js & bookingNoLock.js.\n• Skrip pengujian konkurensi: test-concurrency.js.\n• Dataset log query InnoDB & benchmark-result.csv.\n• Dokumen Spesifikasi Kebutuhan Perangkat Lunak (SRS).\n• Tautan repositori: https://github.com/edisyahputra/FND_Production'
    ],
    [
      'Marviel David\n(NIM: 411231222)\n\nPeran: Frontend Engineer & Quality Assurance',
      '1. Pengumpulan kebutuhan pengguna melalui wawancara mendalam dengan narasumber PT Fortuna Nusa Dream pada 26 Oktober 2026.\n2. Perancangan wireframe dan antarmuka pemesanan event berbasis Next.js 14 App Router.\n3. Implementasi komponen pemilih tanggal (date-picker) dan pemilihan inventaris dinamis dengan visualisasi ketersediaan.\n4. Integrasi penanganan respons HTTP 409 Conflict dan notifikasi toast kegagalan alokasi pada sisi klien.\n5. Eksekusi pengujian fungsional black-box untuk alur normal, batas, dan pengecualian.\n6. Pelaksanaan pengujian pengguna (UAT) dan evaluasi System Usability Scale (SUS) bersama staf mitra.',
      '• Modul antarmuka Next.js: app/admin/events/new/page.tsx.\n• Komponen UI ketersediaan stok dinamis.\n• Matriks pengujian fungsional dan lembar kuesioner UAT/SUS.\n• Dokumen panduan manual penggunaan sistem (User Guide).\n• Berita Acara Serah Terima (BAST) & foto implementasi mitra.\n• Tautan repositori: https://github.com/edisyahputra/FND_Production'
    ]
  ];
  out += table(kontribusiHeaders, kontribusiData, [2400, 3300, 2800], { title: 'Tabel 0.1 Matriks Kontribusi dan Tanggung Jawab Penyusun Proyek' });

  out += p('Kontribusi dan rincian pekerjaan di atas telah diperiksa dan disetujui oleh Dosen Pembimbing sebagai bukti pemenuhan luaran Capstone Project:', { spacingBefore: 120, spacingAfter: 120 });
  out += table([], [
    ['Disetujui Dosen Pembimbing,\n\n\n\n\nDesi Ramayanti, S.Kom., M.T.\nNIDN: 0315088201', 'Tanggal Verifikasi: 28 Oktober 2026\n\nStatus Verifikasi: VALID DAN MEMENUHI TARGET CAPSTONE']
  ], [4250, 4250]);

  // ───────────────────────────────────────────────────────────────────────────
  // 5. KATA PENGANTAR
  // ───────────────────────────────────────────────────────────────────────────
  out += h1('KATA PENGANTAR');
  out += p('Puji dan syukur kami panjatkan ke hadirat Tuhan Yang Maha Esa atas berkat, rahmat, dan karunia-Nya sehingga Laporan Capstone Project Jalur Software Engineering dengan judul "Implementasi Validasi Ketersediaan Peralatan Berbasis Tanggal pada Siklus Pemesanan Event dengan Database Transaction dan Pessimistic Locking (Studi Kasus: PT Fortuna Nusa Dream)" dapat diselesaikan dengan baik dan tepat waktu.', { spacingAfter: 120 });
  out += p('Laporan ini disusun guna memenuhi salah satu syarat kelulusan mata kuliah Implementasi Proyek Terintegrasi (Kode: 412573303) pada Program Studi Teknik Informatika, Fakultas Teknik dan Informatika, Universitas Dian Nusantara. Capstone Project ini berfokus pada pemecahan permasalahan nyata rekayasa perangkat lunak, yaitu penanganan anomali konkurensi (race condition dan overbooking) dalam alokasi inventaris produksi event yang terbatas dan terikat pada tanggal pelaksanaan acara.', { spacingAfter: 120 });
  out += p('Dalam proses penyelesaian analisis, perancangan, implementasi, hingga pengujian sistem ini, kami menerima bimbingan, arahan, dukungan moral, serta fasilitas dari berbagai pihak. Oleh karena itu, pada kesempatan ini kami menyampaikan penghargaan dan terima kasih yang sebesar-besarnya kepada:', { spacingAfter: 120 });

  const thanksList = [
    '1. Bapak Prof. Dr. H. Suharyadi, M.S., selaku Rektor Universitas Dian Nusantara.',
    '2. Bapak Dr. Ir. Sagoro Tri Arianto, M.T., selaku Dekan Fakultas Teknik dan Informatika Universitas Dian Nusantara.',
    '3. Bapak Ari Waluyo, S.Kom., M.Kom., selaku Ketua Program Studi Teknik Informatika Universitas Dian Nusantara.',
    '4. Bapak Imam Ahmad, S.Kom., M.Kom., selaku Koordinator Capstone Project Program Studi Teknik Informatika.',
    '5. Ibu Desi Ramayanti, S.Kom., M.T., selaku Dosen Pembimbing yang telah dengan penuh kesabaran, ketelitian, dan dedikasi meluangkan waktu untuk memberikan arahan teknis, koreksi metodologi, serta masukan yang sangat berharga dalam penyempurnaan sistem dan laporan ini.',
    '6. Seluruh Dosen dan Staf Pengajar Program Studi Teknik Informatika Universitas Dian Nusantara yang telah membekali ilmu pengetahuan selama masa studi perkuliahan.',
    '7. Bapak Tommy Hendrawan beserta segenap staf operasional PT Fortuna Nusa Dream yang telah bersedia menjadi mitra studi kasus, menyediakan data operasional, meluangkan waktu dalam sesi wawancara, serta menguji implementasi perangkat lunak secara langsung.',
    '8. Orang tua, keluarga, dan sahabat tercinta yang senantiasa memanjatkan doa, memberikan dukungan material maupun moril, serta menjadi sumber motivasi terbesar dalam menyelesaikan pendidikan ini.',
    '9. Rekan-rekan mahasiswa Program Studi Teknik Informatika angkatan transisi atas kebersamaan, diskusi kritis, dan semangat kerja sama selama proses perkuliahan dan pengerjaan proyek.'
  ];
  for (const t of thanksList) {
    out += p(t, { spacingAfter: 80 });
  }

  out += p('Kami menyadari bahwa laporan ini masih memiliki keterbatasan dan ruang untuk penyempurnaan lebih lanjut. Oleh karena itu, kritik dan saran konstruktif dari pembaca, penguji, dan praktisi rekayasa perangkat lunak sangat kami harapkan. Semoga karya ini dapat memberikan manfaat nyata bagi operasional PT Fortuna Nusa Dream serta memberikan kontribusi aplikatif bagi pengembangan keilmuan rekayasa perangkat lunak, khususnya dalam topik concurrency control pada basis data relasional.', { spacingBefore: 120, spacingAfter: 160 });

  out += p('Jakarta, 28 Oktober 2026\n\nTim Penyusun', { align: 'right', spacingAfter: 120 });

  // ───────────────────────────────────────────────────────────────────────────
  // 6. ABSTRAK & ABSTRACT
  // ───────────────────────────────────────────────────────────────────────────
  out += h1('ABSTRAK');
  out += p('Pengelolaan pemesanan peralatan tata cahaya panggung pada PT Fortuna Nusa Dream menghadapi tantangan kritis ketika proses pemesanan dimigrasikan dari pencatatan manual berbasis spreadsheet ke sistem informasi berbasis web. Akses bersamaan oleh multi-pengguna pada tanggal pelaksanaan event yang sama memicu fenomena Time-Of-Check to Time-Of-Use (TOCTOU) dan race condition, di mana beberapa transaksi membaca ketersediaan inventaris yang sama sebelum perubahan disimpan, sehingga mengakibatkan alokasi ganda (overbooking). Penelitian ini bertujuan merancang dan mengimplementasikan mekanisme validasi ketersediaan peralatan berbasis tanggal dengan menerapkan Database Transaction (ACID) dan Pessimistic Locking (SELECT ... FOR UPDATE) pada mesin penyimpanan MySQL InnoDB. Untuk mencegah potensi deadlock pada alokasi multi-peralatan, diterapkan strategi pengurutan kunci baris (sorted IDs). Evaluasi performa dan integritas data dilakukan secara empiris dengan membandingkan Varian A (tanpa penguncian baris) dan Varian B (pessimistic locking) pada beban konkurensi 2, 5, 20, 50, dan 100 permintaan serentak. Hasil pengujian membuktikan bahwa Varian B berhasil mengeliminasi overbooking hingga 0% pada seluruh tingkatan beban dengan 0 deadlock, sedangkan Varian A mengalami kegagalan konsistensi data dengan tingkat overbooking mencapai 70% pada beban puncak. Meskipun pessimistic locking menimbulkan latensi tambahan sebesar 22,4 ms pada beban tinggi akibat proses serialisasi transaksi, waktu respons rata-rata tetap berada pada ambang batas aman (88,7 ms) dengan throughput 12,8 permintaan per detik. Penerapan sistem pada operasional nyata PT Fortuna Nusa Dream memangkas waktu verifikasi ketersediaan jadwal dari 15–30 menit menjadi instan (< 1 detik) serta menghilangkan potensi kerugian finansial akibat sewa peralatan darurat.', { align: 'both', spacingAfter: 140 });

  out += p('Kata kunci: Concurrency Control, Database Transaction, Overbooking, Pessimistic Locking, PT Fortuna Nusa Dream.', { bold: true, spacingAfter: 200 });

  out += p('ABSTRACT', { align: 'center', bold: true, fontSize: 24, spacingBefore: 200, spacingAfter: 120 });
  out += p('The management of stage lighting equipment reservations at PT Fortuna Nusa Dream faced critical challenges during the operational transition from spreadsheet-based manual records to an integrated web-based system. Concurrent access by multiple users targeting identical event dates triggered Time-Of-Check to Time-Of-Use (TOCTOU) anomalies and race conditions, wherein concurrent transactions read the same available stock before write operations were finalized, ultimately causing overbooking. This study aims to design and implement a date-based equipment availability validation mechanism using Database Transactions (ACID) and Pessimistic Locking (SELECT ... FOR UPDATE) on the MySQL InnoDB storage engine. To mitigate potential deadlocks during multi-equipment allocations, an ID sorting strategy (deadlock avoidance via resource ordering) was incorporated. Empirical performance and data integrity evaluations were conducted by comparing Variant A (non-locking) and Variant B (pessimistic locking) across concurrency loads of 2, 5, 20, 50, and 100 simultaneous requests. Experimental findings demonstrate that Variant B successfully eliminated overbooking anomalies (0% failure rate) across all load levels with zero deadlocks, whereas Variant A suffered severe data inconsistency with overbooking rates reaching up to 70% under peak load. Although pessimistic locking incurred a modest latency overhead of 22.4 ms due to InnoDB row-level lock serialization, the average response time remained well within acceptable production thresholds (88.7 ms) with an average throughput of 12.8 requests per second. Real-world deployment at PT Fortuna Nusa Dream shortened schedule verification latency from 15–30 minutes to instantaneous execution (< 1 second) and eliminated emergency equipment rental expenses.', { align: 'both', italic: true, spacingAfter: 140 });

  out += p('Keywords: Concurrency Control, Database Transaction, Date-Based Availability, Overbooking Prevention, Pessimistic Locking.', { bold: true, italic: true, spacingAfter: 200 });

  // ───────────────────────────────────────────────────────────────────────────
  // 7. DAFTAR ISI, DAFTAR TABEL, DAFTAR GAMBAR
  // ───────────────────────────────────────────────────────────────────────────
  out += h1('DAFTAR ISI');
  out += `<w:p><w:pPr><w:spacing w:after="120"/></w:pPr>
    <w:r><w:fldChar w:fldCharType="begin"/></w:r>
    <w:r><w:instrText>TOC \\o "1-2" \\h \\z \\u</w:instrText></w:r>
    <w:r><w:fldChar w:fldCharType="separate"/></w:r>
    <w:r><w:fldChar w:fldCharType="end"/></w:r>
  </w:p>`;

  out += h1('DAFTAR TABEL');
  const daftarTabel = [
    ['Tabel 0.1', 'Matriks Kontribusi dan Tanggung Jawab Penyusun Proyek', 'iv'],
    ['Tabel 2.1', 'Rencana Jadwal Kerja Pengembangan Sistem Capstone Project', '12'],
    ['Tabel 2.2', 'Karakteristik Aktor dan Pengguna Sistem FND Production', '15'],
    ['Tabel 2.3', 'Spesifikasi Kebutuhan Fungsional Perangkat Lunak (SKPL-F)', '19'],
    ['Tabel 2.4', 'Spesifikasi Kebutuhan Non-Fungsional Perangkat Lunak (SKPL-NF)', '21'],
    ['Tabel 2.5', 'Struktur Kamus Data Tabel Basis Data Relasional MySQL', '26'],
    ['Tabel 2.6', 'Matriks Keterlacakan Rancangan ke Kasus Pengujian', '32'],
    ['Tabel 3.1', 'Spesifikasi Lingkungan Pengembangan dan Pengujian Sistem', '34'],
    ['Tabel 3.2', 'Matriks Status Implementasi Komponen Perangkat Lunak', '44'],
    ['Tabel 4.1', 'Hasil Pengujian Fungsional dan Integrasi Sistem (Black-Box)', '47'],
    ['Tabel 4.2', 'Hasil Uji Konkurensi Komparatif: Varian A (Tanpa Lock) vs Varian B (Pessimistic Lock)', '50'],
    ['Tabel 4.3', 'Metrik Kinerja Respons, Throughput, dan Status Kunci InnoDB', '52'],
    ['Tabel 4.4', 'Hasil Evaluasi Pengguna Berdasarkan Kuesioner System Usability Scale (SUS)', '55'],
    ['Tabel 4.5', 'Analisis Komparatif Efisiensi Operasional Sebelum dan Sesudah Penerapan', '58'],
    ['Tabel 4.6', 'Matriks Pemenuhan Kebutuhan SRS dan Keterbatasan Produk', '60'],
    ['Tabel 4.7', 'Realisasi Jadwal dan Target Luaran Capstone Project', '62'],
  ];
  out += table(['Nomor', 'Judul Tabel', 'Halaman'], daftarTabel, [1500, 6000, 1000]);

  out += h1('DAFTAR GAMBAR');
  const daftarGambar = [
    ['Gambar 2.1', 'Kerangka Pemikiran Penelitian', '14'],
    ['Gambar 2.2', 'BPMN Proses Bisnis Pemesanan Berjalan di PT Fortuna Nusa Dream', '16'],
    ['Gambar 2.3', 'BPMN Proses Bisnis Pemesanan Usulan dengan Validasi Transaksional', '18'],
    ['Gambar 2.4', 'Arsitektur Sistem Tiga Lapis (3-Tier Architecture) FND Production', '22'],
    ['Gambar 2.5', 'Diagram Use Case Sistem Manajemen Produksi Event', '23'],
    ['Gambar 2.6', 'Sequence Diagram Siklus Pemesanan dengan Pessimistic Locking', '24'],
    ['Gambar 2.7', 'Entity Relationship Diagram (ERD) Basis Data FND Production', '25'],
    ['Gambar 3.1', 'Diagram Alir Tahapan Penelitian Software Engineering', '36'],
    ['Gambar 3.2', 'Flowchart Logika Validasi Ketersediaan dan Pessimistic Locking', '39'],
    ['Gambar 4.1', 'Grafik Perbandingan Tingkat Overbooking pada Berbagai Beban Konkurensi', '51'],
    ['Gambar 4.2', 'Grafik Perbandingan Waktu Respons Rata-rata dan P95 (ms)', '53'],
  ];
  out += table(['Nomor', 'Judul Gambar', 'Halaman'], daftarGambar, [1500, 6000, 1000]);

  return out;
}

module.exports = { getFrontmatter };

