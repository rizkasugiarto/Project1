import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Client } = pg;
const dbName = process.env.DB_NAME || 'adinda_seafood';

async function migrate() {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: dbName,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  });

  try {
    await client.connect();
    
    console.log('Adding image_url to products...');
    await client.query(`ALTER TABLE products ADD COLUMN IF NOT EXISTS image_url VARCHAR(255)`);
    
    console.log('Adding tanggal_po to settings...');
    await client.query(`ALTER TABLE settings ADD COLUMN IF NOT EXISTS tanggal_po DATE`);
    
    console.log('Adding tanggal_po to orders...');
    await client.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS tanggal_po DATE`);
    
    console.log('Migration completed successfully!');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await client.end();
  }
}

migrate();
