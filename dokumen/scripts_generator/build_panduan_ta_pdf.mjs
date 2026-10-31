import fs from 'fs';
import { createRequire } from 'module';

const require = createRequire('g:/Tugas/KP/New folder/FND_Production/backend/package.json');
const { jsPDF } = require('jspdf');
const autoTableModule = require('jspdf-autotable');
const autoTable = autoTableModule.default || autoTableModule;

const outPdf =
  'g:/Tugas/KP/New folder/FND_Production/dokumen/laporan_utama/Panduan_Pemahaman_Tema_TA_Alur_Bisnis_dan_Langkah_Pengujian_FND_Production.pdf';

const doc = new jsPDF({
  orientation: 'portrait',
  unit: 'mm',
  format: 'a4'
});

const pageWidth = doc.internal.pageSize.getWidth();
const pageHeight = doc.internal.pageSize.getHeight();
const margin = 16;
const contentWidth = pageWidth - margin * 2;
let y = 18;

function checkPageBreak(neededHeight = 20) {
  if (y + neededHeight > pageHeight - 18) {
    doc.addPage();
    y = 18;
  }
}

function addSectionBanner(title) {
  checkPageBreak(16);
  doc.setFillColor(30, 58, 95); // #1e3a5f
  doc.roundedRect(margin, y, contentWidth, 9, 1.5, 1.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text(title, margin + 4, y + 6.2);
  doc.setTextColor(20, 20, 20);
  y += 13;
}

function addSubHeading(title) {
  checkPageBreak(12);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 118, 110); // #0f766e
  doc.text(title, margin, y);
  doc.setTextColor(20, 20, 20);
  y += 5.5;
}

function addParagraph(text, indent = 0, fontSize = 9.5, isBold = false) {
  doc.setFont('helvetica', isBold ? 'bold' : 'normal');
  doc.setFontSize(fontSize);
  doc.setTextColor(30, 30, 30);
  const lines = doc.splitTextToSize(text, contentWidth - indent);
  const lineHeight = fontSize * 0.48;
  checkPageBreak(lines.length * lineHeight + 4);
  doc.text(lines, margin + indent, y);
  y += lines.length * lineHeight + 2.5;
}

function addBullet(label, body) {
  doc.setFontSize(9.5);
  const fullText = `${label} ${body}`;
  const lines = doc.splitTextToSize(fullText, contentWidth - 6);
  const lineHeight = 4.6;
  checkPageBreak(lines.length * lineHeight + 3);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 58, 95);
  doc.text('•', margin + 1, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 30, 30);
  doc.text(lines, margin + 6, y);
  y += lines.length * lineHeight + 2;
}

// HEADER TITLE BLOCK
doc.setFillColor(30, 58, 95);
doc.rect(0, 0, pageWidth, 34, 'F');
doc.setFont('helvetica', 'bold');
doc.setFontSize(13.5);
doc.setTextColor(255, 255, 255);
doc.text(
  'PANDUAN PEMAHAMAN TEMA TUGAS AKHIR, ALUR BISNIS,',
  pageWidth / 2,
  12,
  { align: 'center' }
);
doc.text(
  'DAN LANGKAH PENGUJIAN SISTEM APLIKASI',
  pageWidth / 2,
  19,
  { align: 'center' }
);
doc.setFont('helvetica', 'normal');
doc.setFontSize(9.5);
doc.setTextColor(220, 235, 250);
doc.text(
  'Studi Kasus: PT Fortuna Nusa Dream (FND Production) — Program Studi Teknik Informatika UNDIRA',
  pageWidth / 2,
  27,
  { align: 'center' }
);

y = 41;

// KOTAK JUDUL TA
doc.setFillColor(241, 245, 249);
doc.setDrawColor(180, 83, 9);
doc.setLineWidth(0.5);
doc.roundedRect(margin, y, contentWidth, 18, 2, 2, 'FD');
doc.setFont('helvetica', 'bold');
doc.setFontSize(9.5);
doc.setTextColor(30, 58, 95);
const titleLines = doc.splitTextToSize(
  'Judul TA: "Implementasi Validasi Ketersediaan Peralatan Berbasis Tanggal pada Siklus Pemesanan Event dengan Database Transaction dan Pessimistic Locking (Studi Kasus: PT Fortuna Nusa Dream)"',
  contentWidth - 8
);
doc.text(titleLines, margin + 4, y + 6.5);
y += 24;

