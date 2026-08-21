# Buku Panduan Adinda Seafood

Panduan ini menjelaskan cara menggunakan website Adinda Seafood untuk customer dan admin.

## 1. Membuka Website

Jalankan aplikasi, lalu buka:

- Website customer: `http://localhost:5173`
- Halaman admin: `http://localhost:5173/#/admin`

Jika website tidak terbuka, pastikan server dijalankan dengan `npm run dev`.

---

# Bagian A: Panduan Customer

## 2. Menu Customer

Di bagian bawah website ada empat menu:

1. **Order**: melihat produk dan membuat pesanan.
2. **Testimoni**: membaca dan menulis review.
3. **Lacak**: melihat status pesanan.
4. **Panduan**: membaca petunjuk penggunaan website.

## 3. Melihat Status PO dan Kuota

Di halaman **Order**, customer dapat melihat:

- Tanggal pengiriman PO aktif.
- Status apakah PO sedang buka atau tutup.
- Sisa kuota pesanan.

Kuota setiap PO baru dimulai dari jumlah yang telah diatur admin, biasanya 250 pesanan.

Jika PO tutup, customer tidak dapat mengirim pesanan sampai admin membuka kembali atau jadwal PO berikutnya dimulai.

### Penting Sebelum Order

Mohon baca deskripsi produk terlebih dahulu. Setiap paket dikemas dalam box ukuran **2.000 ml** untuk porsi **1-2 orang**. Isian dominan kerang hijau, sedangkan isian lainnya menyesuaikan harga bahan dan harga jual. Jumlah udang di setiap porsi tidak selalu banyak.

Pesanan tidak bisa request, mengganti, atau mengurangi bahan, termasuk bahan yang memicu alergi. Jika memiliki alergi, pertimbangkan dengan hati-hati sebelum order.

## 4. Membuat Pesanan

1. Buka menu **Order**.
2. Pilih paket seafood.
3. Isi nama penerima.
4. Isi nomor HP atau WhatsApp yang aktif.
5. Pilih titik COD.
6. Periksa ongkir yang muncul.
7. Pilih metode pembayaran:
   - **COD**: bayar saat pesanan diterima.
   - **Transfer Bank**: transfer manual sesuai informasi rekening.
8. Isi catatan jika diperlukan.
9. Periksa total pembayaran.
10. Tekan **Pesan Sekarang**.

Pesanan tidak dapat meminta menu custom. Pilih paket yang tersedia di halaman.

Metode pembayaran dan catatan disimpan sebagai informasi yang berbeda. Admin dapat melihat keduanya di kolom terpisah.

## 5. Setelah Pesanan Berhasil

Setelah pesanan masuk, website menampilkan **kode pesanan**.

Simpan kode tersebut karena digunakan untuk melacak pesanan. Customer juga dapat menekan:

- **Konfirmasi via WhatsApp Admin** pada halaman hasil pesanan untuk langsung membuka chat admin.
- **Lacak Pesanan** untuk melihat status.
- **Buat Pesanan Lain** untuk kembali membuat pesanan baru.

## 6. Menghubungi Admin via WhatsApp

Customer tidak perlu menyalin nomor admin.

Tekan **Konfirmasi via WhatsApp Admin** pada halaman setelah pesanan berhasil. WhatsApp akan terbuka otomatis dengan pesan yang sudah disiapkan.

## 7. Melacak Pesanan

1. Buka menu **Lacak**.
2. Masukkan kode pesanan atau nomor HP.
3. Tekan **Lacak Pesanan**.

Status pesanan terdiri dari:

- **Baru**: pesanan sudah diterima.
- **Diproses**: pesanan sedang disiapkan.
- **Dikirim**: pesanan sedang diantar.
- **Selesai**: pesanan sudah diterima.

## 8. Membaca dan Menulis Testimoni

Buka menu **Testimoni**.

Customer dapat melihat review dalam bentuk kartu foto yang dapat digeser ke samping. Foto dapat diklik untuk melihat ukuran besar.

Untuk menulis review:

