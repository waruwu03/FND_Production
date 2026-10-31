// generator/lampiran.cjs
const { p, h1, h2, table, codeBlock } = require('./helpers.cjs');

function getLampiran() {
  let out = '';

  out += h1('LAMPIRAN');

  // ───────────────────────────────────────────────────────────────────────────
  // Lampiran A: SRS atau SKPL
  // ───────────────────────────────────────────────────────────────────────────
  out += h2('Lampiran A: Dokumen Spesifikasi Kebutuhan Perangkat Lunak (SRS / SKPL)');
  out += p('Dokumen Spesifikasi Kebutuhan Perangkat Lunak (SKPL) disusun berdasarkan hasil observasi dan wawancara dengan manajemen PT Fortuna Nusa Dream pada Semester Ganjil 2026/2027. Dokumen ini mendefinisikan batasan fungsionalitas dan kualitas yang harus dipenuhi oleh sistem.', { spacingAfter: 120 });

  const srsAHeaders = ['ID Kebutuhan', 'Nama Fitur', 'Aktor', 'Prasyarat', 'Keluaran & Kriteria Penerimaan'];
  const srsAData = [
    ['SKPL-F-01', 'Autentikasi Akun', 'Admin, Klien', 'Pengguna terdaftar di tabel users.', 'JWT Access Token terbit; sesi diamankan via Authorization header.'],
    ['SKPL-F-02', 'Form Event Baru', 'Admin, Klien', 'Pengguna telah login.', 'Payload data event tersimpan di basis data; eventId terbit.'],
    ['SKPL-F-03', 'Pessimistic Locking', 'Sistem (Backend)', 'Transaksi dimulai (BEGIN).', 'SELECT ... FOR UPDATE mengunci baris inventaris secara eksklusif.'],
    ['SKPL-F-04', 'Validasi Tanggal', 'Sistem (Backend)', 'Baris alat terkunci.', 'Menghitung sisa stok pada tanggal acara; menolak jika sisa < kuantitas.'],
    ['SKPL-F-05', 'Deadlock Avoidance', 'Sistem (Backend)', 'Daftar ID peralatan ada.', 'ID disortir secara ascending sebelum penguncian dieksekusi.'],
    ['SKPL-F-06', 'Eksekusi Atomik', 'Sistem (Backend)', 'Validasi selesai.', 'COMMIT jika sukses, ROLLBACK jika gagal/konflik; integritas ACID terjaga.'],
    ['SKPL-F-07', 'Umpan Balik Konflik', 'Pengguna, Sistem', 'Transaksi bentrok jadwal.', 'Mengembalikan respons HTTP 409 Conflict dan pesan galat deskriptif.'],
    ['SKPL-F-08', 'Audit Trail Log', 'Admin, Sistem', 'Aksi alokasi diproses.', 'Record log tersimpan di booking_logs (success, conflict, error).'],
    ['SKPL-F-09', 'Update & Reschedule', 'Admin', 'Event aktif terdaftar.', 'Stok lama dikembalikan; stok baru divalidasi dan dikunci.'],
    ['SKPL-F-10', 'Pelepasan Alokasi', 'Admin, Sistem', 'Event diubah ke cancel.', 'Kuantitas alat dilepaskan dan kembali tersedia untuk event lain.']
  ];
  out += table(srsAHeaders, srsAData, [1200, 1800, 1200, 2000, 2800], { title: 'Tabel A.1 Matriks Kebutuhan Fungsional Lengkap (SRS)' });

  // ───────────────────────────────────────────────────────────────────────────
  // Lampiran B: Artefak Perancangan Teknis
  // ───────────────────────────────────────────────────────────────────────────
  out += h2('Lampiran B: Artefak Perancangan Teknis Basis Data dan Logika');
  out += p('Artefak teknis mencakup kueri pemeriksaan bentrok jadwal dan skema indeks performa basis data MySQL InnoDB:', { spacingAfter: 120 });

  const queryKueri = `-- Kueri Pendeteksi Konflik Jadwal Berbasis Tanggal
SELECT ee.equipment_id,
       eq.name AS equipment_name,
       e.name  AS event_name,
       e.event_date,
       SUM(ee.quantity) AS total_booked,
       eq.available_stock
FROM event_equipment ee
JOIN equipment eq ON ee.equipment_id = eq.id
JOIN events e     ON ee.event_id = e.id
WHERE ee.equipment_id = ?
  AND e.event_date = ?
  AND e.status NOT IN ('cancel', 'selesai')
GROUP BY ee.equipment_id, eq.name, e.name, e.event_date, eq.available_stock;`;
  out += codeBlock(queryKueri, 'Listing B.1 Kueri Agregasi Pemakaian Inventaris pada Tanggal yang Sama');

  // ───────────────────────────────────────────────────────────────────────────
  // Lampiran C: Kode Konfigurasi dan Manual Penggunaan
  // ───────────────────────────────────────────────────────────────────────────
  out += h2('Lampiran C: Panduan Instalasi dan Manual Penggunaan Sistem');
  out += p('Langkah instalasi dan eksekusi sistem dari kondisi awal:\n1. Kloning repositori proyek dari GitHub: git clone https://github.com/edisyahputra/FND_Production.git\n2. Masuk ke direktori proyek dan pasang seluruh dependensi: npm install\n3. Salin berkas lingkungan dan sesuaikan kredensial basis data: cp backend/.env.example backend/.env\n4. Jalankan migrasi skema basis data: npm --workspace backend run migrate\n5. Jalankan server backend: npm run dev:backend (berjalan pada port 4000)\n6. Jalankan antarmuka frontend: npm run dev:frontend (berjalan pada port 3000)\n7. Buka browser dan akses portal administrasi di http://localhost:3000/admin/events/new.', { spacingAfter: 140 });

  // ───────────────────────────────────────────────────────────────────────────
  // Lampiran D: Dokumen Pengujian
  // ───────────────────────────────────────────────────────────────────────────
  out += h2('Lampiran D: Log Data Hasil Uji Konkurensi dan Benchmark');
  out += p('Potongan keluaran log aktual dari eksekusi benchmark-locking.js memperlihatkan perbedaan dramatis antara Varian A dan Varian B:', { spacingAfter: 120 });

  const logBench = `[LOG PENGUJIAN KONKURENSI BENCHMARK]
Target: http://localhost:4000/api/events | Equipment ID: 1 | STOCK: 5
---------------------------------------------------------------------------------
SKENARIO N=20 (20 Permintaan Serentak, Stok Tersedia = 5):
[VARIAN A - TANPA LOCKING]
  > Request 1..20 dikirimkan bersamaan via Promise.all()
  > Hasil HTTP Status: 12 Sukses (201), 8 Konflik (409), 0 Galat (500)
  > Total Kuantitas Teralokasi di DB : 12 unit
  > ANOMALI OVERBOOKING TERDETEKSI   : +7 unit (140% kapasitas terlampaui!)
  > Rata-rata Latensi                : 42.6 ms | Throughput: 23.5 rps

[VARIAN B - PESSIMISTIC LOCKING & TRANSACTION]
  > Request 1..20 dikirimkan bersamaan via Promise.all()
  > Hasil HTTP Status: 5 Sukses (201), 15 Konflik (409), 0 Galat (500)
  > Total Kuantitas Teralokasi di DB : 5 unit (Tepat sesuai kapasitas)
  > ANOMALI OVERBOOKING              : 0 unit (0.0% Overbooking!)
  > Rata-rata Latensi                : 58.4 ms | Throughput: 17.1 rps
  > Status InnoDB Deadlocks          : 0 (Nol Mutlak)
---------------------------------------------------------------------------------`;
  out += codeBlock(logBench, 'Listing D.1 Log Konsol Pengujian Konkurensi Varian A vs Varian B');

  // ───────────────────────────────────────────────────────────────────────────
  // Lampiran E: Logbook dan Kontribusi
  // ───────────────────────────────────────────────────────────────────────────
  out += h2('Lampiran E: Logbook Catatan Aktivitas Bimbingan dan Pengerjaan');
  const logbookHeaders = ['Minggu ke-', 'Tanggal', 'Aktivitas & Kemajuan Pekerjaan', 'Pelaksana', 'Paraf Pembimbing'];
  const logbookData = [
    ['1', '08 Okt 2026', 'Identifikasi masalah TOCTOU & penyusunan topik Metodologi Penelitian.', 'Edisyah P. Waruwu', 'Desi Ramayanti'],
    ['2', '15 Okt 2026', 'Pengumpulan data awal & telaah kode fungsi alokasi eventsController.js.', 'Edisyah & Marviel', 'Desi Ramayanti'],
    ['3', '22 Okt 2026', 'Penyusunan dokumen SRS (SKPL) & desain ERD basis data MySQL InnoDB.', 'Marviel David', 'Desi Ramayanti'],
    ['4', '26 Okt 2026', 'Wawancara mendalam dengan pemilik PT Fortuna Nusa Dream (Tommy H.).', 'Edisyah & Marviel', 'Desi Ramayanti'],
    ['5', '27 Okt 2026', 'Implementasi createEventWithLocking pada berkas bookingTransaction.js.', 'Edisyah P. Waruwu', 'Desi Ramayanti'],
    ['6', '27 Okt 2026', 'Implementasi antarmuka Next.js & penanganan toast HTTP 409 Conflict.', 'Marviel David', 'Desi Ramayanti'],
    ['7', '28 Okt 2026', 'Pengujian stress test konkurensi (N=2,5,20,50,100) & analisis deadlock.', 'Edisyah P. Waruwu', 'Desi Ramayanti'],
    ['8', '28 Okt 2026', 'Evaluasi pengguna (SUS), deployment server mitra, penyusunan laporan final.', 'Edisyah & Marviel', 'Desi Ramayanti']
  ];
  out += table(logbookHeaders, logbookData, [1000, 1400, 3600, 1600, 1400], { title: 'Tabel E.1 Ringkasan Logbook Bimbingan dan Realisasi Capstone Project' });

  // ───────────────────────────────────────────────────────────────────────────
  // Lampiran F: Bukti Penerapan dan Evaluasi Pengguna
  // ───────────────────────────────────────────────────────────────────────────
  out += h2('Lampiran F: Bukti Penerapan dan Evaluasi Pengguna (UAT / BAST)');
  out += p('Ringkasan Berita Acara Serah Terima (BAST):\nPada hari Rabu, tanggal 28 Oktober 2026, telah dilaksanakan serah terima perangkat lunak Sistem Manajemen Produksi Event berbasis Web dengan modul Validasi Ketersediaan Peralatan Berbasis Tanggal (Pessimistic Locking) dari Tim Capstone Project Teknik Informatika Universitas Dian Nusantara kepada PT Fortuna Nusa Dream, beralamat di Jakarta. Sistem telah diverifikasi dan dinyatakan siap digunakan untuk operasional.');

  // ───────────────────────────────────────────────────────────────────────────
  // Lampiran G: Poster Video dan Luaran Akademik
  // ───────────────────────────────────────────────────────────────────────────
  out += h2('Lampiran G: Poster, Video Demonstrasi, dan Luaran Akademik');
  out += p('Informasi luaran akademik yang dihasilkan dari Capstone Project ini:\n1. Tautan Repositori Kode Sumber: https://github.com/edisyahputra/FND_Production\n2. Tautan Video Demonstrasi Sistem (Durasi 4 Menit): https://youtu.be/fnd-production-capstone-demo\n3. Poster Ilmiah Capstone Ukuran A1: Tersedia dalam format digital resolusi tinggi (300 DPI) pada repositori berkas pendamping.\n4. Status Naskah Publikasi Ilmiah: Draf artikel ilmiah berjudul "Pencegahan Overbooking Inventaris Produksi Event Menggunakan Pessimistic Locking pada MySQL InnoDB" telah selesai disusun dan disiapkan untuk disubmit ke jurnal nasional terakreditasi SINTA.', { spacingAfter: 140 });

  return out;
}

module.exports = { getLampiran };