// =========================================================================
// BAGIAN 1: APA MAKSUD DARI TEMA TA TERSEBUT?
// =========================================================================
addSectionBanner('1. APA MAKSUD DARI TEMA TUGAS AKHIR TERSEBUT?');

addSubHeading('A. Mengapa Perlu "Validasi Ketersediaan Peralatan Berbasis Tanggal"?');
addParagraph(
  'Berbeda dengan toko jual-beli ritel biasa (seperti e-commerce di mana barang yang dibeli stoknya habis secara permanen), bisnis PT Fortuna Nusa Dream (FND Production) bergerak di bidang penyewaan peralatan produksi event (lighting, sound system, rigging, multimedia, serta penugasan kru). Artinya, satu peralatan fisik yang sama dapat disewa berulang kali oleh banyak klien pada jadwal tanggal acara (event_date) yang berbeda.'
);
addBullet(
  'Contoh Kasus Nyata:',
  'Perusahaan memiliki stok fisik total 5 unit lampu Moving Head Beam. Klien A menyewa 3 unit untuk acara tanggal 10 November 2026. Maka untuk tanggal 10 November 2026, sisa kuota yang boleh dipesan Klien B hanya 2 unit (5 - 3 = 2 unit). Namun untuk tanggal 12 November 2026 (saat acara Klien A sudah selesai), ke-5 unit tersebut masih utuh tersedia.'
);
addBullet(
  'Rumus Kuota Tanggal:',
  'Sistem menghitung sisa ketersediaan peralatan (sisa(a, t)) dari selisih kapasitas stok fisik (available_stock) dikurangi total unit yang sedang terikat pada event aktif (status: pending, survey, deal, running; tidak termasuk selesai atau cancel) pada tanggal acara yang sama.'
);

addSubHeading('B. Apa Masalahnya Jika Hanya Pakai Pengecekan Biasa (Race Condition & Overbooking)?');
addParagraph(
  'Bayangkan sisa lampu Moving Head Beam untuk tanggal 10 November 2026 tinggal 3 unit. Pada detik dan milidetik yang persis bersamaan (misalnya pukul 10:00:00.050), Klien B memesan 3 unit dan Klien C juga memesan 3 unit untuk tanggal 10 November 2026 melalui aplikasi:'
);
addBullet(
  '1. Tanpa Penguncian Baris (SELECT Biasa):',
  'Pada tingkat isolasi standar MySQL InnoDB (REPEATABLE READ), kueri SELECT biasa bersifat non-blocking snapshot read. Permintaan Klien B dan Klien C masuk bersamaan dan sama-sama membaca sisa stok masih 3 unit karena belum ada yang selesai menyimpan (INSERT).'
);
addBullet(
  '2. Terjadinya Overbooking:',
  'Kedua transaksi sama-sama dinyatakan lolos validasi dan sama-sama menyimpan pesanan. Akibatnya terpesan 6 unit (3 + 3) padahal stok fisik hanya tersisa 3 unit! Celah jeda waktu baca-lalu-tulis (check-then-act) inilah yang disebut Race Condition dan berdampak pada Overbooking (bentrok jadwal peralatan & kru di hari pelaksanaan event).'
);

