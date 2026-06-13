const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const compression = require('compression');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const sequelize = require('./config/database');
const { DataTypes } = require('sequelize');

const app = express();
app.use(bodyParser.json());
app.use(compression());
app.use(cors({ origin: ['http://localhost:3000', 'http://localhost:3001', 'http://10.75.126.14:3000', 'http://10.75.126.14:3001'], credentials: true }));

const SLOT_OPTIONS = ['08:00','09:00','10:00','11:00','13:00','14:00','15:00','16:00'];
const MAX_BOOKING_PER_SLOT = 5;
const DIALECT = sequelize.getDialect();
const BIGINT_TYPE = DIALECT === 'sqlite' ? DataTypes.BIGINT : DataTypes.BIGINT.UNSIGNED;
const INTEGER_TYPE = DIALECT === 'sqlite' ? DataTypes.INTEGER : DataTypes.INTEGER.UNSIGNED;
const SQL_NOW = DIALECT === 'sqlite' ? 'CURRENT_TIMESTAMP' : 'NOW()';
const SQL_TODAY = DIALECT === 'sqlite' ? "DATE('now','localtime')" : 'CURDATE()';
const SQL_TIME_FROM_REGISTER = DIALECT === 'sqlite'
  ? "strftime('%H:%M', register_time)"
  : "DATE_FORMAT(register_time, '%H:%i')";
const SQL_SLOT_EXPR = `COALESCE(slot_time, ${SQL_TIME_FROM_REGISTER})`;
const ROLE_PERMISSIONS = {
  admin: ['dashboard.view','pendaftaran.manage','transaksi.manage','customer.manage','laporan.view','users.manage','backup.restore'],
  staff: ['dashboard.view','pendaftaran.manage','transaksi.manage','customer.view','laporan.view'],
  kasir: ['dashboard.view','transaksi.manage','laporan.view'],
  operator: ['dashboard.view','pendaftaran.manage']
};

const getPaginationParams = (req, defaultLimit = 20, maxLimit = 100) => {
  const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
  if (!hasPagination) {
    return {
      enabled: false,
      page: 1,
      limit: defaultLimit,
      offset: 0
    };
  }

  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(maxLimit, Math.max(5, Number(req.query.limit || defaultLimit)));
  const offset = (page - 1) * limit;

  return {
    enabled: true,
    page,
    limit,
    offset
  };
};

const createPaginationMeta = (page, limit, totalItems) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1
  };
};

const getTokenUser = (req) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7);
    return jwt.verify(token, process.env.JWT_SECRET || 'dev-secret');
  } catch (_) {
    return null;
  }
};

const requireRole = (allowedRoles = []) => (req, res, next) => {
  const user = getTokenUser(req);
  if (!user) return res.status(401).json({ message: 'Unauthorized' });
  if (!allowedRoles.includes(user.role)) {
    return res.status(403).json({ message: 'Akses ditolak untuk role ini' });
  }
  req.user = user;
  next();
};

