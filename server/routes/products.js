import express from 'express';
import pool from '../db/pool.js';
import { requireAuth } from './auth.js';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '..', '..', 'public', 'img');

// Ensure upload directory exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Setup Multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `product-${Date.now()}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) return cb(null, true);
    cb(new Error('File harus berupa JPG, PNG, WEBP, atau GIF'));
  },
});

// GET /api/products — publik
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM products ORDER BY id ASC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/products/upload — admin only
router.post('/upload', requireAuth, upload.single('image'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Tidak ada file' });
    // Kembalikan URL relatif
    res.json({ image_url: `/img/${req.file.filename}` });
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

// POST /api/products — admin only
router.post('/', requireAuth, async (req, res) => {
  try {
    const { nama, deskripsi, harga, image_url } = req.body;
    const { rows } = await pool.query(`
      INSERT INTO products (nama, deskripsi, harga, image_url, aktif)
      VALUES ($1, $2, $3, $4, TRUE)
      RETURNING *
    `, [nama, deskripsi, harga, image_url]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/products/:id — admin only
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { nama, deskripsi, harga, aktif, image_url } = req.body;
    const { rows } = await pool.query(`
      UPDATE products SET
        nama = COALESCE($1, nama),
        deskripsi = COALESCE($2, deskripsi),
        harga = COALESCE($3, harga),
        aktif = COALESCE($4, aktif),
        image_url = COALESCE($5, image_url)
      WHERE id = $6
      RETURNING *
    `, [
      nama === undefined ? null : nama,
      deskripsi === undefined ? null : deskripsi,
      harga === undefined ? null : harga,
      aktif === undefined ? null : aktif,
      image_url === undefined ? null : image_url,
      req.params.id
    ]);

    if (rows.length === 0) return res.status(404).json({ error: 'Produk tidak ditemukan' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/products/:id — admin only
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      'DELETE FROM products WHERE id = $1', [req.params.id]
    );
    if (rowCount === 0) return res.status(404).json({ error: 'Produk tidak ditemukan' });
    res.json({ success: true });
  } catch (err) {
    if (err.code === '23503') {
      return res.status(409).json({ error: 'Produk sudah dipakai pesanan. Gunakan status Nonaktif.' });
    }
    res.status(500).json({ error: err.message });
  }
});

export default router;
