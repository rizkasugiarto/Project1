import express from 'express';
import pool from '../db/pool.js';
import { requireAuth } from './auth.js';

const router = express.Router();

const paymentColumnsReady = pool.query(`
  ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS payment_method VARCHAR(20) NOT NULL DEFAULT 'cod',
    ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) NOT NULL DEFAULT 'belum'
`).then(() => pool.query(`
  UPDATE orders
  SET payment_method = 'transfer'
  WHERE payment_method = 'cod' AND catatan LIKE '[Via Transfer]%'
`)).then(() => pool.query(`
  UPDATE orders
  SET catatan = NULLIF(REGEXP_REPLACE(catatan, '^\\[Via (COD|Transfer)\\]\\s*', ''), '')
  WHERE catatan LIKE '[Via COD]%' OR catatan LIKE '[Via Transfer]%'
`));

router.use(async (req, res, next) => {
  try {
    await paymentColumnsReady;
    next();
  } catch (err) {
    res.status(500).json({ error: 'Kolom pembayaran belum siap: ' + err.message });
  }
});

function getCurrentWeekKey() {
  const now = new Date();
  const wibOffset = 7 * 60 * 60 * 1000;
  const wib = new Date(now.getTime() + wibOffset);
  const year = wib.getUTCFullYear();
  const startOfYear = new Date(Date.UTC(year, 0, 1));
  const dayOfYear = Math.floor((wib - startOfYear) / 86400000);
  const weekNumber = Math.ceil((dayOfYear + startOfYear.getUTCDay() + 1) / 7);
  return `${year}-W${String(weekNumber).padStart(2, '0')}`;
}

