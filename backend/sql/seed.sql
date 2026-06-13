-- Seed data for FAARSA-CAR-WASH
USE faarsa_car_wash;

-- Admin user (replace password_hash with bcrypt when wiring auth)
INSERT INTO users (username, password_hash, name, role, email, phone)
VALUES
('admin', '$2b$10$Q1FhaXJzYUFkbWluUGxhY2Vob2xkZXIuLi4uLi4uLi4uLi4uLi4uLi4', 'Administrator', 'admin', 'admin@example.com', '08111111111');

-- Vehicle types
INSERT INTO type_mobil (name) VALUES
('Sedan'),
('SUV'),
('MPV'),
('Pickup'),
('Off Road');

-- Wash types
INSERT INTO jenis_cucian (nama, biaya) VALUES
('Cucian Menyeluruh', 45000),
('Cucian Body', 35000),
('Detailing Interior', 150000);

-- Customers
INSERT INTO customers (name, phone, address, license_plate, type_mobil_id) VALUES
('John Doe', '081234567890', 'Jl. Merdeka No. 1', 'B1234XYZ', (SELECT id FROM type_mobil WHERE name='SUV')),
('Jane Smith', '081234567891', 'Jl. Sudirman No. 2', 'B5678XYZ', (SELECT id FROM type_mobil WHERE name='Sedan'));

-- Registrations (explicit queue_no examples)
INSERT INTO pendaftaran (queue_no, register_time, customer_id, jenis_cucian_id, status, notes)
VALUES
('2026-01-22/1', NOW(), (SELECT id FROM customers WHERE license_plate='B1234XYZ'), (SELECT id FROM jenis_cucian WHERE nama='Cucian Menyeluruh'), 'Pendaftaran', 'Pertama kali'),
('2026-01-22/2', NOW(), (SELECT id FROM customers WHERE license_plate='B5678XYZ'), (SELECT id FROM jenis_cucian WHERE nama='Cucian Body'), 'Pendaftaran', 'Customer repeat');

-- Transactions (total will be set by trigger if 0)
INSERT INTO transaksi (pendaftaran_id, invoice_no, total, status, responsible_user_id)
VALUES
((SELECT id FROM pendaftaran WHERE queue_no='2026-01-22/1'), 'INV-20260122-0001', 0, 'Lunas', (SELECT id FROM users WHERE username='admin')),
((SELECT id FROM pendaftaran WHERE queue_no='2026-01-22/2'), 'INV-20260122-0002', 0, 'Belum Lunas', (SELECT id FROM users WHERE username='admin'));

-- Feedback
INSERT INTO feedback (nama, email, pesan, point_kebersihan, point_keramahan, point_ketelitian)
VALUES
('Erdiman', 'erdiman@gmail.com', 'Sangat puas', 90, 90, 90),
('Adit Wijaya', 'aditwijaya@gmail.com', 'Pelayanannya sangat baik dan memuaskan', 90, 80, 90);
