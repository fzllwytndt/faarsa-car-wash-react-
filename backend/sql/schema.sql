-- FAARSA-CAR-WASH MySQL schema (MySQL 8.0+)
-- Creates database, tables, constraints, indexes, and core triggers

SET NAMES utf8mb4;
SET time_zone = '+00:00';

CREATE DATABASE IF NOT EXISTS faarsa_car_wash
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE faarsa_car_wash;

-- Users (admin/staff)
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  role ENUM('admin','staff') NOT NULL DEFAULT 'staff',
  email VARCHAR(100),
  phone VARCHAR(30),
  status ENUM('active','inactive') NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Vehicle Types
CREATE TABLE IF NOT EXISTS type_mobil (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Customers
CREATE TABLE IF NOT EXISTS customers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(30),
  address VARCHAR(255),
  license_plate VARCHAR(30) NOT NULL,
  type_mobil_id INT UNSIGNED,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_customers_license_plate UNIQUE (license_plate),
  CONSTRAINT fk_customers_type_mobil FOREIGN KEY (type_mobil_id)
    REFERENCES type_mobil(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB;

-- Wash Types (Jenis Cucian)
CREATE TABLE IF NOT EXISTS jenis_cucian (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL UNIQUE,
  biaya INT UNSIGNED NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT ck_jenis_cucian_biaya CHECK (biaya >= 0)
) ENGINE=InnoDB;

-- Registrations (Pendaftaran)
CREATE TABLE IF NOT EXISTS pendaftaran (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  queue_no VARCHAR(50) NOT NULL,
  register_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  customer_id BIGINT UNSIGNED NOT NULL,
  jenis_cucian_id INT UNSIGNED NOT NULL,
  status ENUM('Pendaftaran','Dalam Pengerjaan','Selesai','Batal') NOT NULL DEFAULT 'Pendaftaran',
  notes VARCHAR(255),
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_pendaftaran_queue_no UNIQUE (queue_no),
  INDEX idx_pendaftaran_customer (customer_id),
  INDEX idx_pendaftaran_jenis (jenis_cucian_id),
  CONSTRAINT fk_pendaftaran_customer FOREIGN KEY (customer_id)
    REFERENCES customers(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_pendaftaran_jenis FOREIGN KEY (jenis_cucian_id)
    REFERENCES jenis_cucian(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Transactions (Transaksi)
CREATE TABLE IF NOT EXISTS transaksi (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  pendaftaran_id BIGINT UNSIGNED NOT NULL,
  invoice_no VARCHAR(50) NOT NULL,
  total DECIMAL(12,2) NOT NULL,
  status ENUM('Belum Lunas','Lunas') NOT NULL DEFAULT 'Belum Lunas',
  responsible_user_id BIGINT UNSIGNED,
  paid_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uk_transaksi_pendaftaran UNIQUE (pendaftaran_id),
  CONSTRAINT uk_transaksi_invoice UNIQUE (invoice_no),
  INDEX idx_transaksi_user (responsible_user_id),
  CONSTRAINT fk_transaksi_pendaftaran FOREIGN KEY (pendaftaran_id)
    REFERENCES pendaftaran(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_transaksi_user FOREIGN KEY (responsible_user_id)
    REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB;

-- Feedback
CREATE TABLE IF NOT EXISTS feedback (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(100),
  pesan TEXT NOT NULL,
  point_kebersihan INT UNSIGNED NOT NULL DEFAULT 0,
  point_keramahan INT UNSIGNED NOT NULL DEFAULT 0,
  point_ketelitian INT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT ck_feedback_points CHECK (
    point_kebersihan BETWEEN 0 AND 100 AND
    point_keramahan BETWEEN 0 AND 100 AND
    point_ketelitian BETWEEN 0 AND 100
  )
) ENGINE=InnoDB;

-- Reports metadata (optional; views will be provided separately)
CREATE TABLE IF NOT EXISTS laporan (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  jenis ENUM('pendaftaran','transaksi') NOT NULL,
  periode_mulai DATE NOT NULL,
  periode_selesai DATE NOT NULL,
  total_transaksi INT UNSIGNED NOT NULL DEFAULT 0,
  total_pendapatan DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  dibuat_oleh BIGINT UNSIGNED,
  dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_laporan_user FOREIGN KEY (dibuat_oleh)
    REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB;

-- Trigger: auto-generate queue_no if NULL using date + daily sequence
DELIMITER $$
CREATE TRIGGER trg_pendaftaran_queue_no
BEFORE INSERT ON pendaftaran
FOR EACH ROW
BEGIN
  IF NEW.queue_no IS NULL OR NEW.queue_no = '' THEN
    SET @reg_date = COALESCE(DATE(NEW.register_time), CURRENT_DATE());
    SET @last_seq = (
      SELECT COALESCE(MAX(CAST(SUBSTRING_INDEX(queue_no,'/',-1) AS UNSIGNED)), 0)
      FROM pendaftaran
      WHERE DATE(register_time) = @reg_date
    );
    SET NEW.queue_no = CONCAT(DATE_FORMAT(@reg_date, '%Y-%m-%d'), '/', @last_seq + 1);
  END IF;
END$$
DELIMITER ;

-- Trigger: auto-compute transaksi.total from pendaftaran->jenis_cucian.biaya
DELIMITER $$
CREATE TRIGGER trg_transaksi_set_total
BEFORE INSERT ON transaksi
FOR EACH ROW
BEGIN
  IF NEW.total IS NULL OR NEW.total = 0 THEN
    SELECT jc.biaya INTO NEW.total
    FROM pendaftaran p
    JOIN jenis_cucian jc ON jc.id = p.jenis_cucian_id
    WHERE p.id = NEW.pendaftaran_id
    LIMIT 1;
  END IF;
END$$
DELIMITER ;

-- Trigger: set paid_at when status becomes 'Lunas'
DELIMITER $$
CREATE TRIGGER trg_transaksi_set_paid_at
BEFORE INSERT ON transaksi
FOR EACH ROW
BEGIN
  IF NEW.status = 'Lunas' AND (NEW.paid_at IS NULL) THEN
    SET NEW.paid_at = CURRENT_TIMESTAMP();
  END IF;
END$$
DELIMITER ;

DELIMITER $$
CREATE TRIGGER trg_transaksi_update_paid_at
BEFORE UPDATE ON transaksi
FOR EACH ROW
BEGIN
  IF NEW.status = 'Lunas' AND (OLD.paid_at IS NULL) THEN
    SET NEW.paid_at = COALESCE(NEW.paid_at, CURRENT_TIMESTAMP());
  END IF;
END$$
DELIMITER ;