addSubHeading('C. Bagaimana Solusi Database Transaction & Pessimistic Locking Bekerja?');
addParagraph(
  'Pada kode backend (file backend/utils/bookingTransaction.js), sistem menerapkan tiga mekanisme pengamanan sekaligus di tingkat mesin penyimpanan MySQL InnoDB:'
);
addBullet(
  '1. Database Transaction (BEGIN, COMMIT, ROLLBACK):',
  'Membungkus seluruh rangkaian proses booking (kunci baris -> cek stok fisik -> cek konflik tanggal alat -> cek konflik jadwal kru -> simpan event -> alokasi alat & kru) ke dalam satu kesatuan atomik (ACID). Jika ada satu saja item yang tidak mencukupi kuotanya, sistem menjalankan connection.rollback() sehingga seluruh transaksi dibatalkan secara bersih.'
);
addBullet(
  '2. Pessimistic Locking (SELECT ... FOR UPDATE):',
  'Saat transaksi Klien B dimulai, MySQL mengunci baris induk peralatan (SELECT id, name, available_stock FROM equipment WHERE id IN (...) FOR UPDATE) dan baris kru secara eksklusif. Permintaan Klien C yang masuk pada milidetik yang sama dipaksa mengantre (blocked) hingga transaksi Klien B selesai (COMMIT). Ketika giliran Klien C dibuka, sisa stok telah berubah menjadi 0 unit sehingga pesanan Klien C otomatis ditolak (HTTP 409 Conflict).'
);
addBullet(
  '3. Ascending ID Sorting (Pencegahan Deadlock):',
  'Sebelum mengeksekusi FOR UPDATE, daftar ID peralatan dan kru diurutkan dari terkecil ke terbesar ([...new Set(ids)].sort((a, b) => a - b)). Hal ini memastikan jika dua transaksi paralel memesan kombinasi alat [ID #5, ID #2] dan [ID #2, ID #5], keduanya selalu mengunci ID #2 terlebih dahulu baru ID #5, sehingga mustahil terjadi saling tunggu melingkar (Circular Wait Deadlock = 0).'
);

// =========================================================================
// BAGIAN 2: HASIL YANG SEHARUSNYA TERJADI PADA SISTEM SESUAI ALUR BISNIS
// =========================================================================
addSectionBanner('2. HASIL YANG SEHARUSNYA TERJADI PADA SISTEM SESUAI ALUR BISNIS');

addParagraph(
  'Tabel berikut merangkum perilaku dan keluaran (output) yang wajib dihasilkan oleh sistem aplikasi PT Fortuna Nusa Dream pada setiap skenario alur bisnis:'
);

