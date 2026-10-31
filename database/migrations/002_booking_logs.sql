-- Migration 002: Tambah tabel booking_logs untuk mencatat log transaksi alokasi
-- Dibutuhkan oleh writeBookingLog() di backend/utils/bookingTransaction.js
-- Merupakan luaran LUA-05 pada penelitian Tugas Akhir:
--   "Implementasi Pessimistic Locking dan Database Transaction untuk Mencegah
--    Overbooking pada Sistem Manajemen Produksi Event Berbasis Web"

USE event_lighting;

CREATE TABLE IF NOT EXISTS booking_logs (
  id             BIGINT AUTO_INCREMENT PRIMARY KEY,
  event_id       INT            NULL,
  user_id        INT            NOT NULL,
  action         ENUM('create','update') NOT NULL,
  result         ENUM('success','conflict','error') NOT NULL,
  conflict_type  VARCHAR(80)    NULL     COMMENT 'EQUIPMENT_NOT_FOUND | INSUFFICIENT_STOCK | EQUIPMENT_SCHEDULE_CONFLICT | CREW_SCHEDULE_CONFLICT | NOT_FOUND',
  error_message  TEXT           NULL,
  request_payload JSON          NULL     COMMENT 'Ringkasan payload permintaan (bukan full body)',
  created_at     TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT fk_booking_logs_event
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL,

  CONSTRAINT fk_booking_logs_user
    FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,

  INDEX idx_booking_logs_result      (result),
  INDEX idx_booking_logs_user        (user_id),
  INDEX idx_booking_logs_event       (event_id),
  INDEX idx_booking_logs_created     (created_at),
  INDEX idx_booking_logs_action      (action)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Log setiap percobaan booking/update event: sukses, ditolak (conflict), atau gagal (error)';
