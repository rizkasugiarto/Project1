import pg from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const { Client } = pg;

async function updateZones() {
  const client = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'adinda_seafood',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
  });

  try {
    await client.connect();
    
    // Nonaktifkan semua zona yang lama (tidak dihapus agar tidak merusak data pesanan yang sudah ada)
    await client.query('UPDATE cod_zones SET aktif = FALSE');

    // Zona baru
    const zones = [
      // Rp 5.000
      { nama: 'Cibeber Sadeng', ongkir: 5000, urutan: 1 },
      { nama: 'Sadeng', ongkir: 5000, urutan: 2 },
      { nama: 'Kalong', ongkir: 5000, urutan: 3 },
      { nama: 'Panjaungan', ongkir: 5000, urutan: 4 },
      { nama: 'Pasir gintung', ongkir: 5000, urutan: 5 },
      { nama: 'Lulut', ongkir: 5000, urutan: 6 },
      { nama: 'Pertigaan Cibatok', ongkir: 5000, urutan: 7 },
      // Rp 10.000
      { nama: 'Sampai Nunggul Antam', ongkir: 10000, urutan: 8 },
      { nama: 'Pabangbon', ongkir: 10000, urutan: 9 },
      { nama: 'Angsana', ongkir: 10000, urutan: 10 },
      { nama: 'Pertigaan Ciampea', ongkir: 10000, urutan: 11 },
      { nama: 'Duta Berlian Dramaga', ongkir: 10000, urutan: 12 },
      { nama: 'Lotte Mart Bogor Jalan Baru', ongkir: 10000, urutan: 13 },
      // Opsi lain
      { nama: 'Pengiriman via GO-JEK (Ongkir bayar ke driver)', ongkir: 0, urutan: 14 },
      { nama: 'Ambil di Rumah Produksi (Warnasari, Leuwiliang)', ongkir: 0, urutan: 15 },
    ];

    for (const z of zones) {
      await client.query(`
        INSERT INTO cod_zones (nama_titik, ongkir, aktif, urutan)
        VALUES ($1, $2, TRUE, $3)
      `, [z.nama, z.ongkir, z.urutan]);
    }

    console.log('✅ Titik COD berhasil diupdate!');
  } catch (err) {
    console.error('❌ Error updating zones:', err.message);
  } finally {
    await client.end();
  }
}

updateZones();