autoTable(doc, {
  startY: y,
  margin: { left: margin, right: margin },
  head: [['No', 'Skenario Alur Bisnis Pemesanan Event', 'Hasil yang Seharusnya Terjadi pada Sistem']],
  body: [
    [
      '1',
      'Pemesanan Normal (Kuota Mencukupi)\nKlien/Admin membuat event pada tanggal T dengan kuantitas alat <= sisa kuota tanggal T dan kru belum bertugas di tanggal T.',
      '• Transaksi dieksekusi hingga COMMIT (HTTP 201 Created).\n• Data tersimpan di tabel events (status awal: pending), event_equipment, dan event_crew.\n• Stok available_stock berkurang dan status kru menjadi on_job.\n• Tercatat otomatis di tabel booking_logs (result = "success").'
    ],
    [
      '2',
      'Stok Fisik Tidak Cukup (INSUFFICIENT_STOCK)\nKlien meminta jumlah unit peralatan melebihi available_stock yang tersedia.',
      '• Transaksi langsung dibatalkan (ROLLBACK).\n• Mengembalikan HTTP 409 Conflict: "Stok Tidak Cukup: [Nama Alat] hanya tersedia X unit, diminta Y unit."\n• Tercatat di booking_logs (result = "conflict", conflict_type = "INSUFFICIENT_STOCK").'
    ],
    [
      '3',
      'Bentrok Tanggal Peralatan (EQUIPMENT_SCHEDULE_CONFLICT)\nAkumulasi pesanan aktif pada tanggal T membuat sisa kuota peralatan tidak mencukupi permintaan baru.',
      '• Transaksi dibatalkan (ROLLBACK).\n• Mengembalikan HTTP 409 Conflict: "Konflik Jadwal Peralatan: [Nama Alat] sudah digunakan di event [Nama Event] pada tanggal [T]. Sisa unit tersedia: X."\n• Tercatat di booking_logs (conflict_type = "EQUIPMENT_SCHEDULE_CONFLICT").'
    ],
    [
      '4',
      'Bentrok Jadwal Kru (CREW_SCHEDULE_CONFLICT)\nKru yang dipilih sudah ditugaskan pada event aktif lain di tanggal T yang sama.',
      '• Transaksi dibatalkan (ROLLBACK).\n• Mengembalikan HTTP 409 Conflict: "Konflik Jadwal Kru: [Nama Kru] sudah bertugas di event [Nama Event] pada tanggal [T]."\n• Tercatat di booking_logs (conflict_type = "CREW_SCHEDULE_CONFLICT").'
    ],
    [
      '5',
      'Bentrok Pemesanan Paralel (Concurrent Booking)\nSisa stok alat 5 unit pada tanggal T, lalu 20 s.d. 100 permintaan masuk bersamaan memesan masing-masing 1 unit.',
      '• Berkat SELECT ... FOR UPDATE, tepat 5 transaksi pertama berhasil (HTTP 201 Created).\n• Seluruh 15 s.d. 95 permintaan berlebih ditolak (HTTP 409 Conflict).\n• Tingkat Overbooking = 0,0% (0 unit bocor) dan Deadlock = 0.'
    ],
    [
      '6',
      'Perubahan Siklus Status Event & Pemulihan Stok\nStatus event berjalan dari pending -> survey -> deal -> running -> selesai (atau cancel).',
      '• Saat status diubah menjadi "selesai" atau "cancel", fungsi returnEquipmentAndCrew() otomatis mengembalikan available_stock peralatan dan mengubah status kru kembali menjadi "available".'
    ]
  ],
  theme: 'grid',
  styles: {
    font: 'helvetica',
    fontSize: 8.5,
    cellPadding: 2.5,
    textColor: [25, 25, 25],
    lineColor: [199, 206, 216],
    lineWidth: 0.2
  },
  headStyles: {
    fillColor: [30, 58, 95],
    textColor: [255, 255, 255],
    fontStyle: 'bold',
    halign: 'center'
  },
  columnStyles: {
    0: { cellWidth: 10, halign: 'center', fontStyle: 'bold' },
    1: { cellWidth: 68 },
    2: { cellWidth: 100 }
  }
});

y = doc.lastAutoTable.finalY + 8;

// =========================================================================
// BAGIAN 3: LANGKAH-LANGKAH MENGUJINYA PADA SISTEM APLIKASI
// =========================================================================
addSectionBanner('3. LANGKAH-LANGKAH MENGUJINYA PADA SISTEM APLIKASI');

addSubHeading('Langkah 1: Menjalankan Layanan Backend, Database, dan Frontend');
addBullet(
  '1. Jalankan MySQL & Backend API:',
  'Buka terminal pada folder backend, jalankan migrasi/seed database bila diperlukan (npm run migrate), lalu nyalakan server Express.js dengan perintah: npm run dev'
);
addBullet(
  '2. Jalankan Aplikasi Web Frontend:',
  'Buka terminal kedua pada folder frontend, lalu nyalakan server Next.js/React dengan perintah: npm run dev'
);

addSubHeading('Langkah 2: Menguji Validasi Kuota Tanggal & Konflik Jadwal (Melalui UI Web / Postman)');
addBullet(
  '1. Cek Kapasitas Awal Peralatan:',
  'Login sebagai Admin, buka menu Equipment, dan catat stok peralatan uji (misalnya ID = 1 memiliki available_stock = 5 unit) serta Kru uji (ID = 1 berstatus available).'
);
addBullet(
  '2. Buat Booking Pertama (Skenario Valid):',
  'Buat pesanan event pertama untuk tanggal 2026-12-20 dengan menyewa 3 unit peralatan ID = 1 dan menugaskan kru ID = 1. Sistem akan menyimpan pesanan (HTTP 201 Created) dan sisa kuota alat menjadi 2 unit.'
);
addBullet(
  '3. Buat Booking Kedua Melebihi Sisa Kuota di Tanggal Sama (Uji Penolakan Alat):',
  'Buat pesanan event kedua untuk tanggal 2026-12-20 dengan meminta 3 unit peralatan ID = 1 (padahal sisa tinggal 2 unit). Sistem wajib menolak pesanan dengan status HTTP 409 Conflict dan transaksi di-ROLLBACK.'
);
addBullet(
  '4. Buat Booking Ketiga dengan Kru yang Sama di Tanggal Sama (Uji Penolakan Kru):',
  'Buat pesanan event untuk tanggal 2026-12-20 dengan jumlah alat yang mencukupi (misal 1 unit), tetapi pilih kru ID = 1 yang sudah bertugas di Booking Pertama. Sistem wajib menolak pesanan dengan status HTTP 409 Conflict (CREW_SCHEDULE_CONFLICT).'
);