1. Isi nama.
2. Tulis komentar.
3. Pilih rating bintang 1 sampai 5.
4. Pilih foto pesanan jika ada.
5. Tekan **Kirim Review**.

Foto boleh dikosongkan, tetapi nama dan komentar wajib diisi.

---

# Bagian B: Panduan Admin

## 9. Login Admin

1. Buka `http://localhost:5173/#/admin`.
2. Masukkan password admin.
3. Tekan **Masuk**.

Dashboard admin memiliki empat menu utama:

- **Dashboard**
- **Pesanan & Rekapan**
- **Pengaturan**
- **Panduan**

## 10. Dashboard Admin

Dashboard menampilkan ringkasan PO aktif:

- Total pesanan.
- Sisa kuota.
- Perkiraan omzet.
- Jumlah pesanan berdasarkan status.
- Daftar pesanan terbaru.

Dropdown tanggal digunakan untuk melihat ringkasan PO tertentu.

## 11. Mengelola Pesanan

Buka **Pesanan & Rekapan**.

Admin dapat:

- Melihat daftar pesanan.
- Memilih PO atau tanggal pengiriman.
- Menyaring pesanan berdasarkan status.
- Mengubah status pesanan satu per satu.
- Mengubah banyak status sekaligus dengan tombol batch.
- Melihat nama, nomor HP, paket, titik COD, ongkir, total, status, dan waktu order.
- Membaca catatan yang ditulis customer.

Nomor HP customer dapat diklik untuk langsung membuka WhatsApp customer. Pesan WhatsApp otomatis berisi nama customer dan kode pesanan.

Pada bagian **Rekap Pengiriman per Titik COD**, klik salah satu titik COD untuk membuka daftar nama customer dan kode pesanan di titik tersebut.

## 12. Melihat Rekapan Penjualan

Di menu **Pesanan & Rekapan**, cari bagian **Rekapan Produk**.

Gunakan dropdown **Pilih Periode**:

- **Per PO**: rekapan untuk PO yang dipilih.
- **Hari Ini**: pesanan pada hari ini.
- **Minggu Ini**: pesanan pada minggu berjalan.
- **Bulan Ini**: pesanan pada bulan berjalan.
- **Tahun Ini**: pesanan pada tahun berjalan.
- **Semua Waktu**: seluruh riwayat pesanan.

Rekapan menampilkan jumlah pesanan dan omzet. Omzet dihitung dari total pembayaran customer, yaitu harga produk ditambah ongkir.

## 13. Membuat PO Baru

Buka **Pengaturan → Pre-order**.

1. Cari bagian **Selesaikan PO & Buat PO Baru**.
2. Pilih tanggal pengiriman baru.
3. Tekan **Buat PO Baru**.
4. Konfirmasi.

Data PO lama tetap tersimpan di riwayat. PO baru akan memakai kuota penuh lagi, misalnya 250 slot.

## 14. Mengatur Kuota dan Jadwal

Di **Pengaturan → Pre-order**, admin dapat:

- Mengubah jumlah kuota.
- Memilih hari PO dibuka.
- Menyimpan perubahan jadwal.
- Memaksa PO buka dengan **Paksa Buka Sekarang**.
- Memaksa PO tutup dengan **Paksa Tutup Sekarang**.
- Mengembalikan sistem ke jadwal normal.

PO dapat dibuka pada hari Sabtu. Jika ingin PO aktif setiap Sabtu, pilih hari Sabtu lalu tekan **Simpan Perubahan**.

## 15. Mengatur Status Pembayaran

Di menu **Pesanan & Rekapan**, pembayaran memiliki dua kolom:

- **Metode Bayar**: COD atau Transfer.
- **Status Bayar**: Belum atau Selesai.

Pilih **Selesai** setelah pembayaran customer diterima atau dikonfirmasi.

## 16. Mengatur WhatsApp Admin

1. Buka **Pengaturan → Pre-order**.
2. Cari bagian **Nomor WhatsApp Admin**.
3. Isi nomor WhatsApp.
4. Tekan **Simpan Nomor WA**.

Nomor ini dipakai oleh tombol WhatsApp di halaman customer.

## 17. Mengelola Produk

