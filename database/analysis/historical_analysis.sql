-- =====================================================================
-- Analisis Data Historis untuk Penguat Latar Belakang Tugas Akhir
-- Database: event_lighting (MySQL 8+, memakai window function / CTE)
-- Semua query bersifat READ-ONLY (SELECT). Aman dijalankan di data produksi.
--
-- Asumsi: event berstatus 'cancel' tidak memakai alat.
-- Event 'pending','survey','deal','running','selesai' dianggap memakai alat
-- pada event_date-nya. Sesuaikan jika aturan bisnis berbeda.
-- =====================================================================


-- ---------------------------------------------------------------------
-- Q1. Gambaran umum data (jumlah event per status dan per bulan)
--     Tujuan: menunjukkan skala data di Bab I / Bab IV
-- ---------------------------------------------------------------------
SELECT status, COUNT(*) AS jumlah_event
FROM events
GROUP BY status
ORDER BY jumlah_event DESC;

SELECT DATE_FORMAT(event_date, '%Y-%m') AS bulan,
       COUNT(*)                          AS jumlah_event,
       COUNT(DISTINCT event_date)        AS jumlah_tanggal_berbeda
FROM events
WHERE status <> 'cancel'
GROUP BY bulan
ORDER BY bulan;


-- ---------------------------------------------------------------------
-- Q2. Utilisasi alat per tanggal
--     pemakaian = SUM(quantity) event aktif pada tanggal tersebut
--     Tujuan: berapa kali pemakaian mendekati / melebihi total_stock
-- ---------------------------------------------------------------------
SELECT eq.id            AS equipment_id,
       eq.name          AS alat,
       e.event_date     AS tanggal,
       eq.total_stock,
       SUM(ee.quantity) AS dipakai,
       ROUND(SUM(ee.quantity) / eq.total_stock * 100, 1) AS utilisasi_persen,
       COUNT(DISTINCT e.id) AS jumlah_event_di_tanggal
FROM event_equipment ee
JOIN events    e  ON e.id  = ee.event_id
JOIN equipment eq ON eq.id = ee.equipment_id
WHERE e.status <> 'cancel' AND eq.total_stock > 0
GROUP BY eq.id, eq.name, e.event_date, eq.total_stock
ORDER BY utilisasi_persen DESC;


-- ---------------------------------------------------------------------
-- Q3. Ringkasan: berapa kombinasi (alat, tanggal) yang berada di zona rawan
--     Tujuan: satu angka kuat untuk latar belakang
--     (contoh: "X% kombinasi alat-tanggal memakai >= 80% stok")
-- ---------------------------------------------------------------------
WITH pemakaian AS (
  SELECT ee.equipment_id, e.event_date, eq.total_stock,
         SUM(ee.quantity) AS dipakai
  FROM event_equipment ee
  JOIN events    e  ON e.id  = ee.event_id
  JOIN equipment eq ON eq.id = ee.equipment_id
  WHERE e.status <> 'cancel' AND eq.total_stock > 0
  GROUP BY ee.equipment_id, e.event_date, eq.total_stock
)
SELECT COUNT(*)                                        AS total_kombinasi,
       SUM(dipakai >  total_stock)                     AS melebihi_stok,
       SUM(dipakai =  total_stock)                     AS tepat_habis,
       SUM(dipakai >= 0.8 * total_stock
           AND dipakai < total_stock)                  AS rawan_80_99_persen,
       ROUND(SUM(dipakai >= 0.8 * total_stock) / COUNT(*) * 100, 1)
                                                       AS persen_kombinasi_rawan
FROM pemakaian;


-- ---------------------------------------------------------------------
-- Q4. Tanggal dengan lebih dari satu event (multi-venue)
--     Sesuai wawancara poin 1: event kedua/ketiga hanya diterima jika alat cukup
-- ---------------------------------------------------------------------
SELECT event_date AS tanggal,
       COUNT(*)   AS jumlah_event,
       GROUP_CONCAT(name ORDER BY id SEPARATOR ' | ') AS daftar_event
FROM events
WHERE status <> 'cancel'
GROUP BY event_date
HAVING COUNT(*) > 1
ORDER BY jumlah_event DESC, tanggal;