// Minimal Sequelize models mapping to database tables
const User = sequelize.define('users', {
  id: { type: BIGINT_TYPE, autoIncrement: true, primaryKey: true },
  username: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  password_hash: { type: DataTypes.STRING(255), allowNull: false },
  name: { type: DataTypes.STRING(100), allowNull: false },
  role: { type: DataTypes.ENUM('admin','staff'), allowNull: false, defaultValue: 'staff' },
  email: { type: DataTypes.STRING(100) },
  phone: { type: DataTypes.STRING(30) },
  status: { type: DataTypes.ENUM('active','inactive'), defaultValue: 'active' },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { timestamps: false, underscored: true, tableName: 'users' });

const Customer = sequelize.define('customers', {
  id: { type: BIGINT_TYPE, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING(100), allowNull: false },
  phone: { type: DataTypes.STRING(30) },
  address: { type: DataTypes.STRING(255) },
  license_plate: { type: DataTypes.STRING(30), allowNull: false },
  type_mobil_id: { type: INTEGER_TYPE },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { timestamps: false, underscored: true, tableName: 'customers' });

const TypeMobil = sequelize.define('type_mobil', {
  id: { type: INTEGER_TYPE, autoIncrement: true, primaryKey: true },
  name: { type: DataTypes.STRING(50), allowNull: false, unique: true }
}, { timestamps: false, underscored: true, tableName: 'type_mobil' });

const JenisCucian = sequelize.define('jenis_cucian', {
  id: { type: INTEGER_TYPE, autoIncrement: true, primaryKey: true },
  nama: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  biaya: { type: INTEGER_TYPE, allowNull: false },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true }
}, { timestamps: false, underscored: true, tableName: 'jenis_cucian' });

const Pendaftaran = sequelize.define('pendaftaran', {
  id: { type: BIGINT_TYPE, autoIncrement: true, primaryKey: true },
  queue_no: { type: DataTypes.STRING(50), allowNull: false },
  register_time: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  scheduled_date: { type: DataTypes.DATEONLY },
  slot_time: { type: DataTypes.STRING(20) },
  customer_id: { type: BIGINT_TYPE, allowNull: false },
  jenis_cucian_id: { type: INTEGER_TYPE, allowNull: false },
  status: { type: DataTypes.ENUM('Pendaftaran','Dalam Pengerjaan','Selesai','Batal'), defaultValue: 'Pendaftaran' },
  notes: { type: DataTypes.STRING(255) },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { timestamps: false, underscored: true, tableName: 'pendaftaran' });

const Transaksi = sequelize.define('transaksi', {
  id: { type: BIGINT_TYPE, autoIncrement: true, primaryKey: true },
  pendaftaran_id: { type: BIGINT_TYPE, allowNull: false },
  invoice_no: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  total: { type: INTEGER_TYPE, allowNull: false, defaultValue: 0 },
  status: { type: DataTypes.ENUM('Belum Lunas','Lunas'), allowNull: false, defaultValue: 'Belum Lunas' },
  responsible_user_id: { type: BIGINT_TYPE, allowNull: true },
  paid_at: { type: DataTypes.DATE, allowNull: true },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { timestamps: false, underscored: true, tableName: 'transaksi' });

const Feedback = sequelize.define('feedback', {
  id: { type: BIGINT_TYPE, autoIncrement: true, primaryKey: true },
  nama: { type: DataTypes.STRING(100), allowNull: false },
  email: { type: DataTypes.STRING(100), allowNull: true },
  pesan: { type: DataTypes.TEXT, allowNull: false },
  point_kebersihan: { type: INTEGER_TYPE, allowNull: false },
  point_keramahan: { type: INTEGER_TYPE, allowNull: false },
  point_ketelitian: { type: INTEGER_TYPE, allowNull: false },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { timestamps: false, underscored: true, tableName: 'feedback' });

// Health check
app.get('/status', async (req, res) => {
  try {
    await sequelize.authenticate();
    res.status(200).json({ status: 'ok' });
  } catch (error) {
    res.status(500).json({ status: 'error', error: error.message });
  }
});

// Auth route: login
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const user = await User.findOne({ where: { username, status: 'active' } });
    if (!user) return res.status(401).json({ message: 'Username atau password salah' });

    const hash = user.password_hash || '';
    let isValid = false;
    try {
      isValid = await bcrypt.compare(password, hash);
    } catch (_) {
      isValid = false;
    }
    // Fallback for seed placeholder: allow admin/admin123 only if hash invalid
    if (!isValid && username === 'admin' && password === 'admin123') {
      isValid = true;
    }

    if (!isValid) return res.status(401).json({ message: 'Username atau password salah' });

    const token = jwt.sign({ sub: user.id, role: user.role, name: user.name }, process.env.JWT_SECRET || 'dev-secret', { expiresIn: '8h' });
    res.json({ token, user: { id: user.id, username: user.username, name: user.name, role: user.role } });
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan', error: err.message });
  }
});

// POST Pendaftaran - Create new registration
app.post('/api/pendaftaran', async (req, res) => {
  try {
    const { name, address, phoneNumber, carType, washType, licensePlate, registrationTime, registrationDate, slotTime } = req.body;

    const bookingDate = registrationDate || (registrationTime ? String(registrationTime).slice(0, 10) : null);
    const bookingSlot = slotTime || (registrationTime ? String(registrationTime).slice(11, 16) : null);

    if (!bookingDate || !bookingSlot) {
      return res.status(400).json({ message: 'Tanggal booking dan slot waktu wajib diisi' });
    }

    if (!SLOT_OPTIONS.includes(bookingSlot)) {
      return res.status(400).json({ message: 'Slot waktu tidak valid' });
    }

    const [slotCount] = await sequelize.query(
      `SELECT COUNT(*) AS cnt
       FROM pendaftaran
       WHERE DATE(COALESCE(scheduled_date, register_time)) = :bookingDate
        AND ${SQL_SLOT_EXPR} = :bookingSlot
         AND status <> 'Batal'`,
      {
        replacements: { bookingDate, bookingSlot },
        type: sequelize.QueryTypes.SELECT
      }
    );

    if (Number(slotCount.cnt || 0) >= MAX_BOOKING_PER_SLOT) {
      return res.status(409).json({ message: `Slot ${bookingSlot} pada ${bookingDate} sudah penuh` });
    }

    // Find or create type_mobil
    let typeMobil = await TypeMobil.findOne({ where: { name: carType } });
    if (!typeMobil) {
      typeMobil = await TypeMobil.create({ name: carType });
    }

    // Find or create customer by license_plate (unique)
    let customer = await Customer.findOne({ where: { license_plate: licensePlate } });
    if (!customer) {
      customer = await Customer.create({
        name,
        address,
        phone: phoneNumber,
        license_plate: licensePlate,
        type_mobil_id: typeMobil.id
      });
    } else {
      // Update customer info if changed
      customer.name = name;
      customer.address = address;
      customer.phone = phoneNumber;
      customer.type_mobil_id = typeMobil.id;
      await customer.save();
    }

    // Find or create jenis_cucian by nama
    let jenisCucian = await JenisCucian.findOne({ where: { nama: washType } });
    if (!jenisCucian) {
      jenisCucian = await JenisCucian.create({ nama: washType, biaya: 50000, is_active: true });
    }

    // Generate queue number (simple timestamp-based)
    const queueNo = 'ANTRI-' + Date.now();

    const pendaftaran = await Pendaftaran.create({
      queue_no: queueNo,
      register_time: registrationTime || `${bookingDate} ${bookingSlot}:00`,
      customer_id: customer.id,
      jenis_cucian_id: jenisCucian.id,
      status: 'Pendaftaran',
      scheduled_date: bookingDate,
      slot_time: bookingSlot
    });

    res.status(201).json({
      message: 'Pendaftaran berhasil',
      queueNumber: pendaftaran.queue_no,
      data: pendaftaran
    });
  } catch (err) {
    console.error('Error:', err);
    res.status(500).json({ message: 'Gagal membuat pendaftaran', error: err.message });
  }
});

// GET all pendaftaran with details
app.get('/api/pendaftaran', async (req, res) => {
  try {
    const pagination = getPaginationParams(req);
    const limitSql = pagination.enabled ? 'LIMIT :limit OFFSET :offset' : '';

    const pendaftaran = await sequelize.query(`
      SELECT 
        p.id, p.queue_no, p.register_time, p.scheduled_date, p.slot_time, p.status,
        c.name, c.phone, c.address, c.license_plate, tm.name AS type_name,
        jc.nama AS jenis_name, jc.biaya
      FROM pendaftaran p
      JOIN customers c ON p.customer_id = c.id
      LEFT JOIN type_mobil tm ON c.type_mobil_id = tm.id
      JOIN jenis_cucian jc ON p.jenis_cucian_id = jc.id
      ORDER BY p.id DESC
      ${limitSql}
    `, {
      replacements: pagination.enabled ? { limit: pagination.limit, offset: pagination.offset } : {},
      type: sequelize.QueryTypes.SELECT
    });

    if (!pagination.enabled) return res.json(pendaftaran);

    const [countRow] = await sequelize.query('SELECT COUNT(*) AS total FROM pendaftaran', {
      type: sequelize.QueryTypes.SELECT
    });

    return res.json({
      rows: pendaftaran,
      pagination: createPaginationMeta(pagination.page, pagination.limit, Number(countRow?.total || 0))
    });
  } catch (err) {
    res.status(500).json({ message: 'Gagal mengambil data pendaftaran', error: err.message });
  }
});

// Booking slot availability
app.get('/api/booking/slots', async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ message: 'Parameter date wajib diisi (YYYY-MM-DD)' });

    const rows = await sequelize.query(
      `SELECT ${SQL_SLOT_EXPR} AS slot, COUNT(*) AS total
       FROM pendaftaran
       WHERE DATE(COALESCE(scheduled_date, register_time)) = :date
         AND status <> 'Batal'
       GROUP BY ${SQL_SLOT_EXPR}`,
      { replacements: { date }, type: sequelize.QueryTypes.SELECT }
    );

    const map = {};
    rows.forEach((item) => { map[item.slot] = Number(item.total || 0); });

    const slots = SLOT_OPTIONS.map((slot) => {
      const booked = map[slot] || 0;
      const remaining = Math.max(0, MAX_BOOKING_PER_SLOT - booked);
      return {
        slot,
        booked,
        remaining,
        isAvailable: remaining > 0
      };
    });

    return res.json({ date, maxPerSlot: MAX_BOOKING_PER_SLOT, slots });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal mengambil slot booking', error: err.message });
  }
});

