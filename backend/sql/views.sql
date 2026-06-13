-- Reporting views for FAARSA-CAR-WASH
USE faarsa_car_wash;

-- Detailed registration view
CREATE OR REPLACE VIEW v_pendaftaran_detail AS
SELECT
  p.id AS pendaftaran_id,
  p.queue_no,
  p.register_time,
  p.status AS status_pendaftaran,
  c.id AS customer_id,
  c.name AS customer_name,
  c.phone AS customer_phone,
  c.address AS customer_address,
  c.license_plate,
  tm.name AS tipe_mobil,
  jc.id AS jenis_cucian_id,
  jc.nama AS jenis_cucian,
  jc.biaya AS biaya_cucian
FROM pendaftaran p
JOIN customers c ON c.id = p.customer_id
LEFT JOIN type_mobil tm ON tm.id = c.type_mobil_id
JOIN jenis_cucian jc ON jc.id = p.jenis_cucian_id;

-- Detailed transaction view
CREATE OR REPLACE VIEW v_transaksi_detail AS
SELECT
  t.id AS transaksi_id,
  t.invoice_no,
  t.total,
  t.status AS status_transaksi,
  t.paid_at,
  t.created_at AS transaksi_created_at,
  p.id AS pendaftaran_id,
  p.queue_no,
  p.register_time,
  p.status AS status_pendaftaran,
  c.id AS customer_id,
  c.name AS customer_name,
  c.license_plate,
  jc.nama AS jenis_cucian,
  jc.biaya,
  u.id AS responsible_user_id,
  u.name AS responsible_user_name,
  u.username AS responsible_username
FROM transaksi t
JOIN pendaftaran p ON p.id = t.pendaftaran_id
JOIN customers c ON c.id = p.customer_id
JOIN jenis_cucian jc ON jc.id = p.jenis_cucian_id
LEFT JOIN users u ON u.id = t.responsible_user_id;

-- Summary revenue by day
CREATE OR REPLACE VIEW v_revenue_daily AS
SELECT
  DATE(t.paid_at) AS tanggal,
  COUNT(*) AS jumlah_transaksi,
  SUM(t.total) AS pendapatan
FROM transaksi t
WHERE t.status = 'Lunas' AND t.paid_at IS NOT NULL
GROUP BY DATE(t.paid_at)
ORDER BY tanggal DESC;