addSubHeading('Langkah 3: Menguji Siklus Status Event & Pengembalian Stok Otomatis');
addBullet(
  '1. Ubah Status Event ke Selesai atau Cancel:',
  'Buka halaman Admin Events, pilih Booking Pertama tadi, lalu ubah statusnya menjadi "selesai" atau batalkan ("cancel").'
);
addBullet(
  '2. Verifikasi Pemulihan Sumber Daya:',
  'Periksa kembali menu Equipment dan Crew: nilai available_stock peralatan ID = 1 otomatis bertambah kembali sebanyak +3 unit (menjadi 5 unit), dan status kru ID = 1 kembali menjadi "available".'
);

addSubHeading('Langkah 4: Menguji Pessimistic Locking terhadap Serbuan Request Paralel (Race Condition)');
addBullet(
  '1. Siapkan Stok Uji 5 Unit:',
  'Pastikan peralatan ID = 1 memiliki available_stock = 5 unit untuk tanggal acara target (misal 2026-12-25).'
);
addBullet(
  '2. Kirimkan Permintaan Booking Paralel Serentak:',
  'Jalankan skrip uji konkurensi (menggunakan Promise.allSettled pada Node.js) yang menembakkan N = 20 (atau N = 50 s.d. 100) request POST /api/events pada milidetik yang sama, masing-masing meminta 1 unit peralatan ID = 1.'
);
addBullet(
  '3. Amati Hasil Penguncian SELECT ... FOR UPDATE:',
  'Tepat 5 request pertama berhasil (HTTP 201 Created) dan 15 request sisanya ditolak secara konsisten (HTTP 409 Conflict). Stok akhir di tabel equipment tepat bernilai 0 (tidak minus dan 0 unit overbooking).'
);

addSubHeading('Langkah 5: Memeriksa Bukti Audit Transaksi pada Tabel Database (booking_logs)');
addParagraph(
  'Sebagai bukti forensik kepada dosen penguji bahwa setiap transaksi yang berhasil (COMMIT) maupun yang ditolak (ROLLBACK) tercatat secara otomatis oleh fungsi writeBookingLog(), jalankan kueri SQL berikut di MySQL:'
);

checkPageBreak(22);
doc.setFillColor(241, 245, 249);
doc.setDrawColor(199, 206, 216);
doc.roundedRect(margin, y, contentWidth, 16, 1.5, 1.5, 'FD');
doc.setFont('courier', 'bold');
doc.setFontSize(8.5);
doc.setTextColor(15, 23, 42);
doc.text(
  'SELECT id, event_id, user_id, action, result, conflict_type, error_message, created_at\nFROM booking_logs\nORDER BY id DESC LIMIT 25;',
  margin + 4,
  y + 5.5
);
y += 20;

// Add page numbers on all pages
const totalPages = doc.internal.getNumberOfPages();
for (let i = 1; i <= totalPages; i++) {
  doc.setPage(i);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text(
    `Panduan Pemahaman Tema TA & Pengujian Aplikasi — PT Fortuna Nusa Dream | Halaman ${i} dari ${totalPages}`,
    pageWidth / 2,
    pageHeight - 8,
    { align: 'center' }
  );
}

const pdfBuffer = Buffer.from(doc.output('arraybuffer'));
fs.writeFileSync(outPdf, pdfBuffer);
console.log('Successfully generated PDF:', outPdf, 'Size:', fs.statSync(outPdf).size, 'bytes', 'Pages:', totalPages);