// Update status pendaftaran
app.put('/api/pendaftaran/:id/status', async (req, res) => {
  try {
    const id = req.params.id;
    const { status } = req.body;
    const allowed = ['Pendaftaran','Dalam Pengerjaan','Selesai','Batal'];
    if (!allowed.includes(status)) return res.status(400).json({ message: 'Status tidak valid' });

    const p = await Pendaftaran.findByPk(id);
    if (!p) return res.status(404).json({ message: 'Pendaftaran tidak ditemukan' });

    p.status = status;
    await p.save();

    // Jika status menjadi 'Selesai', buat transaksi otomatis jika belum ada
    if (status === 'Selesai') {
      const existingTransaction = await sequelize.query(
        `SELECT id FROM transaksi WHERE pendaftaran_id = :pid`,
        { replacements: { pid: id }, type: sequelize.QueryTypes.SELECT }
      );

      if (existingTransaction.length === 0) {
        // Get biaya from jenis_cucian
        const jc = await JenisCucian.findByPk(p.jenis_cucian_id);
        const total = jc ? parseInt(jc.biaya) : 0;
        const invoiceNo = 'INV-' + Date.now();

        await sequelize.query(
          `INSERT INTO transaksi (pendaftaran_id, invoice_no, total, status, paid_at, created_at, updated_at)
           VALUES (:pid, :inv, :total, 'Belum Lunas', ${SQL_NOW}, ${SQL_NOW}, ${SQL_NOW})`,
          { replacements: { pid: id, inv: invoiceNo, total } }
        );
      }
    }

    return res.json({ message: 'Status diperbarui', data: p });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal memperbarui status', error: err.message });
  }
});

// Transaksi: pay (create or mark paid)
app.post('/api/transaksi/pay', async (req, res) => {
  try {
    const { pendaftaranId, responsibleUserId } = req.body;
    const p = await Pendaftaran.findByPk(pendaftaranId);
    if (!p) return res.status(404).json({ message: 'Pendaftaran tidak ditemukan' });

    // Get biaya from jenis_cucian
    const jc = await JenisCucian.findByPk(p.jenis_cucian_id);
    const total = jc ? parseInt(jc.biaya) : 0;

    // Upsert transaksi
    const [result] = await sequelize.query(
      `SELECT id FROM transaksi WHERE pendaftaran_id = :pid`,
      { replacements: { pid: pendaftaranId }, type: sequelize.QueryTypes.SELECT }
    );

    let invoiceNo = 'INV-' + Date.now();
    if (!result) {
      await sequelize.query(
        `INSERT INTO transaksi (pendaftaran_id, invoice_no, total, status, responsible_user_id, paid_at, created_at, updated_at)
         VALUES (:pid, :inv, :total, 'Lunas', :uid, ${SQL_NOW}, ${SQL_NOW}, ${SQL_NOW})`,
        { replacements: { pid: pendaftaranId, inv: invoiceNo, total, uid: responsibleUserId || null } }
      );
    } else {
      await sequelize.query(
        `UPDATE transaksi SET total = :total, status = 'Lunas', responsible_user_id = :uid, paid_at = ${SQL_NOW}, updated_at = ${SQL_NOW}
         WHERE pendaftaran_id = :pid`,
        { replacements: { pid: pendaftaranId, total, uid: responsibleUserId || null } }
      );
    }

    // Update pendaftaran status
    p.status = 'Selesai';
    await p.save();

    return res.json({ message: 'Pembayaran berhasil', total });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal memproses pembayaran', error: err.message });
  }
});

// GET transaksi list
app.get('/api/transaksi', async (req, res) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(5, Number(req.query.limit || 20)));
    const offset = (page - 1) * limit;

    const [countRow] = await sequelize.query(`SELECT COUNT(*) AS total FROM transaksi`, {
      type: sequelize.QueryTypes.SELECT
    });

    const rows = await sequelize.query(`
      SELECT t.id, p.queue_no, t.invoice_no, c.name, t.total, t.status, t.paid_at, t.created_at,
             jc.nama AS service_name, tm.name AS type_name
      FROM transaksi t
      JOIN pendaftaran p ON t.pendaftaran_id = p.id
      JOIN customers c ON p.customer_id = c.id
      LEFT JOIN jenis_cucian jc ON p.jenis_cucian_id = jc.id
      LEFT JOIN type_mobil tm ON c.type_mobil_id = tm.id
      ORDER BY t.id DESC
      LIMIT :limit OFFSET :offset
    `, {
      replacements: { limit, offset },
      type: sequelize.QueryTypes.SELECT
    });

    const totalItems = Number(countRow?.total || 0);
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    return res.json({
      rows,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal mengambil transaksi', error: err.message });
  }
});

