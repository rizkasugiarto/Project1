import { settings, products, codZones, testimonials } from '../../api/index.js';
import { formatRupiah, getDayName, showToast } from '../../utils/format.js';

export async function renderAdminSettings(content) {
  content.innerHTML = `<div class="loading-overlay"><div class="spinner"></div></div>`;

  try {
    const [settingsData, productsData, zonesData, testimonialsData] = await Promise.all([
      settings.get(),
      products.getAll(),
      codZones.getAllAdmin(),
      testimonials.getAllAdmin(),
    ]);

    content.innerHTML = `
      <div class="admin-topbar">
        <h1 class="admin-page-title">Pengaturan</h1>
      </div>

      <div class="tabs">
        <button class="tab-btn active" data-tab="preorder">📅 Pre-order</button>
        <button class="tab-btn" data-tab="products">🛒 Produk</button>
        <button class="tab-btn" data-tab="zones">🚗 Titik COD</button>
          <button class="tab-btn" data-tab="testimonials">💬 Testimoni</button>
      </div>

      <div id="tab-preorder" class="tab-content">
        ${renderPreorderTab(settingsData)}
      </div>
      <div id="tab-products" class="tab-content" style="display:none;">
        ${renderProductsTab(productsData)}
      </div>
      <div id="tab-zones" class="tab-content" style="display:none;">
        ${renderZonesTab(zonesData)}
      </div>
      <div id="tab-testimonials" class="tab-content" style="display:none;">
        ${renderTestimonialsTab(testimonialsData)}
      </div>
    `;

    // Tab switching
    content.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        content.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.tab;
        content.querySelectorAll('.tab-content').forEach(t => t.style.display = 'none');
        document.getElementById(`tab-${tab}`).style.display = 'block';
      });
    });

    setupPreorderHandlers(settingsData, content);
    setupProductHandlers(productsData, content);
    setupZoneHandlers(zonesData, content);
    setupTestimonialsHandlers(content);

  } catch (err) {
    content.innerHTML = `<div class="alert alert-warning">Gagal memuat pengaturan: ${err.message}</div>`;
  }
}

