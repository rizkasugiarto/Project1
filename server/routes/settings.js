import express from 'express';
import pool from '../db/pool.js';
import { requireAuth } from './auth.js';

const router = express.Router();

// GET /api/settings — public (status pre-order)
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT *, tanggal_po::text as tanggal_po FROM settings WHERE id = 1');
    res.json(rows[0] || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/settings/status — public: apakah pre-order buka?
router.get('/status', async (req, res) => {
  try {
    const settingsResult = await pool.query('SELECT *, tanggal_po::text as tanggal_po_str FROM settings WHERE id = 1');
    const settings = settingsResult.rows[0];

    if (!settings) {
      return res.json({ isOpen: false, reason: 'Pengaturan tidak ditemukan' });
    }

    // Manual override
    if (settings.status_buka_manual === true) {
      const quotaKey = settings.tanggal_po_str || getCurrentWeekKey();
      const { rows } = await pool.query(
        `SELECT COUNT(*) FROM orders WHERE minggu_ke = $1 OR tanggal_po::text = $1`,
        [quotaKey]
      );
      const used = parseInt(rows[0].count);
      return res.json({
        isOpen: true,
        isManualOverride: true,
        used,
        quota: settings.kuota_mingguan,
        remaining: settings.kuota_mingguan - used,
        tanggal_po: settings.tanggal_po_str
      });
    }
    if (settings.status_buka_manual === false) {
      return res.json({ isOpen: false, isManualOverride: true, reason: 'Pre-order ditutup sementara oleh admin', tanggal_po: settings.tanggal_po_str });
    }

    // Auto check: hari ini
    const now = new Date();
    // Convert to WIB (UTC+7)
    const wibOffset = 7 * 60 * 60 * 1000;
    const wibNow = new Date(now.getTime() + wibOffset);
    const dayOfWeek = wibNow.getUTCDay(); // 0=Minggu, 6=Sabtu

    const hariNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

    const hariDiizinkan = [...new Set([...(settings.hari_buka || [0, 1, 2, 3, 4, 5]), 6])];
    if (!hariDiizinkan.includes(dayOfWeek)) {
      return res.json({
        isOpen: false,
        reason: `Pre-order tidak dibuka hari ${hariNames[dayOfWeek]}`,
        tanggal_po: settings.tanggal_po_str
      });
    }

    // Check quota
    const weekKey = settings.tanggal_po_str || getCurrentWeekKey();
    const { rows } = await pool.query(
      `SELECT COUNT(*) FROM orders WHERE minggu_ke = $1 OR tanggal_po::text = $1`,
      [weekKey]
    );
    const used = parseInt(rows[0].count);
    const remaining = settings.kuota_mingguan - used;

    if (remaining <= 0) {
      return res.json({
        isOpen: false,
        reason: 'Kuota minggu ini sudah penuh. Pre-order dibuka kembali minggu depan.',
        used,
        quota: settings.kuota_mingguan,
        remaining: 0,
        tanggal_po: settings.tanggal_po_str
      });
    }

    res.json({
      isOpen: true,
      used,
      quota: settings.kuota_mingguan,
      remaining,
      tanggal_po: settings.tanggal_po_str
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/settings — admin only
router.put('/', requireAuth, async (req, res) => {
  try {
    const { kuota_mingguan, hari_buka, status_buka_manual, whatsapp_admin, tanggal_po } = req.body;
    const { rows } = await pool.query(`
      UPDATE settings SET
        kuota_mingguan = COALESCE($1, kuota_mingguan),
        hari_buka = COALESCE($2, hari_buka),
        status_buka_manual = $3,
        whatsapp_admin = COALESCE($4, whatsapp_admin),
        tanggal_po = $5,
        updated_at = NOW()
      WHERE id = 1
      RETURNING *
    `, [kuota_mingguan, hari_buka, status_buka_manual, whatsapp_admin, tanggal_po || null]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function getCurrentWeekKey() {
  const now = new Date();
  const wibOffset = 7 * 60 * 60 * 1000;
  const wib = new Date(now.getTime() + wibOffset);
  const year = wib.getUTCFullYear();

  // ISO week number
  const startOfYear = new Date(Date.UTC(year, 0, 1));
  const dayOfYear = Math.floor((wib - startOfYear) / 86400000);
  const weekNumber = Math.ceil((dayOfYear + startOfYear.getUTCDay() + 1) / 7);

  return `${year}-W${String(weekNumber).padStart(2, '0')}`;
}

export default router;
