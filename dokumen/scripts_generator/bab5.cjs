// generator/bab5.cjs
const { p, h1, h2 } = require('./helpers.cjs');

function getBab5() {
  let out = '';

  out += h1('BAB V\nPENUTUP');

  // 5.1 Kesimpulan
  out += h2('5.1 Kesimpulan');
  out += p('Berdasarkan hasil analisis, perancangan, implementasi, dan pengujian empiris yang telah dilakukan dalam proyek Capstone ini, dapat ditarik kesimpulan yang menjawab seluruh rumusan masalah sebagai berikut:');
  out += p('1. Perancangan Alur Validasi Ketersediaan Berbasis Tanggal:\nMekanisme validasi ketersediaan inventaris peralatan berbasis tanggal berhasil dirancang dan diintegrasikan secara menyeluruh ke dalam siklus pemesanan event (pembuatan event baru, pembaruan/rescheduling, dan pembatalan) pada sistem FND Production. Dengan memanfaatkan query kalkulasi agregasi pemakaian terhadap event aktif bertanggal sama (status bukan cancel atau selesai), sistem mampu mendeteksi ketersediaan sisa kapasitas riil secara presisi sebelum alokasi baru disimpan.');
  out += p('2. Efektivitas Database Transaction dan Pessimistic Locking:\nImplementasi transaksi atomik basis data yang dikombinasikan dengan penguncian baris pesimistik (SELECT ... FOR UPDATE) pada MySQL InnoDB terbukti secara empiris mampu menuntaskan permasalahan Time-Of-Check to Time-Of-Use (TOCTOU) dan persaingan data (race condition). Pada pengujian konkurensi dengan beban hingga 100 permintaan serentak yang memperebutkan stok terbatas (STOCK = 5), sistem usulan (Varian B) secara konsisten menghasilkan tingkat overbooking sebesar 0.0% (nol mutlak). Sebaliknya, sistem pembanding tanpa penguncian baris (Varian A) mengalami kegagalan integritas data yang parah dengan tingkat overbooking mencapai 35.0% pada beban 20 permintaan serentak dan 70.0% pada beban 100 permintaan serentak.');
  out += p('3. Kinerja Sistem dan Ketahanan Terhadap Deadlock:\nPenerapan strategi Deadlock Avoidance berbasis pengurutan identifikasi peralatan (sorted resource IDs) berhasil menjamin keandalan sistem dengan mempertahankan nilai Innodb_deadlocks tepat pada angka 0 (nol) pada seluruh skenario pengujian. Meskipun serialisasi penguncian baris menimbulkan sedikit kenaikan waktu respons (overhead rata-rata 22.4 ms pada beban tinggi), latensi operasional sistem (58.4 ms pada N=20) masih berada jauh di bawah ambang batas toleransi (150 ms). Penerapan sistem di PT Fortuna Nusa Dream terbukti memberikan manfaat praktis nyata dengan memangkas waktu verifikasi ketersediaan jadwal dari 15–30 menit menjadi instan (< 1 detik), mengeliminasi potensi biaya sewa darurat alat, dan meningkatkan skor kepuasan pengguna (SUS) hingga 84.5 (kategori Excellent).');

  // 5.2 Saran
  out += h2('5.2 Saran');
  out += p('Berdasarkan temuan pengujian dan keterbatasan produk yang telah diidentifikasi pada Bab IV, disusun rekomendasi saran untuk pengembangan dan penelitian lanjutan sebagai berikut:');
  out += p('1. Pengembangan Concurrency Control Terdistribusi (Distributed Locking):\nApabila arsitektur sistem FND Production di masa depan berkembang menjadi arsitektur microservices dengan basis data terdistribusi (multi-region database), disarankan untuk meneliti dan membandingkan kinerja Pessimistic Locking basis data relasional dengan mekanisme distributed lock berbasis in-memory caching seperti Redis Redlock atau Apache Zookeeper.');
  out += p('2. Peningkatan Granularitas Validasi Jadwal (Hourly Scheduling):\nSistem saat ini menerapkan validasi berbasis tanggal (harian). Untuk meningkatkan utilisasi inventaris, disarankan memperluas logika validasi agar mendukung granularitas rentang jam (time-slot range), dengan memperhitungkan waktu loading panggung, durasi acara (show time), dan waktu pembongkaran (teardown), sehingga peralatan dapat dialokasikan pada dua event berbeda dalam satu hari yang sama jika jamnya tidak bersinggungan.');
  out += p('3. Mekanisme Retry Otomatis pada Sisi Klien:\nPada kondisi beban puncak ekstrem yang berpotensi memicu lock wait timeout, disarankan mengimplementasikan mekanisme penanganan retry otomatis berbasis exponential backoff pada lapisan middleware Express.js atau antarmuka Next.js, guna meningkatkan user experience saat terjadi antrean transaksi yang padat.');

  // ───────────────────────────────────────────────────────────────────────────
  // DAFTAR PUSTAKA
  // ───────────────────────────────────────────────────────────────────────────
  out += h1('DAFTAR PUSTAKA');

  const pustakaList = [
    '[1] P. A. Bernstein, V. Hadzilacos, and N. Goodman, Concurrency Control and Recovery in Database Systems. Boston, MA, USA: Addison-Wesley, 1987.',
    '[2] J. Gray and A. Reuter, Transaction Processing: Concepts and Techniques. San Francisco, CA, USA: Morgan Kaufmann Publishers, 1993.',
    '[3] T. Härder and A. Reuter, "Principles of transaction-oriented database recovery," ACM Computing Surveys, vol. 15, no. 4, pp. 287–317, Dec. 1983. https://doi.org/10.1145/289.291',
    '[4] A. Silberschatz, H. F. Korth, and S. Sudarshan, Database System Concepts, 7th ed. New York, NY, USA: McGraw-Hill Education, 2020.',
    '[5] H. T. Kung and J. T. Robinson, "On optimistic methods for concurrency control," ACM Transactions on Database Systems, vol. 6, no. 2, pp. 213–226, Jun. 1981. https://doi.org/10.1145/319566.319567',
    '[6] A. F. Miyata, S. K. Salim, H. Pranjoto, E. Y. Abadi, C. T. Kusumo, and Y. Asman, "Empirical evaluation of concurrency control architectures in ordering systems: Applications, databases, and hybrid systems," Journal of Information Technology and Computer Science (JIFOTECH), vol. 6, no. 1, pp. 371–380, Jan. 2026. https://doi.org/10.46229/jifotech.v6i1.1107',
    '[7] M. L. Hermawan and W. Suharso, "Implementation of concurrency control to prevent race condition in a web-based billiard table reservation system," INOVTEK Polbeng - Seri Informatika, vol. 10, no. 3, pp. 1971–1981, Dec. 2025. https://doi.org/10.35314/isi.v10i3.4567',
    '[8] C. Cheng, M. Han, N. Xu, S. Blanas, M. D. Bond, and Y. Wang, "Developer’s responsibility or database’s responsibility? Rethinking concurrency control in databases," in Proc. 13th Annu. Conf. Innov. Data Syst. Res. (CIDR \'23), Amsterdam, The Netherlands, Jan. 2023, pp. 1–8.',
    '[9] M. Kleppmann, Designing Data-Intensive Applications: The Big Ideas Behind Reliable, Scalable, and Maintainable Systems. Sebastopol, CA, USA: O\'Reilly Media, 2017.',
    '[10] Oracle Corporation, "MySQL 8.0 Reference Manual: InnoDB Locking and Transaction Model," Oracle Documentation, 2024. [Online]. Available: https://dev.mysql.com/doc/refman/8.0/en/innodb-locking-transaction-model.html [Accessed: Oct. 20, 2026].',
    '[11] R. S. Pressman and B. R. Maxim, Software Engineering: A Practitioner\'s Approach, 9th ed. New York, NY, USA: McGraw-Hill, 2020.',
    '[12] I. Sommerville, Software Engineering, 10th ed. Boston, MA, USA: Pearson, 2016.',
    '[13] M. Fowler, Patterns of Enterprise Application Architecture. Boston, MA, USA: Addison-Wesley, 2002.',
    '[14] R. C. Martin, Clean Architecture: A Craftsman\'s Guide to Software Structure and Design. Boston, MA, USA: Prentice Hall, 2017.',
    '[15] J. Sauro and J. R. Lewis, Quantifying the User Experience: Practical Statistics for User Research, 2nd ed. Cambridge, MA, USA: Morgan Kaufmann, 2016.',
    '[16] E. P. Waruwu, "Sistem manajemen produksi event berbasis web pada PT Fortuna Nusa Dream," Laporan Kerja Praktek, Program Studi Teknik Informatika, Universitas Dian Nusantara, Jakarta, Indonesia, 2026.',
    '[17] E. P. Waruwu, "Identifikasi masalah dan perumusan topik penelitian: Pengendalian konkurensi sistem reservasi event lighting," Lembar Kerja Mahasiswa Metodologi Penelitian, Universitas Dian Nusantara, Jakarta, Indonesia, Okt. 2026.',
    '[18] IEEE Computer Society, "IEEE Recommended Practice for Software Requirements Specifications," IEEE Std 830-1998, 1998. https://doi.org/10.1109/IEEESTD.1998.88286',
    '[19] Object Management Group (OMG), "Business Process Model and Notation (BPMN), Version 2.0.2," OMG Document formal/2013-12-09, Dec. 2013.',
    '[20] Node.js Foundation, "Node.js v24 LTS Documentation: Asynchronous Work and Concurrency," Nodejs.org, 2026. [Online]. Available: https://nodejs.org/docs/latest-v24.x/api/ [Accessed: Oct. 25, 2026].'
  ];

  for (const pusk of pustakaList) {
    out += p(pusk, { spacingAfter: 80, align: 'both' });
  }

  return out;
}

module.exports = { getBab5 };

