import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import pool from '../db/pool.js';
import { requireAuth } from './auth.js';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '..', '..', 'public', 'img');

if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `testimonial-${Date.now()}${path.extname(file.originalname)}`),
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) return cb(null, true);
    cb(new Error('File harus berupa JPG, PNG, WEBP, atau GIF'));
  },
});

async function ensureTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS testimonials (
      id SERIAL PRIMARY KEY,
      nama VARCHAR(100) NOT NULL,
      komentar TEXT NOT NULL,
      rating INTEGER NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
      image_url VARCHAR(255),
      aktif BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `);
}

router.get('/', async (req, res) => {
  try {
    await ensureTable();
    const { rows } = await pool.query(
      'SELECT * FROM testimonials WHERE aktif = TRUE ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/testimonials/all - admin: semua testimoni
router.get('/all', requireAuth, async (req, res) => {
  try {
    await ensureTable();
    const { rows } = await pool.query('SELECT * FROM testimonials ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', upload.single('image'), async (req, res) => {
  try {
    const nama = req.body.nama?.trim();
    const komentar = req.body.komentar?.trim();
    const rating = Math.min(5, Math.max(1, parseInt(req.body.rating, 10) || 5));

    if (!nama || !komentar) {
      return res.status(400).json({ error: 'Nama dan komentar wajib diisi' });
    }

    await ensureTable();
    const imageUrl = req.file ? `/img/${req.file.filename}` : null;
    const { rows } = await pool.query(
      `INSERT INTO testimonials (nama, komentar, rating, image_url)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [nama, komentar, rating, imageUrl]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError || err.message?.startsWith('File harus')) {
    return res.status(400).json({ error: err.message });
  }
  next(err);
});

// PATCH /api/testimonials/:id - admin: aktif/nonaktif
router.patch('/:id', requireAuth, async (req, res) => {
  try {
    const { aktif } = req.body;
    if (typeof aktif !== 'boolean') return res.status(400).json({ error: 'Status testimoni tidak valid' });
    const { rows } = await pool.query(
      'UPDATE testimonials SET aktif = $1 WHERE id = $2 RETURNING *',
      [aktif, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Testimoni tidak ditemukan' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/testimonials/:id - admin: hapus testimoni
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { rowCount } = await pool.query('DELETE FROM testimonials WHERE id = $1', [req.params.id]);
    if (rowCount === 0) return res.status(404).json({ error: 'Testimoni tidak ditemukan' });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
