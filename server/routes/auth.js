import express from 'express';
import dotenv from 'dotenv';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import bcrypt from 'bcryptjs';
import pool from '../db/pool.js';
dotenv.config();

const router = express.Router();

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'adinda2025';
const resetTokens = new Map();

async function ensurePasswordColumn() {
  await pool.query('ALTER TABLE settings ADD COLUMN IF NOT EXISTS admin_password VARCHAR(255)');
}

async function getAdminPassword() {
  try {
    await ensurePasswordColumn();
    const { rows } = await pool.query('SELECT admin_password FROM settings WHERE id = 1');
    return rows[0]?.admin_password || ADMIN_PASSWORD;
  } catch {
    return ADMIN_PASSWORD;
  }
}

function getMailer() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE).toLowerCase() === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
}

// Login
router.post('/login', async (req, res) => {
  const { password } = req.body;
  const storedPassword = await getAdminPassword();
  const validPassword = storedPassword.startsWith('$2')
    ? await bcrypt.compare(password, storedPassword)
    : password === storedPassword;

  if (validPassword) {
    if (!storedPassword.startsWith('$2')) {
      await ensurePasswordColumn();
      const passwordHash = await bcrypt.hash(password, 12);
      await pool.query('UPDATE settings SET admin_password = $1 WHERE id = 1', [passwordHash]);
    }
    req.session.isAdmin = true;
    res.json({ success: true });
  } else {
    res.status(401).json({ error: 'Password salah' });
  }
});

// Request password reset link by email
router.post('/forgot-password', async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const mailer = getMailer();

    if (!adminEmail || !mailer) {
      return res.status(503).json({ error: 'Email reset belum dikonfigurasi di server' });
    }
    if (!email || email !== adminEmail) {
      return res.status(400).json({ error: 'Email admin tidak cocok' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    resetTokens.set(token, { expiresAt: Date.now() + 15 * 60 * 1000 });
    const resetUrl = `${process.env.APP_URL || 'http://localhost:5173'}/#/admin?reset=${token}`;

    await mailer.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: adminEmail,
      subject: 'Reset Password Admin Adinda Seafood',
      text: `Buka link berikut untuk membuat password baru (berlaku 15 menit): ${resetUrl}`,
      html: `<p>Buka link berikut untuk membuat password baru. Link berlaku 15 menit.</p><p><a href="${resetUrl}">Reset Password Admin</a></p>`,
    });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Gagal mengirim email reset password' });
  }
});

// Set a new password using a one-time token
router.post('/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body;
    const reset = resetTokens.get(token);
    if (!reset || reset.expiresAt < Date.now()) {
      resetTokens.delete(token);
      return res.status(400).json({ error: 'Link reset tidak valid atau sudah kedaluwarsa' });
    }
    if (!password || password.length < 8) {
      return res.status(400).json({ error: 'Password minimal 8 karakter' });
    }

    await ensurePasswordColumn();
    const passwordHash = await bcrypt.hash(password, 12);
    await pool.query('UPDATE settings SET admin_password = $1, updated_at = NOW() WHERE id = 1', [passwordHash]);
    resetTokens.delete(token);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Gagal menyimpan password baru' });
  }
});

// Logout
router.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

// Check session
router.get('/check', (req, res) => {
  res.json({ isAdmin: !!req.session.isAdmin });
});

// Middleware untuk proteksi route admin
export function requireAuth(req, res, next) {
  if (req.session && req.session.isAdmin) {
    next();
  } else {
    res.status(401).json({ error: 'Unauthorized' });
  }
}

export default router;
