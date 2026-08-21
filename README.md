docker compose ps
# Adinda Seafood

Aplikasi pre-order seafood untuk customer dan admin.

## Fitur Utama

- Customer dapat melihat produk, membuat pesanan, dan melacak pesanan.
- Admin dapat mengatur PO, produk, titik COD, pesanan, pembayaran, dan rekapan.
- Tersedia testimoni dengan komentar, rating, dan foto.
- Tersedia panduan penggunaan untuk customer dan admin.
- Pembayaran Transfer masih dilakukan secara manual.

## Menjalankan Lokal

Prasyarat: Node.js, npm, dan PostgreSQL.

```powershell
npm install
npm run db:setup
npm run dev
```

Buka website di `http://localhost:5173`.

## Menjalankan dengan Docker

Pastikan Docker Desktop aktif, siapkan file `.env` berdasarkan `.env.example`, lalu jalankan:

```powershell
docker compose up -d --build
```

## Pengujian

```powershell
npm test
```

Perintah tersebut menjalankan pemeriksaan backend dan build frontend.

## Dokumentasi

Panduan lengkap tersedia di [docs/PANDUAN-PENGGUNA.md](docs/PANDUAN-PENGGUNA.md).

Catatan: jangan mengunggah file `.env` atau membagikan password admin ke repository publik.
