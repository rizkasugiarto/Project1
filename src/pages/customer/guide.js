const customerGuide = [
  {
    title: 'Cara Membuat Pesanan',
    steps: [
      'Pilih paket seafood yang tersedia.',
      'Isi nama penerima dan nomor HP yang aktif.',
      'Pilih titik COD dan periksa ongkir.',
      'Pilih pembayaran COD atau Transfer Bank.',
      'Periksa total lalu tekan Pesan Sekarang.',
    ],
  },
  {
    title: 'Setelah Pesanan Berhasil',
    steps: [
      'Simpan kode pesanan yang muncul.',
      'Tekan Konfirmasi via WhatsApp pada halaman hasil pesanan untuk menghubungi admin langsung.',
      'Gunakan menu Lacak Pesanan untuk melihat perkembangan pesanan.',
    ],
  },
  {
    title: 'Cara Menulis Testimoni',
    steps: [
      'Buka menu Testimoni.',
      'Isi nama dan komentar pengalaman order.',
      'Pilih rating bintang dan upload foto jika ada.',
      'Tekan Kirim Review.',
    ],
  },
  {
    title: 'Cara Melacak Pesanan',
    steps: [
      'Buka menu Lacak Pesanan.',
      'Masukkan kode pesanan atau nomor HP.',
      'Tekan Lacak Pesanan untuk melihat status.',
    ],
  },
];

export function renderGuidePage(container) {
  container.innerHTML = `
    <div class="customer-header" style="padding-bottom:24px;">
      <div class="store-logo-wrap"><div class="store-logo-circle">🦀</div></div>
      <h1 class="store-name">Panduan Customer</h1>
      <p class="store-tagline">Petunjuk singkat menggunakan Adinda Seafood</p>
    </div>
    <main class="container guide-page" style="padding-top:24px;padding-bottom:96px;">
      <div class="guide-intro card">
        <h2>Selamat datang 👋</h2>
        <p>Ikuti langkah-langkah di bawah ini untuk memesan, melacak pesanan, dan menulis testimoni.</p>
      </div>
      <div class="guide-notice alert alert-info">
        <strong>Penting sebelum order:</strong> Mohon baca deskripsi produk terlebih dahulu. Setiap paket dikemas dalam box ukuran 2.000 ml untuk porsi 1-2 orang. Isian dominan kerang hijau, sedangkan isian lainnya menyesuaikan harga bahan dan harga jual. Jumlah udang di setiap porsi tidak selalu banyak. Pesanan tidak bisa request, mengganti, atau mengurangi bahan, termasuk bahan yang memicu alergi. Jika memiliki alergi, pertimbangkan dengan hati-hati sebelum order.
      </div>
      <div class="guide-list">
        ${customerGuide.map((section, index) => `
          <article class="guide-card card">
            <div class="guide-number">${index + 1}</div>
            <div>
              <h3>${section.title}</h3>
              <ol>${section.steps.map(step => `<li>${step}</li>`).join('')}</ol>
            </div>
          </article>
        `).join('')}
      </div>
      <a href="https://wa.me/6285714243426?text=Halo%20Adinda%20Seafood,%20saya%20butuh%20bantuan." target="_blank" rel="noopener" class="btn btn-teal btn-block">Hubungi Admin jika Butuh Bantuan</a>
    </main>
  `;
}

export function renderAdminGuidePage(container) {
  const sections = [
    ['Login dan Dashboard', ['Buka halaman admin dan masukkan password.', 'Lihat tanggal PO aktif, status buka/tutup, total pesanan, sisa kuota, omzet, status pesanan, dan pesanan terbaru.']],
    ['Pesanan & Rekapan', ['Buka menu Pesanan & Rekapan.', 'Pilih PO atau tanggal pengiriman.', 'Gunakan filter status jika ingin melihat pesanan tertentu.', 'Ubah status pesanan satu per satu atau gunakan proses batch.', 'Baca catatan customer dan metode pembayaran pada kolom terpisah.', 'Klik nomor HP customer untuk membuka WhatsApp langsung.', 'Ubah status pembayaran dari Belum menjadi Selesai setelah pembayaran diterima.']],
    ['Rekap Titik COD', ['Cari bagian Rekap Pengiriman per Titik COD.', 'Klik kartu nama titik COD.', 'Daftar nama customer dan kode pesanan di titik tersebut akan terbuka.', 'Klik kembali untuk menutup daftar.']],
    ['Rekapan Penjualan', ['Di bagian Rekapan Produk, buka dropdown Pilih Periode.', 'Pilih Per PO, Hari Ini, Minggu Ini, Bulan Ini, Tahun Ini, atau Semua Waktu.', 'Baca jumlah pesanan dan omzet.', 'Omzet sudah menghitung harga produk ditambah ongkir.']],
    ['Pengaturan Pre-order', ['Buka Pengaturan → Pre-order.', 'Pilih tanggal lalu tekan Buat PO Baru untuk memulai PO baru.', 'Atur kuota PO.', 'Pilih hari PO dibuka, termasuk Sabtu.', 'Gunakan Paksa Buka atau Paksa Tutup bila diperlukan.', 'Tekan Kembali ke Jadwal Normal setelah selesai override.', 'Simpan nomor WhatsApp admin.']],
    ['Produk dan Foto', ['Buka Pengaturan → Produk.', 'Untuk menambah: isi nama, harga, deskripsi, pilih foto, lalu tekan Tambah Produk.', 'Untuk mengubah: edit harga/deskripsi, upload foto, lalu simpan.', 'Gunakan Aktif/Nonaktif untuk mengatur apakah produk tampil di customer.', 'Hapus hanya produk yang belum dipakai pesanan.']],
    ['Titik COD', ['Buka Pengaturan → Titik COD.', 'Tambah nama titik dan ongkir.', 'Edit nama atau ongkir lalu simpan.', 'Gunakan Aktif/Nonaktif agar titik tampil atau disembunyikan dari customer.', 'Klik Hapus hanya jika titik belum pernah dipakai pesanan.']],
    ['Testimoni', ['Customer mengisi nama, komentar, rating, dan foto di menu Testimoni.', 'Review yang masuk dapat dilihat di halaman Testimoni.', 'Foto dapat diklik untuk melihat ukuran besar dan kartu review dapat digeser ke samping.']],
    ['Lupa Password', ['Tekan Lupa Password di halaman login.', 'Masukkan email admin.', 'Buka link reset dari email dalam waktu 15 menit.', 'Masukkan password baru minimal 8 karakter dan konfirmasi.', 'Login kembali dengan password baru.']],
  ];

  container.innerHTML = `
    <div class="admin-topbar"><h1 class="admin-page-title">Panduan Admin</h1></div>
    <div class="guide-page">
      <div class="guide-intro card">
        <h2>Petunjuk Pengelolaan Adinda Seafood</h2>
        <p>Gunakan panduan ini untuk mengelola PO, pesanan, produk, titik COD, dan rekapan penjualan.</p>
      </div>
      <div class="guide-list">
        ${sections.map(([title, steps], index) => `
          <article class="guide-card card">
            <div class="guide-number">${index + 1}</div>
            <div><h3>${title}</h3><ol>${steps.map(step => `<li>${step}</li>`).join('')}</ol></div>
          </article>
        `).join('')}
      </div>
    </div>
  `;
}
