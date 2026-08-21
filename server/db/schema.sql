-- =============================================
-- Adinda Seafood — Database Schema
-- =============================================

-- Products
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  deskripsi TEXT,
  harga INTEGER NOT NULL,
  image_url VARCHAR(255),
  aktif BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- COD Zones
CREATE TABLE IF NOT EXISTS cod_zones (
  id SERIAL PRIMARY KEY,
  nama_titik VARCHAR(100) NOT NULL,
  ongkir INTEGER NOT NULL DEFAULT 0,
  aktif BOOLEAN DEFAULT TRUE,
  urutan INTEGER DEFAULT 0
);

-- Settings
CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  kuota_mingguan INTEGER NOT NULL DEFAULT 250,
  hari_buka INTEGER[] NOT NULL DEFAULT ARRAY[0,1,2,3,4,5,6], -- 0=Minggu,1=Senin,...,6=Sabtu
  tanggal_po DATE,
  admin_password VARCHAR(255),
  status_buka_manual BOOLEAN DEFAULT NULL, -- NULL = auto, TRUE = force open, FALSE = force close
  whatsapp_admin VARCHAR(20) DEFAULT '085714243426',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Orders
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  kode_pesanan VARCHAR(20) NOT NULL UNIQUE,
  nama_customer VARCHAR(100) NOT NULL,
  nomor_hp VARCHAR(20) NOT NULL,
  product_id INTEGER NOT NULL REFERENCES products(id),
  product_nama VARCHAR(100) NOT NULL,
  product_harga INTEGER NOT NULL,
  cod_zone_id INTEGER REFERENCES cod_zones(id),
  cod_zone_nama VARCHAR(100) NOT NULL,
  ongkir INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,
  catatan TEXT,
  payment_method VARCHAR(20) NOT NULL DEFAULT 'cod',
  payment_status VARCHAR(20) NOT NULL DEFAULT 'belum',
  status VARCHAR(20) NOT NULL DEFAULT 'baru', -- baru, diproses, dikirim, selesai
  minggu_ke VARCHAR(10) NOT NULL, -- format: 2025-W01
  tanggal_po DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index untuk performa
CREATE INDEX IF NOT EXISTS idx_orders_minggu_ke ON orders(minggu_ke);
CREATE INDEX IF NOT EXISTS idx_orders_kode ON orders(kode_pesanan);
CREATE INDEX IF NOT EXISTS idx_orders_nomor_hp ON orders(nomor_hp);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

-- Customer testimonials
CREATE TABLE IF NOT EXISTS testimonials (
  id SERIAL PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  komentar TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  image_url VARCHAR(255),
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trigger untuk update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS orders_updated_at ON orders;
CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