Buka **Pengaturan → Produk**.

### Menambah Produk

1. Isi nama produk.
2. Isi harga.
3. Isi deskripsi.
4. Pilih foto produk.
5. Tekan **Tambah Produk**.

Produk baru otomatis aktif dan akan tampil di halaman customer.

### Mengubah Produk

Admin dapat mengubah:

- Harga.
- Deskripsi.
- Foto.
- Status aktif atau nonaktif.

Tekan **Simpan Perubahan Data** setelah mengubah data.

### Menonaktifkan Produk

Gunakan checkbox **Aktif** lalu simpan. Produk nonaktif tidak akan tampil dan tidak dapat dipesan customer.

### Menghapus Produk

Tekan **Hapus Produk** lalu konfirmasi.

Jika produk sudah pernah dipakai dalam pesanan, sistem menolak penghapusan agar riwayat pesanan tetap aman. Gunakan status **Nonaktif** sebagai gantinya.

## 18. Mengelola Titik COD

Buka **Pengaturan → Titik COD**.

Admin dapat:

- Menambah titik COD.
- Mengubah nama titik.
- Mengubah ongkir.
- Mengaktifkan atau menonaktifkan titik.
- Menghapus titik yang belum dipakai pesanan.

Titik COD nonaktif tidak muncul di pilihan customer. Jika titik sudah dipakai pesanan lama, gunakan status **Nonaktif**, bukan hapus.

## 19. Mengelola Testimoni

Testimoni dari customer tersimpan otomatis dan tampil di menu **Testimoni**.

Admin dapat melihat review yang masuk melalui halaman customer. Review berisi nama, komentar, rating, dan foto jika customer mengunggah foto.

## 20. Panduan Admin di Dalam Aplikasi

Menu **Panduan** pada sidebar admin berisi ringkasan fitur dashboard, pesanan, rekapan, titik COD, produk, testimoni, pengaturan PO, WhatsApp, dan lupa password.

## 21. Lupa Password Admin

Fitur lupa password memerlukan konfigurasi email SMTP terlebih dahulu.

1. Di halaman login admin tekan **Lupa Password?**.
2. Masukkan email admin.
3. Tekan **Kirim Link Reset**.
4. Buka email dan tekan link reset.
5. Masukkan password baru minimal 8 karakter.
6. Simpan password baru.

Link reset berlaku 15 menit dan hanya dapat dipakai satu kali.

Konfigurasi email disimpan di file `.env`, dengan contoh tersedia di `.env.example`.

## 22. Catatan Penting

- Jangan membagikan password admin.
- Selalu simpan kode pesanan customer.
- Jangan menghapus produk atau titik COD yang sudah dipakai pesanan lama.
- Gunakan status nonaktif jika item tidak ingin ditampilkan.
- Pastikan nomor WhatsApp admin benar agar tombol kontak customer berfungsi.
- Setelah mengubah konfigurasi `.env`, restart server dengan `npm run dev`.

## 23. Menjalankan Aplikasi untuk Pengembangan

Di folder proyek jalankan:

```bash
npm install
npm run dev
```

Kemudian buka `http://localhost:5173`.

Untuk memeriksa hasil build:

```bash
npm run build
```

## 24. Menjalankan dengan Docker

Aplikasi sudah memiliki `Dockerfile` dan `docker-compose.yml`. Docker menjalankan aplikasi Node.js dan PostgreSQL dengan volume agar database serta foto tidak hilang saat container dibuat ulang.

1. Install dan nyalakan Docker Desktop.
2. Salin `.env.example` menjadi `.env`.
3. Ubah `DB_PASSWORD`, `ADMIN_PASSWORD`, dan `SESSION_SECRET` dengan nilai rahasia milik sendiri.
4. Jalankan:

```bash
docker compose up -d --build
```

5. Buka `http://localhost:3001`.

Untuk melihat log:

```bash
docker compose logs -f app
```

Untuk menghentikan container tanpa menghapus data:

```bash
docker compose down
```

Payment gateway belum dipasang. Pembayaran Transfer masih manual dan admin mengubah statusnya dari **Belum** menjadi **Selesai**.