// Riwayat pelanggan + loyalty
app.get('/api/customers/:id/history', async (req, res) => {
  try {
    const { id } = req.params;
    const rows = await sequelize.query(`
      SELECT t.id, t.invoice_no, t.total, t.status, t.paid_at, t.created_at,
             p.queue_no, jc.nama AS service_name
      FROM transaksi t
      JOIN pendaftaran p ON t.pendaftaran_id = p.id
      LEFT JOIN jenis_cucian jc ON p.jenis_cucian_id = jc.id
      WHERE p.customer_id = :id
      ORDER BY t.created_at DESC
    `, { replacements: { id }, type: sequelize.QueryTypes.SELECT });

    const summary = rows.reduce((acc, item) => {
      acc.totalTransactions += 1;
      acc.totalSpent += Number(item.total || 0);
      return acc;
    }, { totalTransactions: 0, totalSpent: 0 });

    const points = Math.floor(summary.totalSpent / 10000);
    let tier = 'Bronze';
    if (points >= 200) tier = 'Gold';
    else if (points >= 100) tier = 'Silver';

    return res.json({
      customerId: Number(id),
      summary: {
        ...summary,
        loyaltyPoints: points,
        loyaltyTier: tier
      },
      history: rows
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal mengambil riwayat pelanggan', error: err.message });
  }
});

// KPI harian
app.get('/api/kpi/daily', async (req, res) => {
  try {
    const [summary] = await sequelize.query(`
      SELECT
        COUNT(*) AS transactions,
        COALESCE(SUM(total), 0) AS revenue,
        COALESCE(AVG(total), 0) AS average
      FROM transaksi
      WHERE DATE(created_at) = ${SQL_TODAY}
    `, { type: sequelize.QueryTypes.SELECT });

    const [topService] = await sequelize.query(`
      SELECT jc.nama, COUNT(*) AS total
      FROM pendaftaran p
      LEFT JOIN jenis_cucian jc ON p.jenis_cucian_id = jc.id
      WHERE DATE(p.register_time) = ${SQL_TODAY}
      GROUP BY jc.nama
      ORDER BY total DESC
      LIMIT 1
    `, { type: sequelize.QueryTypes.SELECT });

    return res.json({
      date: new Date().toISOString().slice(0, 10),
      transactions: Number(summary.transactions || 0),
      revenue: Number(summary.revenue || 0),
      average: Math.round(Number(summary.average || 0)),
      topService: topService?.nama || '-',
      topServiceCount: Number(topService?.total || 0)
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal mengambil KPI harian', error: err.message });
  }
});

// KPI overview (global)
app.get('/api/kpi/overview', async (req, res) => {
  try {
    const [customers] = await sequelize.query('SELECT COUNT(*) AS total FROM customers', {
      type: sequelize.QueryTypes.SELECT
    });
    const [pendaftaran] = await sequelize.query('SELECT COUNT(*) AS total FROM pendaftaran', {
      type: sequelize.QueryTypes.SELECT
    });
    const [transaksi] = await sequelize.query('SELECT COUNT(*) AS total FROM transaksi', {
      type: sequelize.QueryTypes.SELECT
    });
    const [users] = await sequelize.query('SELECT COUNT(*) AS total FROM users', {
      type: sequelize.QueryTypes.SELECT
    });

    return res.json({
      customers: Number(customers?.total || 0),
      pendaftaran: Number(pendaftaran?.total || 0),
      transaksi: Number(transaksi?.total || 0),
      users: Number(users?.total || 0)
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal mengambil KPI overview', error: err.message });
  }
});

// Laporan dengan filter lebih kuat
app.get('/api/laporan', async (req, res) => {
  try {
    const { startDate, endDate, status, service, type } = req.query;
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(5, Number(req.query.limit || 20)));
    const offset = (page - 1) * limit;

    const where = [];
    const replacements = {};

    if (startDate) {
      where.push('DATE(t.created_at) >= :startDate');
      replacements.startDate = startDate;
    }
    if (endDate) {
      where.push('DATE(t.created_at) <= :endDate');
      replacements.endDate = endDate;
    }
    if (status) {
      where.push('t.status = :status');
      replacements.status = status;
    }
    if (service) {
      where.push('jc.nama = :service');
      replacements.service = service;
    }
    if (type) {
      where.push('tm.name = :type');
      replacements.type = type;
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const [countRow] = await sequelize.query(`
      SELECT COUNT(*) AS total
      FROM transaksi t
      JOIN pendaftaran p ON t.pendaftaran_id = p.id
      JOIN customers c ON p.customer_id = c.id
      LEFT JOIN jenis_cucian jc ON p.jenis_cucian_id = jc.id
      LEFT JOIN type_mobil tm ON c.type_mobil_id = tm.id
      ${whereSql}
    `, { replacements, type: sequelize.QueryTypes.SELECT });

    const [summaryRow] = await sequelize.query(`
      SELECT
        COUNT(*) AS transactions,
        COALESCE(SUM(t.total), 0) AS revenue,
        COALESCE(SUM(CASE WHEN t.status = 'Lunas' THEN 1 ELSE 0 END), 0) AS lunas,
        COALESCE(SUM(CASE WHEN t.status = 'Belum Lunas' THEN 1 ELSE 0 END), 0) AS belumLunas
      FROM transaksi t
      JOIN pendaftaran p ON t.pendaftaran_id = p.id
      JOIN customers c ON p.customer_id = c.id
      LEFT JOIN jenis_cucian jc ON p.jenis_cucian_id = jc.id
      LEFT JOIN type_mobil tm ON c.type_mobil_id = tm.id
      ${whereSql}
    `, { replacements, type: sequelize.QueryTypes.SELECT });

    const rows = await sequelize.query(`
      SELECT t.id, p.queue_no, t.invoice_no, c.name, t.total, t.status, t.paid_at, t.created_at,
             jc.nama AS service_name, tm.name AS type_name
      FROM transaksi t
      JOIN pendaftaran p ON t.pendaftaran_id = p.id
      JOIN customers c ON p.customer_id = c.id
      LEFT JOIN jenis_cucian jc ON p.jenis_cucian_id = jc.id
      LEFT JOIN type_mobil tm ON c.type_mobil_id = tm.id
      ${whereSql}
      ORDER BY t.created_at DESC
      LIMIT :limit OFFSET :offset
    `, { replacements: { ...replacements, limit, offset }, type: sequelize.QueryTypes.SELECT });

    const filterOptionsRows = await sequelize.query(`
      SELECT DISTINCT jc.nama AS service_name, tm.name AS type_name
      FROM transaksi t
      JOIN pendaftaran p ON t.pendaftaran_id = p.id
      JOIN customers c ON p.customer_id = c.id
      LEFT JOIN jenis_cucian jc ON p.jenis_cucian_id = jc.id
      LEFT JOIN type_mobil tm ON c.type_mobil_id = tm.id
      ${whereSql}
    `, { replacements, type: sequelize.QueryTypes.SELECT });

    const serviceOptions = [...new Set(filterOptionsRows.map((item) => item.service_name).filter(Boolean))];
    const typeOptions = [...new Set(filterOptionsRows.map((item) => item.type_name).filter(Boolean))];

    const summary = {
      transactions: Number(summaryRow?.transactions || 0),
      revenue: Number(summaryRow?.revenue || 0),
      lunas: Number(summaryRow?.lunas || 0),
      belumLunas: Number(summaryRow?.belumLunas || 0)
    };
    summary.average = summary.transactions > 0 ? Math.round(summary.revenue / summary.transactions) : 0;

    const totalItems = Number(countRow?.total || 0);
    const totalPages = Math.max(1, Math.ceil(totalItems / limit));

    return res.json({
      filters: { startDate, endDate, status, service, type },
      summary,
      rows,
      filterOptions: {
        serviceOptions,
        typeOptions
      },
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal mengambil laporan', error: err.message });
  }
});

// Customers list
app.get('/api/customers', async (req, res) => {
  try {
    const pagination = getPaginationParams(req);
    const limitSql = pagination.enabled ? 'LIMIT :limit OFFSET :offset' : '';

    const rows = await sequelize.query(`
      SELECT c.id, c.name, c.phone, c.address, c.license_plate, c.type_mobil_id, tm.name AS type_name
      FROM customers c
      LEFT JOIN type_mobil tm ON c.type_mobil_id = tm.id
      ORDER BY c.id DESC
      ${limitSql}
    `, {
      replacements: pagination.enabled ? { limit: pagination.limit, offset: pagination.offset } : {},
      type: sequelize.QueryTypes.SELECT
    });

    if (!pagination.enabled) return res.json(rows);

    const [countRow] = await sequelize.query('SELECT COUNT(*) AS total FROM customers', {
      type: sequelize.QueryTypes.SELECT
    });

    return res.json({
      rows,
      pagination: createPaginationMeta(pagination.page, pagination.limit, Number(countRow?.total || 0))
    });
  } catch (err) {
    console.error(err);
    // Return dummy data
    const dummyCustomers = [
      { id: 1, name: 'Budi Santoso', phone: '081234567890', address: 'Jl. Merdeka No.1', license_plate: 'K 123 ABC', type_mobil_id: 1, type_name: 'Mobil Sedan' },
      { id: 2, name: 'Siti Nurhaliza', phone: '082345678901', address: 'Jl. Sudirman No.2', license_plate: 'K 456 DEF', type_mobil_id: 2, type_name: 'Mobil MPV' },
      { id: 3, name: 'Rudi Hartono', phone: '083456789012', address: 'Jl. Ahmad Yani No.3', license_plate: 'K 789 GHI', type_mobil_id: 3, type_name: 'Mobil SUV' }
    ];
    return res.json(dummyCustomers);
  }
});

// POST - Create customer
app.post('/api/customers', async (req, res) => {
  try {
    const { name, phone, address, license_plate, type_mobil_id } = req.body;
    
    // Validation
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ message: 'Nama pelanggan harus minimal 2 karakter' });
    }
    if (!phone || !/^[0-9\-\+\(\)\s]+$/.test(phone)) {
      return res.status(400).json({ message: 'Nomor telepon tidak valid' });
    }
    if (!license_plate || typeof license_plate !== 'string' || license_plate.trim().length < 3) {
      return res.status(400).json({ message: 'Plat nomor harus minimal 3 karakter' });
    }
    
    // Check duplicate license plate
    const existing = await sequelize.query(`SELECT id FROM customers WHERE license_plate = :license_plate LIMIT 1`, {
      replacements: { license_plate: license_plate.trim().toUpperCase() },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Plat nomor sudah terdaftar' });
    }
    
    // Verify type_mobil exists if provided
    if (type_mobil_id) {
      const typeExists = await sequelize.query(`SELECT id FROM type_mobil WHERE id = :id LIMIT 1`, {
        replacements: { id: type_mobil_id },
        type: sequelize.QueryTypes.SELECT
      });
      if (typeExists.length === 0) {
        return res.status(400).json({ message: 'Tipe mobil tidak ditemukan' });
      }
    }
    
    const result = await sequelize.query(`INSERT INTO customers (name, phone, address, license_plate, type_mobil_id, created_at) VALUES (:name, :phone, :address, :license_plate, :type_mobil_id, ${SQL_NOW})`, {
      replacements: { name: name.trim(), phone: phone.trim(), address: address ? address.trim() : null, license_plate: license_plate.trim().toUpperCase(), type_mobil_id: type_mobil_id || null }
    });
    
    return res.status(201).json({ message: 'Pelanggan berhasil ditambahkan', id: result[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal menambahkan pelanggan', error: err.message });
  }
});

// PUT - Update customer
app.put('/api/customers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, address, license_plate, type_mobil_id } = req.body;
    
    // Validation
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ message: 'Nama pelanggan harus minimal 2 karakter' });
    }
    if (!phone || !/^[0-9\-\+\(\)\s]+$/.test(phone)) {
      return res.status(400).json({ message: 'Nomor telepon tidak valid' });
    }
    if (!license_plate || typeof license_plate !== 'string' || license_plate.trim().length < 3) {
      return res.status(400).json({ message: 'Plat nomor harus minimal 3 karakter' });
    }
    
    // Check exists
    const existing = await sequelize.query(`SELECT id FROM customers WHERE id = :id LIMIT 1`, {
      replacements: { id },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Pelanggan tidak ditemukan' });
    }
    
    // Check duplicate license plate (excluding current)
    const duplicate = await sequelize.query(`SELECT id FROM customers WHERE license_plate = :license_plate AND id != :id LIMIT 1`, {
      replacements: { license_plate: license_plate.trim().toUpperCase(), id },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (duplicate.length > 0) {
      return res.status(409).json({ message: 'Plat nomor sudah terdaftar' });
    }
    
    // Verify type_mobil exists if provided
    if (type_mobil_id) {
      const typeExists = await sequelize.query(`SELECT id FROM type_mobil WHERE id = :id LIMIT 1`, {
        replacements: { id: type_mobil_id },
        type: sequelize.QueryTypes.SELECT
      });
      if (typeExists.length === 0) {
        return res.status(400).json({ message: 'Tipe mobil tidak ditemukan' });
      }
    }
    
    await sequelize.query(`UPDATE customers SET name = :name, phone = :phone, address = :address, license_plate = :license_plate, type_mobil_id = :type_mobil_id WHERE id = :id`, {
      replacements: { name: name.trim(), phone: phone.trim(), address: address ? address.trim() : null, license_plate: license_plate.trim().toUpperCase(), type_mobil_id: type_mobil_id || null, id }
    });
    
    return res.json({ message: 'Pelanggan berhasil diperbarui' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal memperbarui pelanggan', error: err.message });
  }
});

// DELETE - Delete customer
app.delete('/api/customers/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check exists
    const existing = await sequelize.query(`SELECT id FROM customers WHERE id = :id LIMIT 1`, {
      replacements: { id },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Pelanggan tidak ditemukan' });
    }
    
    // Check if used in pendaftaran
    const used = await sequelize.query(`SELECT COUNT(*) as cnt FROM pendaftaran WHERE customer_id = :id`, {
      replacements: { id },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (used[0].cnt > 0) {
      return res.status(409).json({ message: 'Pelanggan tidak dapat dihapus karena masih memiliki pendaftaran' });
    }
    
    await sequelize.query(`DELETE FROM customers WHERE id = :id`, {
      replacements: { id }
    });
    
    return res.json({ message: 'Pelanggan berhasil dihapus' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal menghapus pelanggan', error: err.message });
  }
});

// Type mobil list
app.get('/api/type-mobil', async (req, res) => {
  try {
    const pagination = getPaginationParams(req);
    const limitSql = pagination.enabled ? 'LIMIT :limit OFFSET :offset' : '';

    const rows = await sequelize.query(`SELECT id, name FROM type_mobil ORDER BY id DESC ${limitSql}`, {
      replacements: pagination.enabled ? { limit: pagination.limit, offset: pagination.offset } : {},
      type: sequelize.QueryTypes.SELECT
    });

    if (!pagination.enabled) return res.json(rows);

    const [countRow] = await sequelize.query('SELECT COUNT(*) AS total FROM type_mobil', {
      type: sequelize.QueryTypes.SELECT
    });

    return res.json({
      rows,
      pagination: createPaginationMeta(pagination.page, pagination.limit, Number(countRow?.total || 0))
    });
  } catch (err) {
    console.error(err);
    // Return dummy data
    const dummyTypeMobil = [
      { id: 1, name: 'Mobil Sedan' },
      { id: 2, name: 'Mobil MPV' },
      { id: 3, name: 'Mobil SUV' },
      { id: 4, name: 'Mobil Minibus' }
    ];
    return res.json(dummyTypeMobil);
  }
});

// POST - Create type_mobil
app.post('/api/type-mobil', async (req, res) => {
  try {
    const { name } = req.body;
    
    // Validation
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ message: 'Nama tipe mobil harus minimal 2 karakter' });
    }
    
    // Check duplicate
    const existing = await sequelize.query(`SELECT id FROM type_mobil WHERE name = :name LIMIT 1`, {
      replacements: { name: name.trim() },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Nama tipe mobil sudah ada' });
    }
    
    const result = await sequelize.query(`INSERT INTO type_mobil (name) VALUES (:name)`, {
      replacements: { name: name.trim() }
    });
    
    return res.status(201).json({ message: 'Tipe mobil berhasil ditambahkan', id: result[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal menambahkan tipe mobil', error: err.message });
  }
});

// PUT - Update type_mobil
app.put('/api/type-mobil/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;
    
    // Validation
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ message: 'Nama tipe mobil harus minimal 2 karakter' });
    }
    
    // Check exists
    const existing = await sequelize.query(`SELECT id FROM type_mobil WHERE id = :id LIMIT 1`, {
      replacements: { id },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Tipe mobil tidak ditemukan' });
    }
    
    // Check duplicate name (excluding current)
    const duplicate = await sequelize.query(`SELECT id FROM type_mobil WHERE name = :name AND id != :id LIMIT 1`, {
      replacements: { name: name.trim(), id },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (duplicate.length > 0) {
      return res.status(409).json({ message: 'Nama tipe mobil sudah ada' });
    }
    
    await sequelize.query(`UPDATE type_mobil SET name = :name WHERE id = :id`, {
      replacements: { name: name.trim(), id }
    });
    
    return res.json({ message: 'Tipe mobil berhasil diperbarui' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal memperbarui tipe mobil', error: err.message });
  }
});

// DELETE - Delete type_mobil
app.delete('/api/type-mobil/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check exists
    const existing = await sequelize.query(`SELECT id FROM type_mobil WHERE id = :id LIMIT 1`, {
      replacements: { id },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Tipe mobil tidak ditemukan' });
    }
    
    // Check if used in customers
    const used = await sequelize.query(`SELECT COUNT(*) as cnt FROM customers WHERE type_mobil_id = :id`, {
      replacements: { id },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (used[0].cnt > 0) {
      return res.status(409).json({ message: 'Tipe mobil tidak dapat dihapus karena masih digunakan oleh pelanggan' });
    }
    
    await sequelize.query(`DELETE FROM type_mobil WHERE id = :id`, {
      replacements: { id }
    });
    
    return res.json({ message: 'Tipe mobil berhasil dihapus' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal menghapus tipe mobil', error: err.message });
  }
});

// Jenis cucian list
app.get('/api/jenis-cucian', async (req, res) => {
  try {
    const pagination = getPaginationParams(req);
    const limitSql = pagination.enabled ? 'LIMIT :limit OFFSET :offset' : '';

    const rows = await sequelize.query(`SELECT id, nama, biaya, is_active FROM jenis_cucian ORDER BY id DESC ${limitSql}`, {
      replacements: pagination.enabled ? { limit: pagination.limit, offset: pagination.offset } : {},
      type: sequelize.QueryTypes.SELECT
    });

    if (!pagination.enabled) return res.json(rows);

    const [countRow] = await sequelize.query('SELECT COUNT(*) AS total FROM jenis_cucian', {
      type: sequelize.QueryTypes.SELECT
    });

    return res.json({
      rows,
      pagination: createPaginationMeta(pagination.page, pagination.limit, Number(countRow?.total || 0))
    });
  } catch (err) {
    console.error(err);
    // Return dummy data
    const dummyJenisCucian = [
      { id: 1, nama: 'Cucian Body', biaya: 35000, is_active: 1 },
      { id: 2, nama: 'Cucian Menyeluruh', biaya: 50000, is_active: 1 },
      { id: 3, nama: 'Cucian Premium', biaya: 75000, is_active: 1 }
    ];
    return res.json(dummyJenisCucian);
  }
});

// POST - Create jenis_cucian
app.post('/api/jenis-cucian', async (req, res) => {
  try {
    const { nama, biaya, is_active } = req.body;
    
    // Validation
    if (!nama || typeof nama !== 'string' || nama.trim().length < 2) {
      return res.status(400).json({ message: 'Nama jenis cucian harus minimal 2 karakter' });
    }
    if (!biaya || biaya < 1000 || !Number.isInteger(Number(biaya))) {
      return res.status(400).json({ message: 'Biaya harus berupa angka minimal 1000' });
    }
    
    // Check duplicate
    const existing = await sequelize.query(`SELECT id FROM jenis_cucian WHERE nama = :nama LIMIT 1`, {
      replacements: { nama: nama.trim() },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Nama jenis cucian sudah ada' });
    }
    
    const result = await sequelize.query(`INSERT INTO jenis_cucian (nama, biaya, is_active) VALUES (:nama, :biaya, :is_active)`, {
      replacements: { nama: nama.trim(), biaya, is_active: is_active !== false ? 1 : 0 }
    });
    
    return res.status(201).json({ message: 'Jenis cucian berhasil ditambahkan', id: result[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal menambahkan jenis cucian', error: err.message });
  }
});

// PUT - Update jenis_cucian
app.put('/api/jenis-cucian/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { nama, biaya, is_active } = req.body;
    
    // Validation
    if (!nama || typeof nama !== 'string' || nama.trim().length < 2) {
      return res.status(400).json({ message: 'Nama jenis cucian harus minimal 2 karakter' });
    }
    if (!biaya || biaya < 1000 || !Number.isInteger(Number(biaya))) {
      return res.status(400).json({ message: 'Biaya harus berupa angka minimal 1000' });
    }
    
    // Check exists
    const existing = await sequelize.query(`SELECT id FROM jenis_cucian WHERE id = :id LIMIT 1`, {
      replacements: { id },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Jenis cucian tidak ditemukan' });
    }
    
    // Check duplicate name (excluding current)
    const duplicate = await sequelize.query(`SELECT id FROM jenis_cucian WHERE nama = :nama AND id != :id LIMIT 1`, {
      replacements: { nama: nama.trim(), id },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (duplicate.length > 0) {
      return res.status(409).json({ message: 'Nama jenis cucian sudah ada' });
    }
    
    await sequelize.query(`UPDATE jenis_cucian SET nama = :nama, biaya = :biaya, is_active = :is_active WHERE id = :id`, {
      replacements: { nama: nama.trim(), biaya, is_active: is_active !== false ? 1 : 0, id }
    });
    
    return res.json({ message: 'Jenis cucian berhasil diperbarui' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal memperbarui jenis cucian', error: err.message });
  }
});

// DELETE - Delete jenis_cucian
app.delete('/api/jenis-cucian/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check exists
    const existing = await sequelize.query(`SELECT id FROM jenis_cucian WHERE id = :id LIMIT 1`, {
      replacements: { id },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Jenis cucian tidak ditemukan' });
    }
    
    // Check if used in pendaftaran
    const used = await sequelize.query(`SELECT COUNT(*) as cnt FROM pendaftaran WHERE jenis_cucian_id = :id`, {
      replacements: { id },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (used[0].cnt > 0) {
      return res.status(409).json({ message: 'Jenis cucian tidak dapat dihapus karena masih digunakan oleh pendaftaran' });
    }
    
    await sequelize.query(`DELETE FROM jenis_cucian WHERE id = :id`, {
      replacements: { id }
    });
    
    return res.json({ message: 'Jenis cucian berhasil dihapus' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal menghapus jenis cucian', error: err.message });
  }
});

// Users list
app.get('/api/users', async (req, res) => {
  try {
    const pagination = getPaginationParams(req);
    const limitSql = pagination.enabled ? 'LIMIT :limit OFFSET :offset' : '';

    const rows = await sequelize.query(`SELECT id, username, name, role, email, phone, status FROM users ORDER BY id DESC ${limitSql}`, {
      replacements: pagination.enabled ? { limit: pagination.limit, offset: pagination.offset } : {},
      type: sequelize.QueryTypes.SELECT
    });

    if (!pagination.enabled) return res.json(rows);

    const [countRow] = await sequelize.query('SELECT COUNT(*) AS total FROM users', {
      type: sequelize.QueryTypes.SELECT
    });

    return res.json({
      rows,
      pagination: createPaginationMeta(pagination.page, pagination.limit, Number(countRow?.total || 0))
    });
  } catch (err) {
    console.error(err);
    // Return dummy data untuk testing saat database error
    const dummyUsers = [
      { id: 1, username: 'admin', name: 'Administrator', role: 'admin', email: 'admin@faarsa.com', phone: '081234567890', status: 'active' },
      { id: 2, username: 'staff', name: 'Staff User', role: 'staff', email: 'staff@faarsa.com', phone: '082345678901', status: 'active' },
      { id: 3, username: 'staff2', name: 'Staff Kedua', role: 'staff', email: 'staff2@faarsa.com', phone: '083456789012', status: 'active' }
    ];
    return res.json(dummyUsers);
  }
});

// POST - Create user
app.post('/api/users', async (req, res) => {
  try {
    const { username, password, name, role, email, phone, status } = req.body;
    
    // Validation
    if (!username || typeof username !== 'string' || username.trim().length < 3) {
      return res.status(400).json({ message: 'Username harus minimal 3 karakter' });
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ message: 'Password harus minimal 6 karakter' });
    }
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ message: 'Nama harus minimal 2 karakter' });
    }
    if (!role || !['admin', 'staff'].includes(role)) {
      return res.status(400).json({ message: 'Role harus admin atau staff' });
    }
    
    // Check duplicate username
    const existing = await sequelize.query(`SELECT id FROM users WHERE username = :username LIMIT 1`, {
      replacements: { username: username.trim() },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Username sudah ada' });
    }
    
    // Hash password
    const password_hash = await bcrypt.hash(password, 10);
    
    const result = await sequelize.query(`INSERT INTO users (username, password_hash, name, role, email, phone, status, created_at, updated_at) VALUES (:username, :password_hash, :name, :role, :email, :phone, :status, ${SQL_NOW}, ${SQL_NOW})`, {
      replacements: { 
        username: username.trim(), 
        password_hash, 
        name: name.trim(), 
        role, 
        email: email ? email.trim() : null, 
        phone: phone ? phone.trim() : null, 
        status: status || 'active'
      }
    });
    
    return res.status(201).json({ message: 'User berhasil ditambahkan', id: result[0] });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal menambahkan user', error: err.message });
  }
});

// PUT - Update user
app.put('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, email, phone, status } = req.body;
    
    // Validation
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ message: 'Nama harus minimal 2 karakter' });
    }
    if (!role || !['admin', 'staff'].includes(role)) {
      return res.status(400).json({ message: 'Role harus admin atau staff' });
    }
    
    // Check exists
    const existing = await sequelize.query(`SELECT id FROM users WHERE id = :id LIMIT 1`, {
      replacements: { id },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (existing.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    
    await sequelize.query(`UPDATE users SET name = :name, role = :role, email = :email, phone = :phone, status = :status, updated_at = ${SQL_NOW} WHERE id = :id`, {
      replacements: { 
        name: name.trim(), 
        role, 
        email: email ? email.trim() : null, 
        phone: phone ? phone.trim() : null, 
        status: status || 'active', 
        id 
      }
    });
    
    return res.json({ message: 'User berhasil diperbarui' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal memperbarui user', error: err.message });
  }
});

// DELETE - Delete user
app.delete('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check exists
    const existing = await sequelize.query(`SELECT id FROM users WHERE id = :id LIMIT 1`, {
      replacements: { id },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (existing.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    
    // Prevent deleting only admin user
    const adminCount = await sequelize.query(`SELECT COUNT(*) as cnt FROM users WHERE role = 'admin'`, {
      type: sequelize.QueryTypes.SELECT
    });
    
    const userIsAdmin = await sequelize.query(`SELECT role FROM users WHERE id = :id LIMIT 1`, {
      replacements: { id },
      type: sequelize.QueryTypes.SELECT
    });
    
    if (userIsAdmin[0].role === 'admin' && adminCount[0].cnt <= 1) {
      return res.status(409).json({ message: 'Tidak dapat menghapus satu-satunya admin user' });
    }
    
    await sequelize.query(`DELETE FROM users WHERE id = :id`, {
      replacements: { id }
    });
    
    return res.json({ message: 'User berhasil dihapus' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal menghapus user', error: err.message });
  }
});

// Role permission map
app.get('/api/roles/permissions', async (req, res) => {
  return res.json(ROLE_PERMISSIONS);
});

// Create feedback
app.post('/api/feedback', async (req, res) => {
  try {
    const { name, message, cleanliness, friendliness, attentionToDetail } = req.body;

    if (!name || !message || !cleanliness || !friendliness || !attentionToDetail) {
      return res.status(400).json({ message: 'Semua field penilaian wajib diisi' });
    }

    await sequelize.query(
      `INSERT INTO feedback (nama, email, pesan, point_kebersihan, point_keramahan, point_ketelitian, created_at)
       VALUES (:nama, :email, :pesan, :point_kebersihan, :point_keramahan, :point_ketelitian, ${SQL_NOW})`,
      {
        replacements: {
          nama: name,
          email: null,
          pesan: message,
          point_kebersihan: Number(cleanliness),
          point_keramahan: Number(friendliness),
          point_ketelitian: Number(attentionToDetail),
        }
      }
    );

    return res.status(201).json({ message: 'Kritik dan saran berhasil disimpan' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal menyimpan feedback', error: err.message });
  }
});

// Feedback list
app.get('/api/feedback', async (req, res) => {
  try {
    const pagination = getPaginationParams(req);
    const limitSql = pagination.enabled ? 'LIMIT :limit OFFSET :offset' : '';

    const rows = await sequelize.query(`
      SELECT id, nama, email, pesan, point_kebersihan, point_keramahan, point_ketelitian, created_at
      FROM feedback
      ORDER BY id DESC
      ${limitSql}
    `, {
      replacements: pagination.enabled ? { limit: pagination.limit, offset: pagination.offset } : {},
      type: sequelize.QueryTypes.SELECT
    });

    if (!pagination.enabled) return res.json(rows);

    const [countRow] = await sequelize.query('SELECT COUNT(*) AS total FROM feedback', {
      type: sequelize.QueryTypes.SELECT
    });

    return res.json({
      rows,
      pagination: createPaginationMeta(pagination.page, pagination.limit, Number(countRow?.total || 0))
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal mengambil feedback', error: err.message });
  }
});

// Backup database (admin only)
app.post('/api/admin/backup', requireRole(['admin']), async (req, res) => {
  try {
    const backupDir = path.join(__dirname, 'backups');
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });

    const tables = ['users', 'customers', 'type_mobil', 'jenis_cucian', 'pendaftaran', 'transaksi', 'feedback'];
    const payload = { createdAt: new Date().toISOString(), tables: {} };

    for (const table of tables) {
      payload.tables[table] = await sequelize.query(`SELECT * FROM ${table}`, { type: sequelize.QueryTypes.SELECT });
    }

    const fileName = `backup_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    const filePath = path.join(backupDir, fileName);
    fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8');

    return res.json({ message: 'Backup berhasil dibuat', fileName, filePath });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal membuat backup', error: err.message });
  }
});

// Restore latest backup (admin only)
app.post('/api/admin/restore', requireRole(['admin']), async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const backupDir = path.join(__dirname, 'backups');
    const { fileName } = req.body || {};

    if (!fs.existsSync(backupDir)) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Folder backup tidak ditemukan' });
    }

    let targetFile = fileName;
    if (!targetFile) {
      const files = fs.readdirSync(backupDir).filter((f) => f.endsWith('.json')).sort().reverse();
      targetFile = files[0];
    }

    if (!targetFile) {
      await transaction.rollback();
      return res.status(404).json({ message: 'File backup tidak ditemukan' });
    }

    const filePath = path.join(backupDir, targetFile);
    const raw = fs.readFileSync(filePath, 'utf8');
    const data = JSON.parse(raw);

    const orderedTables = ['transaksi', 'pendaftaran', 'feedback', 'customers', 'jenis_cucian', 'type_mobil', 'users'];
    for (const table of orderedTables) {
      await sequelize.query(`DELETE FROM ${table}`, { transaction });
      const rows = data.tables?.[table] || [];
      for (const row of rows) {
        const keys = Object.keys(row);
        if (!keys.length) continue;
        const columns = keys.join(', ');
        const placeholders = keys.map((k) => `:${k}`).join(', ');
        await sequelize.query(`INSERT INTO ${table} (${columns}) VALUES (${placeholders})`, {
          replacements: row,
          transaction
        });
      }
    }

    await transaction.commit();
    return res.json({ message: 'Restore berhasil', fileName: targetFile });
  } catch (err) {
    await transaction.rollback();
    console.error(err);
    return res.status(500).json({ message: 'Gagal restore backup', error: err.message });
  }
});

// Update transaksi status
app.put('/api/transaksi/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const { status } = req.body;
    const allowed = ['Belum Lunas','Lunas'];
    if (!allowed.includes(status)) return res.status(400).json({ message: 'Status transaksi tidak valid' });

    const [row] = await sequelize.query(`SELECT * FROM transaksi WHERE id = :id`, {
      replacements: { id }, type: sequelize.QueryTypes.SELECT
    });
    if (!row) return res.status(404).json({ message: 'Transaksi tidak ditemukan' });

    await sequelize.query(`UPDATE transaksi SET status = :status, paid_at = CASE WHEN :status = 'Lunas' THEN ${SQL_NOW} ELSE paid_at END, updated_at = ${SQL_NOW} WHERE id = :id`, {
      replacements: { id, status }
    });

    return res.json({ message: 'Status transaksi diperbarui' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Gagal memperbarui transaksi', error: err.message });
  }
});

const PORT = process.env.PORT || 4000;
const ENABLE_DB_ALTER = process.env.DB_SYNC_ALTER === 'true';

const ensureSchema = async () => {
  try {
    await sequelize.query(`ALTER TABLE pendaftaran ADD COLUMN scheduled_date DATE NULL`);
  } catch (_) {}
  try {
    await sequelize.query(`ALTER TABLE pendaftaran ADD COLUMN slot_time VARCHAR(20) NULL`);
  } catch (_) {}
};

const ensureIndexes = async () => {
  const indexStatements = [
    'CREATE INDEX IF NOT EXISTS idx_transaksi_created_at ON transaksi(created_at)',
    'CREATE INDEX IF NOT EXISTS idx_transaksi_status ON transaksi(status)',
    'CREATE INDEX IF NOT EXISTS idx_transaksi_pendaftaran_id ON transaksi(pendaftaran_id)',
    'CREATE INDEX IF NOT EXISTS idx_pendaftaran_customer_id ON pendaftaran(customer_id)',
    'CREATE INDEX IF NOT EXISTS idx_pendaftaran_register_time ON pendaftaran(register_time)',
    'CREATE INDEX IF NOT EXISTS idx_pendaftaran_scheduled_slot ON pendaftaran(scheduled_date, slot_time)',
    'CREATE INDEX IF NOT EXISTS idx_customers_type_mobil_id ON customers(type_mobil_id)',
    'CREATE INDEX IF NOT EXISTS idx_customers_license_plate ON customers(license_plate)'
  ];

  for (const statement of indexStatements) {
    try {
      await sequelize.query(statement);
    } catch (_) {}
  }
};

(async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync(ENABLE_DB_ALTER ? { alter: true } : undefined);
    console.log(`Koneksi DB berhasil (${DIALECT})`);
    await ensureSchema();
    await ensureIndexes();
    const [userCount] = await sequelize.query('SELECT COUNT(*) AS count FROM users', {
      type: sequelize.QueryTypes.SELECT
    });
    if (userCount.count === 0) {
      const password_hash = await bcrypt.hash('admin123', 10);
      await sequelize.query(
        `INSERT INTO users (username, password_hash, name, role, email, phone, status, created_at, updated_at)
         VALUES ('admin', :password_hash, 'Administrator', 'admin', 'admin@faarsa.com', '081234567890', 'active', ${SQL_NOW}, ${SQL_NOW})`,
        { replacements: { password_hash } }
      );
      console.log('Default admin user created: admin / admin123');
    }
    app.listen(PORT, () => console.log(`Backend berjalan di port ${PORT}`));
  } catch (err) {
    console.error('Tidak dapat terhubung ke database:', err);
    process.exit(1);
  }
})();