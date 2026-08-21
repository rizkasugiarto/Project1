import express from 'express';
import cors from 'cors';
import session from 'express-session';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';
import helmet from 'helmet';

import authRouter from './routes/auth.js';
import ordersRouter from './routes/orders.js';
import productsRouter from './routes/products.js';
import codZonesRouter from './routes/cod-zones.js';
import settingsRouter from './routes/settings.js';
import testimonialsRouter from './routes/testimonials.js';
import { rateLimit } from 'express-rate-limit';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const isHttps = String(process.env.APP_URL || '').startsWith('https://');
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:3001',
  process.env.APP_URL,
].filter(Boolean);

// Middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    try {
      const parsedOrigin = new URL(origin);
      const isLocalOrigin = ['localhost', '127.0.0.1'].includes(parsedOrigin.hostname);
      if (isLocalOrigin) return callback(null, true);
    } catch {
      // Reject malformed origins below.
    }
    callback(new Error('Origin tidak diizinkan'));
  },
  credentials: true,
}));
app.use(session({
  secret: process.env.SESSION_SECRET || 'adinda-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: isHttps,
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 1 hari
  }
}));

app.use('/api/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Terlalu banyak percobaan. Coba lagi beberapa menit.' },
}));

// Serve uploaded images statically
app.use('/img', express.static(path.join(__dirname, '..', 'public', 'img')));

// Routes
app.use('/api/auth', authRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/products', productsRouter);
app.use('/api/cod-zones', codZonesRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/testimonials', testimonialsRouter);

// Serve the built frontend in production. Vite handles this during development.
if (process.env.NODE_ENV === 'production') {
  const distDir = path.join(__dirname, '..', 'dist');
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Adinda Seafood API running' });
});

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan' });
});

app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Terjadi kesalahan pada server'
      : err.message,
  });
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`🦀 Adinda Seafood API berjalan di http://localhost:${PORT}`);
  });
}

export default app;