SELECT jumlah_event, COUNT(*) AS jumlah_tanggal
FROM (
  SELECT event_date, COUNT(*) AS jumlah_event
  FROM events WHERE status <> 'cancel'
  GROUP BY event_date
) t
GROUP BY jumlah_event
ORDER BY jumlah_event;


-- ---------------------------------------------------------------------
-- Q5. Alat yang paling sering menjadi "bottleneck"
--     Tujuan: dasar keputusan pembelian stok (wawancara poin 2)
-- ---------------------------------------------------------------------
WITH pemakaian AS (
  SELECT ee.equipment_id, e.event_date, SUM(ee.quantity) AS dipakai
  FROM event_equipment ee
  JOIN events e ON e.id = ee.event_id
  WHERE e.status <> 'cancel'
  GROUP BY ee.equipment_id, e.event_date
)
SELECT eq.id, eq.name, eq.category, eq.total_stock,
       MAX(p.dipakai)                                   AS pemakaian_tertinggi,
       ROUND(MAX(p.dipakai) / eq.total_stock * 100, 1)  AS utilisasi_puncak_persen,
       SUM(p.dipakai >= 0.8 * eq.total_stock)           AS jumlah_hari_rawan,
       SUM(p.dipakai >  eq.total_stock)                 AS jumlah_hari_melebihi_stok
FROM pemakaian p
JOIN equipment eq ON eq.id = p.equipment_id
WHERE eq.total_stock > 0
GROUP BY eq.id, eq.name, eq.category, eq.total_stock
ORDER BY utilisasi_puncak_persen DESC
LIMIT 20;


-- ---------------------------------------------------------------------
-- Q6. BUKTI BUG STOK GLOBAL
--     Bandingkan available_stock tersimpan dengan nilai yang seharusnya
--     jika dihitung dari event yang masih aktif (belum selesai / cancel).
--     Selisih != 0 berarti stok tersimpan tidak sinkron dengan data booking.
-- ---------------------------------------------------------------------
SELECT eq.id, eq.name, eq.total_stock, eq.available_stock,
       COALESCE(a.dipegang, 0)                          AS dipegang_event_aktif,
       eq.total_stock - COALESCE(a.dipegang, 0)         AS available_seharusnya,
       eq.available_stock - (eq.total_stock - COALESCE(a.dipegang, 0)) AS selisih
FROM equipment eq
LEFT JOIN (
  SELECT ee.equipment_id, SUM(ee.quantity) AS dipegang
  FROM event_equipment ee
  JOIN events e ON e.id = ee.event_id
  WHERE e.status IN ('pending','survey','deal','running')
  GROUP BY ee.equipment_id
) a ON a.equipment_id = eq.id
WHERE eq.available_stock <> eq.total_stock - COALESCE(a.dipegang, 0)
ORDER BY ABS(eq.available_stock - (eq.total_stock - COALESCE(a.dipegang, 0))) DESC;


-- ---------------------------------------------------------------------
-- Q7. SIMULASI PENOLAKAN SALAH (false rejection) logika lama vs per tanggal
--     Untuk tiap baris event_equipment (urut waktu dibuat), hitung:
--       - pemakaian sebelumnya secara GLOBAL (logika lama: event yang belum
--         lewat tanggalnya dianggap masih memegang stok)
--       - pemakaian sebelumnya PADA TANGGAL YANG SAMA (logika benar)
--     lalu klasifikasikan.
--     CATATAN: ini simulasi pendekatan, bukan reka ulang persis.
-- ---------------------------------------------------------------------
WITH baris AS (
  SELECT ee.id AS ee_id, ee.equipment_id, ee.quantity,
         e.id AS event_id, e.event_date, e.created_at, eq.total_stock
  FROM event_equipment ee
  JOIN events    e  ON e.id  = ee.event_id
  JOIN equipment eq ON eq.id = ee.equipment_id
  WHERE e.status <> 'cancel'
),
hitung AS (
  SELECT b.*,
    (SELECT COALESCE(SUM(b2.quantity), 0) FROM baris b2
      WHERE b2.equipment_id = b.equipment_id
        AND (b2.created_at, b2.ee_id) < (b.created_at, b.ee_id)
        AND b2.event_date >= DATE(b.created_at)) AS pakai_global_sebelumnya,
    (SELECT COALESCE(SUM(b2.quantity), 0) FROM baris b2
      WHERE b2.equipment_id = b.equipment_id
        AND b2.event_date = b.event_date
        AND (b2.created_at, b2.ee_id) < (b.created_at, b.ee_id)) AS pakai_tanggal_sebelumnya
  FROM baris b
)
SELECT
  COUNT(*)                                                       AS total_permintaan,
  SUM(total_stock - pakai_tanggal_sebelumnya <  quantity)        AS seharusnya_ditolak_overbooking,
  SUM(total_stock - pakai_tanggal_sebelumnya >= quantity
      AND total_stock - pakai_global_sebelumnya <  quantity)     AS ditolak_salah_logika_lama
