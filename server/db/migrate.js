import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
dotenv.config();

const { Client } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function setupDatabase() {
  // First connect to 'postgres' default DB to create our database
  const adminClient = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: 'postgres',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  });

  try {
    await adminClient.connect();
    console.log('✅ Terhubung ke PostgreSQL');

    // Create database if not exists
    const dbName = process.env.DB_NAME || 'adinda_seafood';
    const exists = await adminClient.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`, [dbName]
    );
    if (exists.rows.length === 0) {
      await adminClient.query(`CREATE DATABASE "${dbName}"`);
      console.log(`✅ Database "${dbName}" berhasil dibuat`);
    } else {
      console.log(`ℹ️  Database "${dbName}" sudah ada`);
    }
    await adminClient.end();

    // Connect to our database
    const client = new Client({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: dbName,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
    });
    await client.connect();

    // Run schema
    const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await client.query(schema);
    console.log('✅ Tabel berhasil dibuat');

    // Seed data
    await seedData(client);

    await client.end();
    console.log('\n🎉 Database Adinda Seafood siap digunakan!');
    console.log('   Jalankan: npm run dev');
  } catch (err) {
    console.error('❌ Error setup database:', err.message);
    console.error('\n💡 Tips:');
    console.error('   - Pastikan PostgreSQL sudah berjalan');
    console.error('   - Cek file .env (DB_USER, DB_PASSWORD)');
    console.error('   - Default password PostgreSQL biasanya: postgres');
    process.exit(1);
  }
}

async function seedData(client) {
  // Settings
  await client.query(`
    INSERT INTO settings (id, kuota_mingguan, hari_buka, whatsapp_admin)
    VALUES (1, 250, ARRAY[0,1,2,3,4,5,6], '085714243426')
    ON CONFLICT (id) DO NOTHING
  `);

  // Products
  const products = [
    {
      nama: 'Paketan Kepiting',
      deskripsi: 'Kepiting 1 ekor, kerang hijau, kerang dara, kerang tahu, jagung, udang',
      harga: 70000,
    },
    {
      nama: 'Paketan Baby Gurita',
      deskripsi: 'Baby gurita, kerang hijau, kerang dara, kerang tahu, jagung, udang',
      harga: 100000,
    },
  ];

  for (const p of products) {
    await client.query(`
      INSERT INTO products (nama, deskripsi, harga, aktif)
      VALUES ($1, $2, $3, TRUE)
      ON CONFLICT DO NOTHING
    `, [p.nama, p.deskripsi, p.harga]);
  }

  // COD Zones
  const zones = [
    // Rp 5.000
    { nama: 'Cibedug', ongkir: 5000, urutan: 1 },
    { nama: 'Sadeng', ongkir: 5000, urutan: 2 },
    { nama: 'Kalong', ongkir: 5000, urutan: 3 },
    { nama: 'Pamijahan', ongkir: 5000, urutan: 4 },
    { nama: 'Gunung Picung', ongkir: 5000, urutan: 5 },
    { nama: 'Lulut', ongkir: 5000, urutan: 6 },
    { nama: 'Pabangbon', ongkir: 5000, urutan: 7 },
    { nama: 'Ciapangus', ongkir: 5000, urutan: 8 },
    // Rp 10.000
    { nama: 'Cibatok', ongkir: 10000, urutan: 9 },
    { nama: 'Cibungbulang', ongkir: 10000, urutan: 10 },
    { nama: 'Ojo Oke Mart Bogor Jalan Baru', ongkir: 10000, urutan: 11 },
    // Rp 20.000
    { nama: 'Dua Bebek Dramaga', ongkir: 20000, urutan: 12 },
    // Ambil sendiri
    { nama: 'Ambil Langsung — Warungasari, Leuwiliang', ongkir: 0, urutan: 13 },
  ];

  for (const z of zones) {
    await client.query(`
      INSERT INTO cod_zones (nama_titik, ongkir, aktif, urutan)
      VALUES ($1, $2, TRUE, $3)
      ON CONFLICT DO NOTHING
    `, [z.nama, z.ongkir, z.urutan]);
  }

  console.log('✅ Data awal (produk, zona COD, settings) berhasil di-seed');
}

setupDatabase();