// GET /api/orders — admin: daftar pesanan
router.get('/', requireAuth, async (req, res) => {
  try {
    const { minggu, status } = req.query;
    let query = 'SELECT * FROM orders WHERE 1=1';
    const params = [];

    if (minggu) {
      params.push(minggu);
      query += ` AND (minggu_ke = $${params.length} OR tanggal_po::text = $${params.length})`;
    }
    if (status) {
      params.push(status);
      query += ` AND status = $${params.length}`;
    }

    query += ' ORDER BY created_at DESC';
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/orders/summary — admin: ringkasan minggu ini
router.get('/summary', requireAuth, async (req, res) => {
  try {
    const minggu = req.query.minggu || getCurrentWeekKey();
    const settingsResult = await pool.query('SELECT * FROM settings WHERE id = 1');
    const settings = settingsResult.rows[0];

    const { rows } = await pool.query(`
      SELECT
        COUNT(*) as total_pesanan,
        SUM(total) as total_omzet,
        SUM(CASE WHEN status = 'baru' THEN 1 ELSE 0 END) as baru,
        SUM(CASE WHEN status = 'diproses' THEN 1 ELSE 0 END) as diproses,
        SUM(CASE WHEN status = 'dikirim' THEN 1 ELSE 0 END) as dikirim,
        SUM(CASE WHEN status = 'selesai' THEN 1 ELSE 0 END) as selesai
      FROM orders
      WHERE minggu_ke = $1 OR tanggal_po::text = $1
    `, [minggu]);

    res.json({
      minggu_ke: minggu,
      kuota: settings?.kuota_mingguan || 250,
      ...rows[0],
      sisa_slot: (settings?.kuota_mingguan || 250) - parseInt(rows[0].total_pesanan || 0)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/orders/weeks — admin: daftar minggu yang ada pesanannya
router.get('/weeks', requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT DISTINCT COALESCE(tanggal_po::text, minggu_ke) as minggu_ke 
       FROM orders ORDER BY minggu_ke DESC LIMIT 12`
    );
    res.json(rows.map(r => r.minggu_ke));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/orders/track/:kode — publik: lacak pesanan
router.get('/track/:kode', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM orders WHERE kode_pesanan = $1 OR nomor_hp = $1 ORDER BY created_at DESC LIMIT 5',
      [req.params.kode]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Pesanan tidak ditemukan' });
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/orders/recap — admin: rekapan penjualan per produk per minggu/bulan dll
router.get('/recap', requireAuth, async (req, res) => {
  try {
    const { minggu, period = 'po' } = req.query;
    
    let selectClause = `product_nama as nama, COUNT(*) as jumlah_pesanan, SUM(total) as total_omzet_produk`;
    let groupByClause = `product_nama`;
    let whereClause = ``;
    let params = [];
    
    if (period === 'po') {
      selectClause = `COALESCE(tanggal_po::text, minggu_ke) as tanggal, ` + selectClause;
      groupByClause = `COALESCE(tanggal_po::text, minggu_ke), product_nama`;
      if (minggu) {
        params.push(minggu);
        whereClause = `WHERE (minggu_ke = $1 OR tanggal_po::text = $1)`;
      }
    } else if (period === 'hari') {
      whereClause = `WHERE created_at::date = CURRENT_DATE`;
    } else if (period === 'minggu') {
      whereClause = `WHERE date_trunc('week', created_at) = date_trunc('week', CURRENT_DATE)`;
    } else if (period === 'bulan') {
      whereClause = `WHERE date_trunc('month', created_at) = date_trunc('month', CURRENT_DATE)`;
    } else if (period === 'tahun') {
      whereClause = `WHERE date_trunc('year', created_at) = date_trunc('year', CURRENT_DATE)`;
    } else if (period === 'semua') {
      whereClause = ``;
    }

    let query = `
      SELECT ${selectClause}
      FROM orders
      ${whereClause}
      GROUP BY ${groupByClause}
      ORDER BY jumlah_pesanan DESC
    `;
    
    const { rows } = await pool.query(query, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/orders — buat pesanan baru (atomic quota check)
router.post('/', async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Lock settings row
    const settingsResult = await client.query(
      'SELECT *, tanggal_po::text as tanggal_po_str FROM settings WHERE id = 1 FOR UPDATE'
    );
    const settings = settingsResult.rows[0];

    // 2. Check hari + status manual
    const now = new Date();
    const wibOffset = 7 * 60 * 60 * 1000;
    const wibNow = new Date(now.getTime() + wibOffset);
    const dayOfWeek = wibNow.getUTCDay();

    if (settings.status_buka_manual === false) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Pre-order sedang ditutup oleh admin' });
    }

    if (settings.status_buka_manual !== true) {
      const hariDiizinkan = [...new Set([...(settings.hari_buka || []), 6])];
      if (!hariDiizinkan.includes(dayOfWeek)) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Pre-order belum dibuka hari ini' });
      }
    }

    // 3. Count current week orders (atomic)
    const weekKey = settings.tanggal_po_str ? settings.tanggal_po_str : getCurrentWeekKey();
    const countResult = await client.query(
      'SELECT COUNT(*) FROM orders WHERE minggu_ke = $1 OR tanggal_po::text = $1',
      [weekKey]
    );
    const currentCount = parseInt(countResult.rows[0].count);

    if (currentCount >= settings.kuota_mingguan) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Kuota minggu ini sudah penuh. Pre-order ditutup hingga minggu depan.' });
    }

    // 4. Validate product and zone
    const { nama_customer, nomor_hp, product_id, cod_zone_id, catatan, payment_method = 'cod' } = req.body;

    if (!nama_customer || !nomor_hp || !product_id || !cod_zone_id) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Data pesanan tidak lengkap' });
    }

    const productResult = await client.query(
      'SELECT * FROM products WHERE id = $1 AND aktif = TRUE', [product_id]
    );
    if (productResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Produk tidak valid' });
    }
    const product = productResult.rows[0];

    const zoneResult = await client.query(
      'SELECT * FROM cod_zones WHERE id = $1 AND aktif = TRUE', [cod_zone_id]
    );
    if (zoneResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Titik COD tidak valid' });
    }
    const zone = zoneResult.rows[0];

    // 5. Insert order
    const nextCodeResult = await client.query(`
      SELECT COALESCE(MAX(kode_pesanan::integer), 0) + 1 AS next_code
      FROM orders
      WHERE kode_pesanan ~ '^[0-9]+$'
    `);
    const kode = String(nextCodeResult.rows[0].next_code).padStart(2, '0');
    const total = product.harga + zone.ongkir;

    const { rows } = await client.query(`
      INSERT INTO orders (
        kode_pesanan, nama_customer, nomor_hp,
        product_id, product_nama, product_harga,
        cod_zone_id, cod_zone_nama, ongkir, total,
        catatan, payment_method, payment_status, status, minggu_ke, tanggal_po
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'belum','baru',$13,$14)
      RETURNING *
    `, [
      kode, nama_customer, nomor_hp,
      product.id, product.nama, product.harga,
      zone.id, zone.nama_titik, zone.ongkir, total,
      catatan || null, payment_method, weekKey, settings.tanggal_po_str || null
    ]);

    await client.query('COMMIT');
    res.json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// PATCH /api/orders/:id/status — admin: ubah status
router.patch('/:id/status', requireAuth, async (req, res) => {
  try {
    const validStatus = ['baru', 'diproses', 'dikirim', 'selesai'];
    const { status } = req.body;

    if (!validStatus.includes(status)) {
      return res.status(400).json({ error: 'Status tidak valid' });
    }

    const { rows } = await pool.query(`
      UPDATE orders SET status = $1 WHERE id = $2 RETURNING *
    `, [status, req.params.id]);

    if (rows.length === 0) return res.status(404).json({ error: 'Pesanan tidak ditemukan' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/orders/:id/payment — admin: ubah status pembayaran
router.patch('/:id/payment', requireAuth, async (req, res) => {
  try {
    const validPaymentStatus = ['belum', 'selesai'];
    const { payment_status } = req.body;
    if (!validPaymentStatus.includes(payment_status)) {
      return res.status(400).json({ error: 'Status pembayaran tidak valid' });
    }
    const { rows } = await pool.query(
      'UPDATE orders SET payment_status = $1 WHERE id = $2 RETURNING *',
      [payment_status, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Pesanan tidak ditemukan' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