FROM hitung;


-- ---------------------------------------------------------------------
-- Q8. Lead time pemesanan (jarak hari dibuat -> hari event)
--     Tujuan: mendukung wawancara poin 3 (tidak ada pesanan mendadak)
--     atau justru membantahnya jika ada lead time sangat pendek.
-- ---------------------------------------------------------------------
SELECT CASE
         WHEN DATEDIFF(event_date, DATE(created_at)) < 0   THEN 'a. data dibuat setelah event (input manual/backdate)'
         WHEN DATEDIFF(event_date, DATE(created_at)) <= 3  THEN 'b. 0-3 hari (mendadak)'
         WHEN DATEDIFF(event_date, DATE(created_at)) <= 7  THEN 'c. 4-7 hari'
         WHEN DATEDIFF(event_date, DATE(created_at)) <= 30 THEN 'd. 8-30 hari'
         ELSE 'e. > 30 hari'
       END AS lead_time,
       COUNT(*) AS jumlah_event
FROM events
WHERE status <> 'cancel'
GROUP BY lead_time
ORDER BY lead_time;


-- ---------------------------------------------------------------------
-- Q9. Pembatalan: jumlah, status DP, dan nilai uang yang terdampak
--     Tujuan: mendukung aturan potongan 20% (wawancara poin 4)
-- ---------------------------------------------------------------------
SELECT COUNT(*)                         AS jumlah_event_cancel,
       SUM(paid_amount > 0)             AS cancel_yang_sudah_bayar,
       SUM(paid_amount)                 AS total_uang_masuk_event_cancel,
       ROUND(SUM(dp_amount) , 0)        AS total_dp_tercatat
FROM events
WHERE status = 'cancel';

SELECT ROUND(SUM(status = 'cancel') / COUNT(*) * 100, 1) AS persen_pembatalan
FROM events;


-- ---------------------------------------------------------------------
-- Q10. Sinkronisasi jadwal dan pembayaran (wawancara poin 9)
--      Bukti data jadwal dan pembayaran bisa tidak selaras.
-- ---------------------------------------------------------------------
-- (a) Event sudah deal/running/selesai tetapi belum ada pembayaran DP lunas
SELECT e.id, e.name, e.event_date, e.status, e.dp_amount, e.paid_amount
FROM events e
LEFT JOIN payments p
       ON p.event_id = e.id AND p.payment_type = 'dp' AND p.status = 'paid'
WHERE e.status IN ('deal','running','selesai')
  AND p.id IS NULL;

-- (b) paid_amount di events tidak sama dengan jumlah payments yang lunas
SELECT e.id, e.name, e.status, e.paid_amount,
       COALESCE(SUM(CASE WHEN p.status = 'paid' THEN p.amount END), 0) AS total_payment_lunas
FROM events e
LEFT JOIN payments p ON p.event_id = e.id
GROUP BY e.id, e.name, e.status, e.paid_amount
HAVING e.paid_amount <> total_payment_lunas;


-- ---------------------------------------------------------------------
-- Q11. Beban kru per tanggal (pendukung; kru kurang dapat ditoleransi)
-- ---------------------------------------------------------------------
SELECT e.event_date AS tanggal,
       COUNT(DISTINCT e.id)      AS jumlah_event,
       COUNT(ec.crew_id)         AS total_penugasan,
       COUNT(DISTINCT ec.crew_id) AS kru_unik,
       COUNT(ec.crew_id) - COUNT(DISTINCT ec.crew_id) AS penugasan_ganda
FROM events e
JOIN event_crew ec ON ec.event_id = e.id
WHERE e.status <> 'cancel'
GROUP BY e.event_date
HAVING penugasan_ganda > 0
ORDER BY penugasan_ganda DESC;
