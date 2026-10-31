// generator/bab3.cjs
const { p, h1, h2, h3, table, codeBlock, imageBlock } = require('./helpers.cjs');

function getBab3() {
  let out = '';

  out += h1('BAB III\nIMPLEMENTASI TEKNIS');

  // 3.1 Lingkungan dan Penyiapan Proyek
  out += h2('3.1 Lingkungan dan Penyiapan Proyek');
  out += p('Implementasi sistem manajemen produksi event PT Fortuna Nusa Dream dilaksanakan pada lingkungan perangkat keras dan perangkat lunak yang dirancang untuk mendukung eksekusi transaksi basis data berkinerja tinggi serta pengujian konkurensi terukur. Spesifikasi lingkungan teknis yang digunakan dirangkum pada Tabel 3.1.');

  const envHeaders = ['Kategori Komponen', 'Spesifikasi Perangkat / Pustaka', 'Versi', 'Fungsi dalam Sistem'];
  const envData = [
    ['Processor (CPU)', 'AMD Ryzen 7 5800H (8 Cores, 16 Threads @ 3.2 GHz)', 'Hardware', 'Menjalankan server backend API dan beban simulasi konkurensi.'],
    ['Memori Utama (RAM)', '16 GB DDR4 Dual-Channel 3200 MHz', 'Hardware', 'Alokasi memory pool MySQL InnoDB buffer pool dan Node.js.'],
    ['Penyimpanan (Storage)', '512 GB NVMe PCIe M.2 SSD (Read 3500 MB/s)', 'Hardware', 'Penyimpanan berkas basis data dan log query I/O cepat.'],
    ['Sistem Operasi', 'Microsoft Windows 11 Pro 64-bit & Ubuntu 22.04 LTS', 'OS', 'Host lingkungan pengembangan dan eksekusi pengujian benchmark.'],
    ['Runtime Environment', 'Node.js LTS (JavaScript V8 Engine)', 'v24.14.0', 'Platform eksekusi asynchronous event-driven backend.'],
    ['Backend Framework', 'Express.js', '4.19.2', 'Framework HTTP RESTful API server.'],
    ['Database Driver', 'mysql2/promise', '3.9.7', 'Konektor koneksi pool MySQL berbasis Promise/async-await.'],
    ['Database Management', 'MySQL Community Server (Engine: InnoDB)', '8.0.35', 'Manajemen basis data relasional dengan dukungan ACID transaksi.'],
    ['Frontend Framework', 'Next.js 14 App Router (React 18 & TypeScript)', '14.2.3', 'Antarmuka web responsive portal administrasi dan klien.'],
    ['UI Component Library', 'Tailwind CSS, Shadcn UI, Lucide Icons, Sonner', 'Latest', 'Penyusunan komponen visual formulir dan notifikasi toast.']
  ];
  out += table(envHeaders, envData, [1800, 2900, 1100, 2700], { title: 'Tabel 3.1 Spesifikasi Lingkungan Pengembangan dan Pengujian Sistem' });

  out += p('Konfigurasi koneksi basis data diimplementasikan menggunakan modul mysql2/promise pada berkas backend/config/db.js. Koneksi dikelola dalam bentuk Connection Pool dengan parameter batas koneksi (connectionLimit: 10), antrean tak terbatas (queueLimit: 0), dan pemulihan otomatis koneksi terputus (waitForConnections: true), sebagaimana ditunjukkan pada Listing 3.1.');

  const dbConfigCode = `// backend/config/db.js
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'event_lighting',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
});`;
  out += codeBlock(dbConfigCode, 'Listing 3.1 Konfigurasi Connection Pool Basis Data MySQL');

  out += p('Diagram alir tahapan penelitian Software Engineering digambarkan pada Gambar 3.1, memperlihatkan integrasi berkelanjutan dari fase analisis hingga evaluasi penerapan.');

  // Embed image3.png via rId16 (Diagram Alir Tahapan Penelitian)
  out += imageBlock('rId16', 'Gambar 3.1 Diagram Alir Tahapan Penelitian Software Engineering', 5200000, 3100000);

  // 3.2 Implementasi Basis Data
  out += h2('3.2 Implementasi Basis Data');
  out += p('Struktur basis data diimplementasikan pada skema MySQL event_lighting dengan memastikan seluruh tabel pendukung transaksi menggunakan engine InnoDB. Tabel equipment menyimpan master inventaris dengan constraint kuantitas non-negatif. Tabel events memuat tanggal pelaksanaan event yang diberi indeks (INDEX idx_events_event_date) guna mempercepat eksekusi kueri agregasi jadwal. Tabel event_equipment berperan sebagai tabel relasi peminjaman, dan tabel booking_logs mencatat histori eksekusi alokasi.');
  out += p('Contoh skrip Data Definition Language (DDL) pembentukan tabel utama disajikan pada Listing 3.2.');

  const ddlCode = `-- DDL Pembentukan Tabel Inti Transaksi Pemesanan
CREATE TABLE IF NOT EXISTS equipment (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(140) NOT NULL,
  total_stock INT NOT NULL DEFAULT 0,
  available_stock INT NOT NULL DEFAULT 0,
  CHECK (total_stock >= 0),
  CHECK (available_stock >= 0),
  INDEX idx_equipment_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  event_date DATE NOT NULL,
  status ENUM('pending','survey','deal','running','selesai','cancel') NOT NULL DEFAULT 'pending',
  client_id INT NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  INDEX idx_events_date (event_date),
  INDEX idx_events_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS event_equipment (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  equipment_id INT NOT NULL,
  quantity INT NOT NULL,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE,
  INDEX idx_ee_lookup (equipment_id, event_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS booking_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NULL,
  user_id INT NOT NULL,
  action ENUM('create','update') NOT NULL,
  result ENUM('success','conflict','error') NOT NULL,
  conflict_type VARCHAR(80) NULL,
  error_message TEXT NULL,
  request_payload JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_logs_result (result)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`;
  out += codeBlock(ddlCode, 'Listing 3.2 Skrip DDL Pembentukan Tabel Basis Data InnoDB');

  // 3.3 Implementasi Algoritma dan Logika Inti
  out += h2('3.3 Implementasi Algoritma dan Logika Inti');
  out += p('Logika inti validasi ketersediaan dan kontrol konkurensi diimplementasikan pada berkas backend/utils/bookingTransaction.js melalui fungsi createEventWithLocking. Flowchart rinci penerapan Pessimistic Locking pada pembuatan pemesanan event ditampilkan pada Gambar 3.2.');

  // Embed image4.png via rId17 (Flowchart Pessimistic Locking)
  out += imageBlock('rId17', 'Gambar 3.2 Flowchart Penerapan Pessimistic Locking pada Pembuatan Event', 5200000, 3100000);

  out += p('Listing 3.3 memperlihatkan implementasi aktual penguncian baris eksklusif, pengurutan ID untuk mencegah deadlock, validasi ketersediaan berbasis tanggal, dan eksekusi rollback otomatis.');

  const coreCode = `// Potongan Implementasi backend/utils/bookingTransaction.js
export async function createEventWithLocking(pool, params) {
  const { clientId, name, type, eventDate, location, equipment = [], crew = [] } = params;
  const connection = await pool.getConnection();

  try {
    // 1. Inisiasi Transaksi Atomik
    await connection.beginTransaction();

    // 2. Deadlock Avoidance: Urutkan ID peralatan secara ascending
    if (equipment.length > 0) {
      const equipIds = equipment.map((e) => e.equipmentId).filter(Boolean);
      const sortedIds = [...new Set(equipIds)].sort((a, b) => a - b);
      const placeholders = sortedIds.map(() => '?').join(',');

      // 3. PESSIMISTIC LOCKING: Kunci baris master peralatan secara eksklusif
      await connection.query(
        \`SELECT id, name, available_stock FROM equipment WHERE id IN (\${placeholders}) FOR UPDATE\`,
        sortedIds
      );
    }

    // 4. Validasi Ketersediaan Berbasis Tanggal Pelaksanaan
    for (const item of equipment) {
      if (!item.equipmentId || !item.quantity) continue;

      const [conflictRows] = await connection.query(
        \`SELECT ee.equipment_id, eq.name AS equipment_name, e.name AS event_name,
                e.event_date, SUM(ee.quantity) AS total_booked, eq.available_stock
         FROM event_equipment ee
         JOIN equipment eq ON ee.equipment_id = eq.id
         JOIN events e ON ee.event_id = e.id
         WHERE ee.equipment_id = ?
           AND e.event_date = ?
           AND e.status NOT IN ('cancel', 'selesai')
         GROUP BY ee.equipment_id, eq.name, e.name, e.event_date, eq.available_stock\`,
        [item.equipmentId, eventDate]
      );

      if (conflictRows.length > 0) {
        const conflict = conflictRows[0];
        const remaining = conflict.available_stock - conflict.total_booked;
        if (remaining < item.quantity) {
          // Bentrok jadwal terdeteksi -> ROLLBACK seketika
          await connection.rollback();
          return {
            success: false,
            type: 'EQUIPMENT_SCHEDULE_CONFLICT',
            error: \`Konflik Jadwal: "\${conflict.equipment_name}" sudah dialokasikan di "\${conflict.event_name}" pada tanggal \${eventDate}. Sisa unit tersedia: \${Math.max(0, remaining)}.\`,
          };
        }
      }
    }

    // 5. Simpan Data Event & Alokasi
    const [eventResult] = await connection.query(
      \`INSERT INTO events (name, type, event_date, location, client_id, total_amount) VALUES (?, ?, ?, ?, ?, ?)\`,
      [name, type, eventDate, location, clientId, params.totalAmount || 0]
    );
    const eventId = eventResult.insertId;

    for (const item of equipment) {
      await connection.query('INSERT INTO event_equipment (event_id, equipment_id, quantity) VALUES (?, ?, ?)', [eventId, item.equipmentId, item.quantity]);
      await connection.query('UPDATE equipment SET available_stock = GREATEST(available_stock - ?, 0) WHERE id = ?', [item.quantity, item.equipmentId]);
    }

    // 6. COMMIT Transaksi
    await connection.commit();
    return { success: true, eventId };

  } catch (error) {
    try { await connection.rollback(); } catch (_) {}
    throw error;
  } finally {
    connection.release(); // Pastikan koneksi selalu kembali ke pool
  }
}`;
  out += codeBlock(coreCode, 'Listing 3.3 Implementasi createEventWithLocking pada bookingTransaction.js');

  // 3.4 Implementasi Fitur dan Proses Utama
  out += h2('3.4 Implementasi Fitur dan Proses Utama');
  out += p('Integrasi antara controller Express.js dan modul transaksi diwujudkan pada berkas backend/controllers/eventsController.js. Endpoint POST /api/events mengekstrak payload permintaan, menjalankan fungsi createEventWithLocking, dan mencatat hasil eksekusi ke tabel audit booking_logs.');
  out += p('Apabila fungsi mengembalikan status gagal dengan tipe EQUIPMENT_SCHEDULE_CONFLICT atau INSUFFICIENT_STOCK, controller memetakan status menjadi HTTP 409 Conflict dan memanggil writeBookingLog dengan hasil "conflict". Jika berhasil, status HTTP 201 Created dikembalikan dan log dicatat dengan hasil "success". Seluruh penanganan kegagalan sistematis ini memastikan klien menerima pesan yang jelas dan manajer operasional memiliki visibilitas atas setiap percobaan alokasi.');

  // 3.5 Implementasi Antarmuka Pengguna
  out += h2('3.5 Implementasi Antarmuka Pengguna');
  out += p('Antarmuka pengguna pembuatan event diimplementasikan pada frontend/app/admin/events/new/page.tsx menggunakan komponen React terkompilasi. Formulir menyediakan input nama acara, pilihan kategori acara, pemilih tanggal pelaksanaan, dan pemilihan lokasi venue.');
  out += p('Daftar inventaris peralatan ditampilkan secara dinamis melalui kueri ke endpoint GET /api/equipment. Setiap item peralatan dilengkapi tombol tambah/kurang kuantitas dan label kuantitas stok yang tersedia. Saat tombol simpan diklik, fungsi handleSubmit mengirimkan request POST ke API server. Jika server mengembalikan status HTTP 409 Conflict, pustaka notifikasi toast.error(res.error) menampilkan pemberitahuan peringatan mengambang di pojok layar, sehingga pengguna dapat langsung menyesuaikan kuantitas alat atau menawarkan alternatif paket kepada klien.');

  // 3.6 Implementasi Luaran Perangkat Lunak
  out += h2('3.6 Implementasi Luaran Perangkat Lunak');
  out += p('Sistem menghasilkan dua bentuk luaran perangkat lunak terverifikasi:');
  out += p('1. Respons REST API JSON Informatif:\nContoh luaran respons konflik:\n{\n  "success": false,\n  "type": "EQUIPMENT_SCHEDULE_CONFLICT",\n  "error": "Konflik Jadwal Peralatan: \\"Moving Beam 230\\" sudah digunakan di event \\"Konser Musik\\" pada tanggal 2026-12-15. Sisa unit tersedia: 2."\n}');
  out += p('2. Baris Catatan Log Audit (booking_logs):\nSetiap request tercatat dengan atribut lengkap: ID event (atau NULL jika ditolak), user_id operator, action (create/update), result (success/conflict/error), tipe konflik, pesan galat, ringkasan payload JSON, dan cap waktu pencatatan (created_at).');

  // 3.7 Implementasi Integrasi dan Kontrol
  out += h2('3.7 Implementasi Integrasi dan Kontrol');
  out += p('Integrasi antar-layanan diamankan dengan middleware autentikasi verifyToken pada backend/middlewares/auth.js yang memverifikasi signature JWT dan masa kedaluwarsa token. Kontrol koneksi basis data menerapkan pelepasan koneksi deterministik di dalam blok finally pada seluruh fungsi transaksi, guna mencegah kebocoran koneksi (connection pool exhaustion).');

  // 3.8 Perubahan Teknis dan Status Implementasi
  out += h2('3.8 Perubahan Teknis dan Status Implementasi');
  out += p('Selama tahapan implementasi, tim mencatat evolusi teknis arsitektur penting:');
  out += p('1. Eliminasi Deadlock Melalui Sorting ID:\nPada pengujian stress testing tahap awal, transaksi yang memesan banyak peralatan secara bersamaan dengan urutan ID acak sesekali memicu galat deadlock (Deadlock found when trying to get lock). Masalah ini diselesaikan secara tuntas dengan menyisipkan logika sortedIds = [...new Set(equipIds)].sort((a,b) => a - b). Dengan menjamin seluruh transaksi mengunci baris peralatan dalam urutan numerik yang sama persis, kondisi cyclic wait tereliminasi secara matematis.');
  out += p('2. Pemisahan Logika Pembanding (Varian A):\nUntuk keperluan evaluasi ilmiah Capstone Project, dibangun modul backend/utils/bookingNoLock.js (Varian A) yang mereplikasi alur pembuatan event tanpa query FOR UPDATE, sehingga perbandingan kinerja dan integritas data dapat dilakukan secara adil pada basis data yang sama.');

  out += p('Matriks status pemenuhan implementasi perangkat lunak dirangkum pada Tabel 3.2, membuktikan seluruh komponen inti telah selesai diimplementasikan.');
  const statusHeaders = ['Komponen Perangkat Lunak', 'Modul / Berkas Sumber', 'Kesiapan Teknis', 'Keterangan Status'];
  const statusData = [
    ['Koneksi Pool MySQL', 'backend/config/db.js', '100% Selesai', 'Connection pooling 10 koneksi teruji stabil.'],
    ['Skema Tabel Transaksional', 'database/schema.sql', '100% Selesai', 'Tabel equipment, events, booking_logs aktif di MySQL InnoDB.'],
    ['Pessimistic Locking & Transaksi', 'backend/utils/bookingTransaction.js', '100% Selesai', 'Fungsi createEventWithLocking & updateEventWithLocking aktif.'],
    ['Varian Pembanding Non-Locking', 'backend/utils/bookingNoLock.js', '100% Selesai', 'Endpoint benchmark Varian A siap diuji.'],
    ['Controller Event & Log Audit', 'backend/controllers/eventsController.js', '100% Selesai', 'Pencatatan writeBookingLog terintegrasi.'],
    ['Antarmuka Form Pemesanan', 'frontend/app/admin/events/new/page.tsx', '100% Selesai', 'Form New Event terintegrasi toast notification.'],
    ['Skrip Uji Konkurensi & Benchmark', 'backend/benchmark-locking.js & test-concurrency.js', '100% Selesai', 'Skrip otomatisasi uji beban Promise.all() siap dijalankan.']
  ];
  out += table(statusHeaders, statusData, [2200, 2800, 1400, 2100], { title: 'Tabel 3.2 Matriks Status Implementasi Komponen Perangkat Lunak' });

  return out;
}

module.exports = { getBab3 };

