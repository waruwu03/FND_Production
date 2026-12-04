

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(180) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin','client','crew') NOT NULL DEFAULT 'client',
  phone VARCHAR(20),
  avatar_url VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  user_agent VARCHAR(255),
  ip_address VARCHAR(64),
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_refresh_tokens_user (user_id),
  INDEX idx_refresh_tokens_expires (expires_at)
);

CREATE TABLE IF NOT EXISTS crew (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  name VARCHAR(120) NOT NULL,
  role VARCHAR(80) NOT NULL,
  phone VARCHAR(40),
  status ENUM('available','on_job') NOT NULL DEFAULT 'available',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_crew_status (status),
  INDEX idx_crew_user (user_id)
);

CREATE TABLE IF NOT EXISTS equipment (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(140) NOT NULL,
  description TEXT,
  category VARCHAR(80),
  image_url VARCHAR(255),
  total_stock INT NOT NULL DEFAULT 0,
  available_stock INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CHECK (total_stock >= 0),
  CHECK (available_stock >= 0),
  INDEX idx_equipment_name (name)
);

CREATE TABLE IF NOT EXISTS events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  type VARCHAR(80) NOT NULL,
  event_date DATE NOT NULL,
  start_time VARCHAR(10) NULL,
  end_time VARCHAR(10) NULL,
  location VARCHAR(180) NOT NULL,
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  venue_area_m2 INT NULL,
  allocation_notes TEXT NULL,
  notes TEXT,
  status ENUM('pending','survey','deal','running','selesai','cancel') NOT NULL DEFAULT 'pending',
  client_id INT NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  dp_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  paid_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  discount_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  logistics_price DECIMAL(10,2) NOT NULL DEFAULT 0,
  reference_images JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_events_status (status),
  INDEX idx_events_client (client_id)
);

CREATE TABLE IF NOT EXISTS event_equipment (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  equipment_id INT NOT NULL,
  quantity INT NOT NULL,
  source_type ENUM('internal','relay','vendor') NOT NULL DEFAULT 'internal',
  relay_from_event_id INT NULL,
  vendor_qty INT NOT NULL DEFAULT 0,
  allocation_note VARCHAR(255) NULL,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (equipment_id) REFERENCES equipment(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS event_crew (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  crew_id INT NOT NULL,
  task VARCHAR(120),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (crew_id) REFERENCES crew(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_type ENUM('dp','full') NOT NULL,
  status ENUM('paid','unpaid') NOT NULL DEFAULT 'unpaid',
  proof_url VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  INDEX idx_payments_status (status)
);

CREATE TABLE IF NOT EXISTS event_checkins (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  crew_user_id INT NOT NULL,
  check_in_at DATETIME NULL,
  check_out_at DATETIME NULL,
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (crew_user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uniq_event_checkin_crew (event_id, crew_user_id),
  INDEX idx_event_checkins_event (event_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(50) DEFAULT 'info',
  is_read BOOLEAN DEFAULT FALSE,
  link VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel log transaksi alokasi untuk penelitian TA (LUA-05):
-- Mencatat setiap percobaan create/update event beserta hasilnya
-- (sukses, ditolak karena konflik, atau gagal karena error).
-- Diisi oleh writeBookingLog() di backend/utils/bookingTransaction.js.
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

  INDEX idx_booking_logs_result  (result),
  INDEX idx_booking_logs_user    (user_id),
  INDEX idx_booking_logs_event   (event_id),
  INDEX idx_booking_logs_created (created_at),
  INDEX idx_booking_logs_action  (action)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  COMMENT='Log setiap percobaan booking/update event: sukses, ditolak, atau gagal';

