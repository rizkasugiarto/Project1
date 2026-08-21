# Adinda Seafood

Aplikasi pre-order seafood dengan halaman customer, dashboard admin, kuota PO, COD, rekapan penjualan, testimoni, dan Docker.

## Fitur

### Customer

- Melihat PO aktif, tanggal pengiriman, status buka/tutup, dan kuota.
- Memilih produk dan titik COD.
- Memilih metode pembayaran COD atau Transfer manual.
- Mengirim catatan pesanan.
- Mendapat kode pesanan dan membuka WhatsApp admin setelah order.
- Melacak pesanan dengan kode atau nomor HP.
- Membaca dan mengirim testimoni dengan rating serta foto.
- Membaca panduan customer.

### Admin

- Login dengan session.
- Dashboard total order, kuota, omzet, dan status.
- Mengelola status pesanan dan status pembayaran `Belum/Selesai`.
- Membuka nomor HP customer ke WhatsApp.
- Membaca catatan customer.
- Rekapan per PO, hari, minggu, bulan, tahun, dan semua waktu.
- Rekap customer berdasarkan titik COD.
- Membuat PO baru dan mengatur kuota serta hari buka, termasuk Sabtu.
- Mengelola produk, harga, deskripsi, foto, aktif/nonaktif, dan hapus.
- Mengelola titik COD dan ongkir.
- Memoderasi testimoni: tampilkan, sembunyikan, dan hapus.
- Reset password melalui email jika SMTP dikonfigurasi.
- Panduan admin lengkap di menu Pengaturan/Panduan.

Payment gateway belum digunakan. Transfer masih manual dan statusnya dikonfirmasi admin.

## Arsitektur

```text
Browser
  -> Vite frontend (development: 5173)
  -> Express API (development: 3001)
  -> PostgreSQL
  -> public/img untuk upload foto
```

Production Docker menjalankan Express yang menyajikan hasil build frontend dan PostgreSQL dalam container terpisah.

## Persiapan Development

Prasyarat:

- Node.js 22+
- PostgreSQL 14+
- npm

Salin `.env.example` menjadi `.env`, lalu sesuaikan database dan secret. Jangan commit `.env`.

```powershell
npm install
npm run db:setup
npm run dev
```

Buka `http://localhost:5173`.

## Automated Checks

Test dibuat tanpa browser dan tidak mengubah data pesanan. Test menyalakan backend pada port `3987`, menunggu health check, lalu menguji endpoint publik, proteksi admin, login valid, session, dan login invalid.

```powershell
npm test
```

Perintah tersebut menjalankan:

- `npm run test:backend`: backend smoke tests.
- `npm run build`: production build frontend.

Test memerlukan PostgreSQL yang dapat diakses memakai konfigurasi `.env`.

## Docker

Pastikan Docker Desktop aktif. Isi secret di `.env`, terutama `ADMIN_PASSWORD` dan `SESSION_SECRET`.

```powershell
docker compose up -d --build
```

Buka `http://localhost:3001`. Jika port tersebut dipakai, gunakan port lain:

```powershell
$env:APP_PORT="3002"
docker compose up -d --build
```

Database dan foto disimpan dalam volume Docker `postgres_data` dan `uploads_data`.

```powershell
docker compose ps
docker compose logs -f app
docker compose down
```

`docker compose down` tidak menghapus volume. Jangan memakai `docker compose down -v` kecuali memang ingin menghapus database dan foto.

## Security Checklist

Yang sudah diterapkan:

- SQL query memakai parameter.
- Session cookie `httpOnly`, dan `secure` aktif saat `APP_URL` HTTPS.
- Bcrypt untuk password admin setelah login/reset.
- Helmet security headers.
- Rate limit endpoint auth.
- Batas JSON/form body 100 KB.
- Upload gambar dibatasi 5 MB dan MIME type gambar.
- Admin routes memakai middleware session.
- CORS localhost dan origin production yang dikonfigurasi.
- `.env` di-ignore Git.
- Smoke test untuk endpoint publik dan proteksi admin.

Sebelum production internet:

- Wajib memakai HTTPS di reverse proxy seperti Nginx/Caddy.
- Ganti semua password/secret contoh.
- Tambahkan Redis atau database-backed session store; MemoryStore hanya cocok untuk lokal.
- Tambahkan backup PostgreSQL otomatis dan uji restore.
- Simpan foto di object storage atau backup volume secara rutin.
- Tambahkan moderasi/rate limit khusus endpoint testimoni publik.
- Pertimbangkan CSRF protection bila memakai domain berbeda dan cookie session.
- Tambahkan observability, audit log admin, dan alert error.
- Jangan membuka port PostgreSQL ke internet.

## Dokumentasi

Panduan pengguna awam tersedia di [docs/PANDUAN-PENGGUNA.md](docs/PANDUAN-PENGGUNA.md).
