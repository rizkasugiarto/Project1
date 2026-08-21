import express from 'express';
import pool from '../db/pool.js';
import { requireAuth } from './auth.js';

const router = express.Router();

// GET /api/cod-zones — publik
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM cod_zones WHERE aktif = TRUE ORDER BY urutan ASC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/cod-zones/all — admin (termasuk yang nonaktif)
router.get('/all', requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM cod_zones ORDER BY urutan ASC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/cod-zones — admin only
router.post('/', requireAuth, async (req, res) => {
  try {
    const { nama_titik, ongkir, urutan } = req.body;
    const maxUrutan = await pool.query('SELECT COALESCE(MAX(urutan), 0) + 1 AS next FROM cod_zones');
    const { rows } = await pool.query(`
      INSERT INTO cod_zones (nama_titik, ongkir, aktif, urutan)
      VALUES ($1, $2, TRUE, $3)
      RETURNING *
    `, [nama_titik, ongkir || 0, urutan || maxUrutan.rows[0].next]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/cod-zones/:id — admin only
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { nama_titik, ongkir, aktif, urutan } = req.body;
    const { rows } = await pool.query(`
      UPDATE cod_zones SET
        nama_titik = COALESCE($1, nama_titik),
        ongkir = COALESCE($2, ongkir),
        aktif = COALESCE($3, aktif),
        urutan = COALESCE($4, urutan)
      WHERE id = $5
      RETURNING *
    `, [
      nama_titik === undefined ? null : nama_titik,
      ongkir === undefined ? null : ongkir,
      aktif === undefined ? null : aktif,
      urutan === undefined ? null : urutan,
      req.params.id
    ]);

    if (rows.length === 0) return res.status(404).json({ error: 'Zona tidak ditemukan' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/cod-zones/:id — admin only
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      'DELETE FROM cod_zones WHERE id = $1', [req.params.id]
    );
    if (rowCount === 0) return res.status(404).json({ error: 'Zona tidak ditemukan' });
    res.json({ success: true });
  } catch (err) {
    if (err.code === '23503') {
      return res.status(409).json({ error: 'Titik COD sudah dipakai pesanan dan tidak bisa dihapus. Gunakan status Nonaktif.' });
    }
    res.status(500).json({ error: err.message });
  }
});

export default router;