function renderTestimonialsTab(testimonialsData) {
  return `
    <div class="settings-section animate-fadeIn">
      <div class="settings-section-title">💬 Kelola Testimoni</div>
      <p class="form-hint" style="margin-bottom:16px;">Testimoni nonaktif tidak tampil di halaman customer.</p>
      <div class="testimonial-admin-list">
        ${testimonialsData.length === 0 ? '<div class="empty-state"><p>Belum ada testimoni.</p></div>' : testimonialsData.map(item => `
          <article class="testimonial-admin-item ${item.aktif ? '' : 'is-inactive'}" data-testimonial-id="${item.id}">
            ${item.image_url ? `<img src="${item.image_url}" alt="Foto testimoni ${item.nama}" class="testimonial-admin-image">` : '<div class="testimonial-admin-image testimonial-admin-placeholder">Tidak ada foto</div>'}
            <div class="testimonial-admin-body">
              <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;">
                <div><strong>${item.nama}</strong><div class="testimonial-rating">${'★'.repeat(item.rating)}${'☆'.repeat(5 - item.rating)}</div></div>
                <span class="badge ${item.aktif ? 'badge-open' : 'badge-closed'}">${item.aktif ? 'Tampil' : 'Disembunyikan'}</span>
              </div>
              <p class="testimonial-text" style="margin:8px 0;">${escapeAdminText(item.komentar)}</p>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-secondary btn-sm toggle-testimonial-btn" data-active="${item.aktif}">${item.aktif ? 'Sembunyikan' : 'Tampilkan'}</button>
                <button class="btn btn-danger btn-sm delete-testimonial-btn">Hapus</button>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    </div>
  `;
}

function escapeAdminText(value) {
  return String(value || '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[character]));
}

function setupTestimonialsHandlers(content) {
  content.querySelectorAll('.toggle-testimonial-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const item = btn.closest('[data-testimonial-id]');
      const id = item.dataset.testimonialId;
      const aktif = btn.dataset.active !== 'true';
      try {
        await testimonials.update(id, { aktif });
        item.classList.toggle('is-inactive', !aktif);
        btn.dataset.active = String(aktif);
        btn.textContent = aktif ? 'Sembunyikan' : 'Tampilkan';
        item.querySelector('.badge').textContent = aktif ? 'Tampil' : 'Disembunyikan';
        item.querySelector('.badge').className = `badge ${aktif ? 'badge-open' : 'badge-closed'}`;
        showToast(`Testimoni ${aktif ? 'ditampilkan' : 'disembunyikan'}!`, 'success');
      } catch (err) { showToast(err.message, 'error'); }
    });
  });

  content.querySelectorAll('.delete-testimonial-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const item = btn.closest('[data-testimonial-id]');
      if (!confirm('Hapus testimoni ini secara permanen?')) return;
      try {
        await testimonials.delete(item.dataset.testimonialId);
        item.remove();
        showToast('Testimoni berhasil dihapus!', 'success');
      } catch (err) { showToast(err.message, 'error'); }
    });
  });
}

// === PRE-ORDER TAB ===
function renderPreorderTab(s) {
  const hariDiizinkan = s.hari_buka || [0, 1, 2, 3, 4, 5, 6];
  const currentPO = s.tanggal_po ? s.tanggal_po.split('T')[0] : null;

  // Format for display DD/MM/YYYY
  let currentPODisplay = 'Belum diatur';
  if (currentPO) {
    const parts = currentPO.split('-');
    if (parts.length === 3) currentPODisplay = parts[2] + '/' + parts[1] + '/' + parts[0];
  }

  return `
    <div class="settings-section animate-fadeIn" style="border:2px solid var(--brand-primary);background:linear-gradient(135deg, var(--bg-card), var(--bg-surface));">
      <div class="settings-section-title">📦 Pre-Order Aktif</div>
      <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:16px;">
        <div style="flex:1;min-width:200px;">
          <div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:4px;">Tanggal PO Saat Ini</div>
          <div style="font-size:1.5rem;font-weight:800;color:var(--brand-primary);font-family:'Outfit',sans-serif;">
            📅 ${currentPODisplay}
          </div>
        </div>
        <span class="badge ${currentPO ? 'badge-open' : 'badge-closed'}" style="font-size:0.85rem;padding:8px 16px;">
          ${currentPO ? '🟢 Aktif' : '⚠️ Belum Ada PO'}
        </span>
      </div>

      <div style="background:var(--bg-main);border-radius:12px;padding:16px;border:1px solid var(--border-subtle);">
        <h4 style="margin:0 0 12px 0;font-size:0.95rem;color:var(--text-heading);">🔄 Selesaikan PO & Buat PO Baru</h4>
        <p style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:12px;">
          Pilih tanggal pengiriman untuk PO baru. Data pesanan PO lama tetap tersimpan di riwayat.
        </p>
        <div style="display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap;">
          <div class="form-group" style="margin:0;flex:1;min-width:180px;">
            <label class="form-label">Tanggal PO Baru</label>
            <input type="date" id="new-po-date-input" class="form-control">
          </div>
          <button type="button" id="create-new-po-btn" class="btn btn-primary" style="white-space:nowrap;">
            🚀 Buat PO Baru
          </button>
        </div>
      </div>
    </div>

    <div class="settings-section animate-fadeIn">
      <div class="settings-section-title">📅 Kuota & Jadwal</div>

      <div class="form-group">
        <label class="form-label">Kuota Mingguan (jumlah pesanan)</label>
        <input type="number" id="kuota-input" class="form-control" value="${s.kuota_mingguan || 250}" min="1" max="9999">
        <p class="form-hint">Jumlah maksimal pesanan yang diterima per minggu.</p>
      </div>

      <div class="form-group">
        <label class="form-label">Hari Pre-order Dibuka</label>
        <div class="toggle-group" id="hari-group">
          ${[0,1,2,3,4,5,6].map(d => `
            <button class="toggle-day ${hariDiizinkan.includes(d) ? 'active' : ''}"
              data-day="${d}">
              ${getDayName(d)}
            </button>
          `).join('')}
        </div>
        <p class="form-hint">PO dapat dibuka setiap hari, termasuk Sabtu.</p>
      </div>

      <button id="save-preorder-btn" class="btn btn-primary">💾 Simpan Perubahan</button>
    </div>

    <div class="settings-section animate-fadeIn">
      <div class="settings-section-title">🔛 Override Manual</div>
      <p style="font-size:0.85rem;color:var(--text-secondary);margin-bottom:16px;">
        Paksa buka/tutup pre-order di luar jadwal normal.
      </p>
      <div style="display:flex;gap:12px;flex-wrap:wrap;">
        <button class="btn btn-teal btn-sm" id="force-open-btn">🟢 Paksa Buka Sekarang</button>
        <button class="btn btn-danger btn-sm" id="force-close-btn">🔴 Paksa Tutup Sekarang</button>
        <button class="btn btn-secondary btn-sm" id="reset-override-btn">🔄 Kembali ke Jadwal Normal</button>
      </div>
    </div>

    <div class="settings-section animate-fadeIn">
      <div class="settings-section-title">📱 Nomor WhatsApp Admin</div>
      <div class="form-group">
        <input type="tel" id="wa-input" class="form-control" value="${s.whatsapp_admin || '085714243426'}" placeholder="08xxxxxxxxxx">
        <p class="form-hint">Nomor ini dipakai untuk tombol konfirmasi WhatsApp customer.</p>
      </div>
      <button id="save-wa-btn" class="btn btn-secondary btn-sm">Simpan Nomor WA</button>
    </div>
  `;
}

function setupPreorderHandlers(s, content) {
  // Hari toggle
  let selectedDays = [...new Set([...(s.hari_buka || [0,1,2,3,4,5]), 6])];

  content.querySelectorAll('.toggle-day:not(.disabled-day)').forEach(btn => {
    btn.addEventListener('click', () => {
      const day = parseInt(btn.dataset.day);
      if (selectedDays.includes(day)) {
        selectedDays = selectedDays.filter(d => d !== day);
      } else {
        selectedDays.push(day);
      }
      btn.classList.toggle('active', selectedDays.includes(day));
    });
  });

  // Create new PO
  const createPoBtn = content.querySelector('#create-new-po-btn');
  if (createPoBtn) {
    createPoBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      const newDateInput = content.querySelector('#new-po-date-input');
      const newDate = newDateInput ? newDateInput.value : '';

      if (!newDate) {
        showToast('Pilih tanggal PO baru terlebih dahulu', 'error');
        return;
      }

      const parts = newDate.split('-');
      const displayDate = parts[2] + '/' + parts[1] + '/' + parts[0];

      if (!confirm(`Selesaikan PO saat ini dan buat PO baru untuk tanggal ${displayDate}?`)) return;

      try {
        const btn = e.currentTarget;
        btn.disabled = true;
        btn.textContent = 'Memproses...';

        await settings.update({ tanggal_po: newDate, status_buka_manual: null });
        // Reset dashboard init flags so they pick up the new date
        window.dashboardInitialized = false;
        window.hasInitializedWeek = false;
        showToast(`PO baru berhasil dibuat untuk ${displayDate}!`, 'success');
        // Re-render settings page
        const layoutContent = content.closest('.admin-layout') ? content : content.parentElement;
        if (layoutContent) renderAdminSettings(layoutContent);
      } catch (err) {
        showToast('Gagal membuat PO baru: ' + err.message, 'error');
        const btn = e.currentTarget;
        btn.disabled = false;
        btn.textContent = '🚀 Buat PO Baru';
      }
    });
  }

  // Save kuota & jadwal
  document.getElementById('save-preorder-btn')?.addEventListener('click', async () => {
    const kuota = parseInt(document.getElementById('kuota-input').value);

    if (isNaN(kuota) || kuota < 1) { showToast('Kuota tidak valid', 'error'); return; }

    try {
      await settings.update({ kuota_mingguan: kuota, hari_buka: selectedDays });
      showToast('Pengaturan pre-order disimpan!', 'success');
    } catch (err) {
      showToast('Gagal menyimpan: ' + err.message, 'error');
    }
  });

  // Force open/close
  document.getElementById('force-open-btn')?.addEventListener('click', async () => {
    try {
      await settings.update({ status_buka_manual: true });
      showToast('Pre-order dipaksa BUKA!', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  });

  document.getElementById('force-close-btn')?.addEventListener('click', async () => {
    try {
      await settings.update({ status_buka_manual: false });
      showToast('Pre-order dipaksa TUTUP!', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  });

  document.getElementById('reset-override-btn')?.addEventListener('click', async () => {
    try {
      await settings.update({ status_buka_manual: null });
      showToast('Dikembalikan ke jadwal normal', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  });

  // WhatsApp
  document.getElementById('save-wa-btn')?.addEventListener('click', async () => {
    const wa = document.getElementById('wa-input').value.trim();
    try {
      await settings.update({ whatsapp_admin: wa });
      showToast('Nomor WA disimpan!', 'success');
    } catch (err) { showToast(err.message, 'error'); }
  });
}

// === PRODUCTS TAB ===
function renderProductsTab(productsData) {
  return `
    <div class="settings-section animate-fadeIn">
      <div class="settings-section-title">🛒 Kelola Produk</div>
      
      <div class="zone-item" style="flex-direction:column;align-items:stretch;gap:12px;background:var(--bg-card);border-color:var(--brand-primary);margin-bottom:24px;">
        <h4 style="margin:0;color:var(--brand-primary);">➕ Tambah Produk Baru</h4>
        <div class="form-group" style="margin:0;">
          <input type="text" id="new-product-nama" class="form-control" placeholder="Nama Produk">
        </div>
        <div class="form-group" style="margin:0;">
          <input type="number" id="new-product-harga" class="form-control" placeholder="Harga (Rp)">
        </div>
        <div class="form-group" style="margin:0;">
          <textarea id="new-product-desc" class="form-control" rows="2" placeholder="Deskripsi isi paket"></textarea>
        </div>
        <div class="form-group" style="margin:0;">
          <label class="form-label">Foto Produk</label>
          <input type="file" id="new-product-photo" class="form-control" accept="image/*" style="font-size:0.8rem;padding:6px;">
        </div>
        <button id="add-product-btn" class="btn btn-primary btn-sm">Tambah Produk</button>
      </div>

      <div class="divider"></div>
      
      <div id="product-edit-list" style="display:flex;flex-direction:column;gap:16px;">
        ${productsData.map(p => `
          <div class="zone-item" style="flex-direction:column;align-items:stretch;gap:12px;" data-product-id="${p.id}">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <h4 style="margin:0;">${p.nama}</h4>
              <label style="display:flex;align-items:center;gap:8px;font-size:0.82rem;color:var(--text-secondary);cursor:pointer;">
                <input type="checkbox" class="product-aktif" ${p.aktif ? 'checked' : ''} data-product-id="${p.id}">
                Aktif
              </label>
            </div>
            
            <div style="display:flex;gap:12px;align-items:flex-start;">
              <img src="${p.image_url || '/img/' + p.nama.toLowerCase().replace(/ /g, '-') + '.jpg'}" 
                   class="product-img-preview" data-product-id="${p.id}"
                   style="width:80px;height:80px;object-fit:cover;border-radius:8px;background:var(--bg-surface);"
                   onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>📦</text></svg>'">
              
              <div style="flex:1;">
                <input type="file" class="product-photo-input form-control" accept="image/*" data-product-id="${p.id}" style="font-size:0.8rem;padding:6px;">
                <button class="btn btn-secondary btn-sm upload-photo-btn" data-product-id="${p.id}" style="margin-top:8px;">Upload Foto</button>
              </div>
            </div>

            <div class="form-group" style="margin:0;">
              <input type="number" class="form-control product-harga" value="${p.harga}" placeholder="Harga" data-product-id="${p.id}">
              <p class="form-hint">Harga saat ini: ${formatRupiah(p.harga)}</p>
            </div>
            <div class="form-group" style="margin:0;">
              <textarea class="form-control product-desc" rows="2" placeholder="Deskripsi isi paket" data-product-id="${p.id}">${p.deskripsi || ''}</textarea>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-primary btn-sm save-product-btn" data-product-id="${p.id}">💾 Simpan Perubahan Data</button>
              <button class="btn btn-danger btn-sm delete-product-btn" data-product-id="${p.id}">🗑️ Hapus Produk</button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function setupProductHandlers(productsData, content) {
  // Add Product
  document.getElementById('add-product-btn')?.addEventListener('click', async () => {
    const nama = document.getElementById('new-product-nama').value.trim();
    const harga = parseInt(document.getElementById('new-product-harga').value);
    const deskripsi = document.getElementById('new-product-desc').value.trim();
    const photo = document.getElementById('new-product-photo').files[0];

    if (!nama || isNaN(harga)) { showToast('Nama dan Harga wajib diisi', 'error'); return; }

    try {
      const addButton = document.getElementById('add-product-btn');
      addButton.disabled = true;
      addButton.textContent = 'Memproses...';

      let image_url;
      if (photo) {
        const formData = new FormData();
        formData.append('image', photo);
        ({ image_url } = await products.uploadImage(formData));
      }

      await products.create({ nama, harga, deskripsi, image_url });
      showToast('Produk dan foto berhasil ditambahkan!', 'success');
      renderAdminSettings(content);
    } catch (err) {
      showToast('Gagal: ' + err.message, 'error');
      document.getElementById('add-product-btn').disabled = false;
      document.getElementById('add-product-btn').textContent = 'Tambah Produk';
    }
  });

  // Upload Photo
  content.querySelectorAll('.upload-photo-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.productId;
      const fileInput = content.querySelector(`.product-photo-input[data-product-id="${id}"]`);
      if (!fileInput.files[0]) {
        showToast('Pilih foto terlebih dahulu', 'warning');
        return;
      }
      
      btn.disabled = true;
      btn.textContent = 'Uploading...';
      
      const formData = new FormData();
      formData.append('image', fileInput.files[0]);
      
      try {
        const { image_url } = await products.uploadImage(formData);
        // Save image_url to product
        await products.update(id, { image_url });
        content.querySelector(`.product-img-preview[data-product-id="${id}"]`).src = image_url;
        showToast('Foto berhasil diupload!', 'success');
      } catch (err) {
        showToast('Gagal upload: ' + err.message, 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Upload Foto';
      }
    });
  });

  // Save Product Data
  content.querySelectorAll('.save-product-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.productId;
      const harga = parseInt(content.querySelector(`.product-harga[data-product-id="${id}"]`).value);
      const deskripsi = content.querySelector(`.product-desc[data-product-id="${id}"]`).value;
      const aktif = content.querySelector(`.product-aktif[data-product-id="${id}"]`).checked;

      if (isNaN(harga) || harga < 0) { showToast('Harga tidak valid', 'error'); return; }

      try {
        await products.update(id, { harga, deskripsi, aktif });
        showToast('Produk diperbarui!', 'success');
        content.querySelector(`.product-harga[data-product-id="${id}"]`).nextElementSibling.textContent = `Harga saat ini: ${formatRupiah(harga)}`;
      } catch (err) {
        showToast('Gagal: ' + err.message, 'error');
      }
    });
  });

  // Delete product
  content.querySelectorAll('.delete-product-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.productId;
      const item = content.querySelector(`.zone-item[data-product-id="${id}"]`);
      const nama = item.querySelector('h4').textContent;

      if (!confirm(`Hapus produk "${nama}"?`)) return;

      try {
        await products.delete(id);
        item.remove();
        showToast('Produk berhasil dihapus!', 'success');
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

// === ZONES TAB ===
function renderZonesTab(zonesData) {
  return `
    <div class="settings-section animate-fadeIn">
      <div class="settings-section-title">🚗 Titik COD & Ongkir</div>

      <div id="zone-list" style="margin-bottom:20px;">
        ${zonesData.map(z => renderZoneItem(z)).join('')}
      </div>

      <div class="divider"></div>
      <h4 style="margin-bottom:16px;">➕ Tambah Titik Baru</h4>
      <div style="display:flex;gap:12px;flex-wrap:wrap;">
        <div class="form-group" style="flex:1;min-width:160px;margin:0;">
          <input type="text" id="new-zone-nama" class="form-control" placeholder="Nama titik COD">
        </div>
        <div class="form-group" style="width:140px;margin:0;">
          <input type="number" id="new-zone-ongkir" class="form-control" placeholder="Ongkir (Rp)" value="5000">
        </div>
        <button id="add-zone-btn" class="btn btn-primary" style="align-self:flex-start;">Tambah</button>
      </div>
    </div>
  `;
}

function renderZoneItem(z) {
  return `
    <div class="zone-item" data-zone-id="${z.id}" style="opacity:${z.aktif ? 1 : 0.5};flex-direction:column;gap:8px;">
      <div style="display:flex;justify-content:space-between;align-items:center;width:100%;">
        <div>
          <div class="zone-name">${z.nama_titik}</div>
          <div style="font-size:0.75rem;color:var(--text-muted);">${z.aktif ? 'Aktif' : 'Nonaktif'}</div>
        </div>
        <div style="display:flex;align-items:center;gap:12px;">
          <span class="zone-price">${z.ongkir === 0 ? 'Gratis' : formatRupiah(z.ongkir)}</span>
          <div class="zone-actions">
            <button class="btn btn-secondary btn-sm toggle-edit-zone-btn" data-zone-id="${z.id}">Edit</button>
            <button class="btn btn-danger btn-sm delete-zone-btn" data-zone-id="${z.id}">
              ${z.aktif ? 'Nonaktif' : 'Aktif'}
            </button>
            <button class="btn btn-danger btn-sm remove-zone-btn" data-zone-id="${z.id}">🗑️ Hapus</button>
          </div>
        </div>
      </div>
      <div class="zone-edit-form" data-zone-id="${z.id}" style="display:none;width:100%;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <input type="text" class="form-control zone-edit-nama" value="${z.nama_titik}" placeholder="Nama titik" style="flex:1;min-width:140px;">
          <input type="number" class="form-control zone-edit-ongkir" value="${z.ongkir}" placeholder="Ongkir" style="width:120px;">
          <button class="btn btn-primary btn-sm save-zone-edit-btn" data-zone-id="${z.id}">Simpan</button>
          <button class="btn btn-secondary btn-sm cancel-zone-edit-btn" data-zone-id="${z.id}">Batal</button>
        </div>
      </div>
    </div>
  `;
}

function setupZoneHandlers(zonesData, content) {
  // Add zone
  document.getElementById('add-zone-btn')?.addEventListener('click', async () => {
    const nama = document.getElementById('new-zone-nama').value.trim();
    const ongkir = parseInt(document.getElementById('new-zone-ongkir').value) || 0;

    if (!nama) { showToast('Isi nama titik COD', 'error'); return; }

    try {
      const zone = await codZones.create({ nama_titik: nama, ongkir });
      document.getElementById('zone-list').insertAdjacentHTML('beforeend', renderZoneItem(zone));
      document.getElementById('new-zone-nama').value = '';
      document.getElementById('new-zone-ongkir').value = '5000';
      showToast('Titik COD ditambahkan!', 'success');
      setupZoneItemHandlers(content);
    } catch (err) { showToast(err.message, 'error'); }
  });

  setupZoneItemHandlers(content);
}

function setupZoneItemHandlers(content) {
  // Toggle inline edit form
  content.querySelectorAll('.toggle-edit-zone-btn').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.zoneId;
      const form = content.querySelector(`.zone-edit-form[data-zone-id="${id}"]`);
      if (form) form.style.display = form.style.display === 'none' ? 'block' : 'none';
    };
  });

  // Save zone edit
  content.querySelectorAll('.save-zone-edit-btn').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.zoneId;
      const item = content.querySelector(`.zone-item[data-zone-id="${id}"]`);
      const form = content.querySelector(`.zone-edit-form[data-zone-id="${id}"]`);
      const newNama = form.querySelector('.zone-edit-nama').value.trim();
      const newOngkir = parseInt(form.querySelector('.zone-edit-ongkir').value) || 0;

      if (!newNama) { showToast('Nama tidak boleh kosong', 'error'); return; }

      try {
        await codZones.update(id, { nama_titik: newNama, ongkir: newOngkir });
        item.querySelector('.zone-name').textContent = newNama;
        item.querySelector('.zone-price').textContent = newOngkir === 0 ? 'Gratis' : formatRupiah(newOngkir);
        form.style.display = 'none';
        showToast('Titik COD diperbarui!', 'success');
      } catch (err) { showToast(err.message, 'error'); }
    };
  });

  // Cancel zone edit
  content.querySelectorAll('.cancel-zone-edit-btn').forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.zoneId;
      const form = content.querySelector(`.zone-edit-form[data-zone-id="${id}"]`);
      if (form) form.style.display = 'none';
    };
  });

  // Toggle aktif/nonaktif zone
  content.querySelectorAll('.delete-zone-btn').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.zoneId;
      const item = content.querySelector(`.zone-item[data-zone-id="${id}"]`);
      const isCurrentlyActive = item.style.opacity !== '0.5';

      try {
        await codZones.update(id, { aktif: !isCurrentlyActive });
        item.style.opacity = isCurrentlyActive ? '0.5' : '1';
        item.querySelector('.zone-name + div').textContent = isCurrentlyActive ? 'Nonaktif' : 'Aktif';
        btn.textContent = isCurrentlyActive ? 'Aktif' : 'Nonaktif';
        showToast(`Titik COD ${isCurrentlyActive ? 'dinonaktifkan' : 'diaktifkan'}!`, 'success');
      } catch (err) { showToast(err.message, 'error'); }
    };
  });

  // Delete zone
  content.querySelectorAll('.remove-zone-btn').forEach(btn => {
    btn.onclick = async () => {
      const id = btn.dataset.zoneId;
      const item = content.querySelector(`.zone-item[data-zone-id="${id}"]`);
      const nama = item.querySelector('.zone-name').textContent;

      if (!confirm(`Hapus titik COD "${nama}"?`)) return;

      try {
        await codZones.delete(id);
        item.remove();
        showToast('Titik COD berhasil dihapus!', 'success');
      } catch (err) { showToast(err.message, 'error'); }
    };
  });
}
