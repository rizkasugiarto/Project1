import { settings, products, codZones, orders } from '../../api/index.js';
import { formatRupiah, getQuotaPercent, showToast, getNextSaturdayDate, formatDate } from '../../utils/format.js';

let state = {
  status: null,
  adminWhatsapp: '085714243426',
  products: [],
  zones: [],
  selectedProduct: null,
  selectedZone: null,
  isSubmitting: false,
};

export async function renderCustomerPage(container) {
  container.innerHTML = `
    <div class="customer-header">
      <div class="store-logo-wrap">
        <div class="store-logo-circle">🦀</div>
      </div>
      <h1 class="store-name">Adinda Seafood</h1>
      <p class="store-tagline" id="store-tagline">Open PO untuk pengiriman ${getNextSaturdayDate()}</p>
      <div id="status-badge-wrap" class="skeleton" style="height:28px;width:140px;margin:0 auto;border-radius:999px;"></div>
    </div>

    <div class="container" style="padding-bottom:80px;">
      <div id="quota-section">
        <div class="skeleton" style="height:90px;border-radius:16px;margin-bottom:24px;"></div>
      </div>

      <div id="closed-section" style="display:none;"></div>

      <div id="products-section" style="margin-bottom:24px;">
        <div class="section-header">
          <span class="section-title">🛒 Pilih Paket</span>
        </div>
        <div id="product-list" class="animate-stagger" style="display:grid;grid-template-columns:repeat(auto-fit, minmax(280px, 1fr));gap:16px;">
          <div class="skeleton" style="height:260px;border-radius:16px;"></div>
          <div class="skeleton" style="height:260px;border-radius:16px;"></div>
        </div>
      </div>

      <div id="order-form-section" style="display:none;">
        <div class="section-header">
          <span class="section-title">📋 Data Pesanan</span>
        </div>
        <form id="order-form" class="card animate-fadeIn">
          <div class="form-group">
            <label class="form-label required">Nama Penerima</label>
            <input type="text" id="nama" class="form-control" placeholder="Nama lengkap" required>
          </div>
          <div class="form-group">
            <label class="form-label required">Nomor HP / WhatsApp</label>
            <input type="tel" id="nomor_hp" class="form-control" placeholder="08xxxxxxxxxx" required>
          </div>
          <div class="form-group">
            <label class="form-label required">Titik COD</label>
            <select id="cod_zone" class="form-control" required>
              <option value="">-- Pilih titik pengambilan --</option>
            </select>
            <div id="ongkir-display" class="ongkir-info" style="display:none;">
              <span class="label">🚗 Ongkir</span>
              <span class="value" id="ongkir-val">Rp 0</span>
            </div>
            <p class="form-hint">💡 Jika lokasi tidak ada di daftar, pilih titik terdekat atau ambil langsung.</p>
          </div>
          <div class="form-group">
            <label class="form-label required">Metode Pembayaran</label>
            <select id="payment_method" class="form-control" required>
              <option value="cod">Bayar di Tempat (COD)</option>
              <option value="transfer">Transfer Bank (Manual)</option>
            </select>
          </div>
          
          <div id="transfer-info" class="alert alert-info" style="display:none;margin-bottom:16px;text-align:left;">
            <p style="font-size:0.85rem;margin-bottom:8px;">Silakan transfer ke rekening berikut:</p>
            <p style="font-weight:700;margin-bottom:4px;color:var(--text-primary);">BCA - 1234567890</p>
            <p style="font-size:0.85rem;margin-bottom:8px;">a/n Adinda</p>
            <p style="font-size:0.8rem;color:var(--text-muted);">*Bukti transfer bisa dikirimkan ke WhatsApp admin setelah pesanan dibuat, atau pada hari Sabtu (hari pengiriman).</p>
          </div>

          <div class="form-group">
            <label class="form-label">Catatan (opsional)</label>
            <textarea id="catatan" class="form-control" placeholder="Contoh: tolong kabari 30 menit sebelum tiba..." rows="2"></textarea>
          </div>

          <p style="text-align:center;color:var(--text-secondary);margin-top:24px;font-size:0.9rem;">
        ⚠️ Pesanan sesuai menu. Tidak bisa request, mengganti, atau mengurangi bahan (termasuk bahan yang memicu alergi). Mohon baca deskripsi produk sebelum order.
      </p>

      <div class="divider"></div>

          <div class="order-summary" id="order-summary">
            <div class="summary-row">
              <span>Paket</span>
              <span id="summary-product">—</span>
            </div>
            <div class="summary-row">
              <span>Harga paket</span>
              <span id="summary-harga">—</span>
            </div>
            <div class="summary-row">
              <span>Ongkir</span>
              <span id="summary-ongkir">—</span>
            </div>
            <div class="summary-row total">
              <span>Total Bayar</span>
              <span class="price" id="summary-total">—</span>
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-block btn-lg" id="submit-btn">
            ✅ Pesan Sekarang
          </button>
          <p id="payment-hint" style="text-align:center;font-size:0.78rem;color:var(--text-muted);margin-top:12px;">
            Pembayaran dilakukan saat menerima pesanan (COD)
          </p>
        </form>
      </div>

      <div id="success-section" style="display:none;"></div>
    </div>
  `;

  await loadData(container);
}

async function loadData(container) {
  try {
    const [statusData, settingsData, productsData, zonesData] = await Promise.all([
      settings.getStatus(),
      settings.get(),
      products.getAll(),
      codZones.getAll(),
    ]);

    state.status = statusData;
    state.adminWhatsapp = settingsData.whatsapp_admin || '085714243426';
    state.products = productsData.filter(p => p.aktif);
    state.zones = zonesData;

    renderStatusBadge(statusData);
    renderQuotaBar(statusData);
    renderProducts(productsData.filter(p => p.aktif), statusData.isOpen);
    renderZoneOptions(zonesData);

    if (statusData.tanggal_po) {
      const tagline = document.getElementById('store-tagline');
      if (tagline) {
        tagline.textContent = `Open PO untuk pengiriman ${formatDate(statusData.tanggal_po)}`;
      }
    }

    if (statusData.isOpen) {
      document.getElementById('order-form-section').style.display = 'block';
      setupFormHandlers();
    } else {
      document.getElementById('closed-section').style.display = 'block';
      document.getElementById('closed-section').innerHTML = `
        <div class="closed-banner animate-fadeIn">
          <div class="icon">🚫</div>
          <h3>Pre-order Sedang Tutup</h3>
          <p>${statusData.reason || 'Pre-order belum dibuka.'}</p>
        </div>
      `;
    }
  } catch (err) {
    showToast('Gagal memuat data. Periksa koneksi server.', 'error');
    console.error(err);
  }
}

function getWhatsappUrl(message = '') {
  const digits = String(state.adminWhatsapp || '').replace(/\D/g, '').replace(/^0/, '62');
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

function renderStatusBadge(statusData) {
  const wrap = document.getElementById('status-badge-wrap');
  if (!wrap) return;
  const isOpen = statusData.isOpen;
  wrap.innerHTML = `
    <span class="badge ${isOpen ? 'badge-open' : 'badge-closed'}">
      ${isOpen ? '🟢 Pre-order Buka' : '🔴 Pre-order Tutup'}
    </span>
  `;
  wrap.className = '';
}

function renderQuotaBar(statusData) {
  const section = document.getElementById('quota-section');
  if (!section) return;

  if (!statusData.quota) {
    section.innerHTML = '';
    return;
  }

  const used = statusData.used || 0;
  const quota = statusData.quota;
  const remaining = statusData.remaining || 0;
  const percent = getQuotaPercent(used, quota);
  const isDanger = percent >= 80;

  section.innerHTML = `
    <div class="quota-bar-container animate-fadeIn">
      <div class="quota-header">
        <span class="quota-title">📊 Sisa Kuota Minggu Ini</span>
        <span class="quota-count"><span>${remaining}</span>/${quota}</span>
      </div>
      <div class="quota-track">
        <div class="quota-fill ${isDanger ? 'danger' : ''}" style="width:${percent}%"></div>
      </div>
      <div class="quota-remaining">
        <span class="dot" style="background:${isDanger ? 'var(--brand-primary)' : 'var(--brand-secondary)'}"></span>
        <span>${remaining} slot tersisa dari ${quota} kuota minggu ini</span>
      </div>
    </div>
  `;
}

function renderProducts(products, isOpen) {
  const list = document.getElementById('product-list');
  if (!list) return;

  if (products.length === 0) {
    list.innerHTML = `<div class="empty-state"><p>Tidak ada produk tersedia</p></div>`;
    return;
  }

  const imgMap = {
    'Paketan Kepiting': '/img/kepiting.jpg',
    'Paketan Baby Gurita': '/img/baby-gurita.jpg',
  };

  list.innerHTML = products.map((p, i) => `
    <div class="card card-product ${!isOpen ? 'opacity-50' : ''}"
         data-product-id="${p.id}"
         data-product-harga="${p.harga}"
         data-product-nama="${p.nama}"
         style="cursor:${isOpen ? 'pointer' : 'default'};">
      <div style="overflow:hidden;border-radius:12px;margin-bottom:16px;height:200px;background:var(--bg-surface);">
        <img
          src="${p.image_url || imgMap[p.nama] || ''}"
          alt="${p.nama}"
          class="product-img"
          style="width:100%;height:200px;object-fit:cover;border-radius:0;"
          onerror="this.parentElement.innerHTML='<div style=\\'height:200px;display:flex;align-items:center;justify-content:center;font-size:4rem;\\'>${i === 0 ? '🦀' : '🐙'}</div>'"
        >
      </div>
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px;">
        <h3 style="font-size:1.1rem;margin:0;">${p.nama}</h3>
        <span style="font-family:'Outfit',sans-serif;font-size:1.2rem;font-weight:800;color:var(--brand-primary);white-space:nowrap;margin-left:8px;">${formatRupiah(p.harga)}</span>
      </div>
      <p style="font-size:0.82rem;color:var(--text-muted);margin-bottom:8px;">🐟 ${p.deskripsi}</p>
      <p style="font-size:0.78rem;color:var(--brand-secondary);font-weight:700;margin-bottom:12px;">1 box isi 2.000 ml · 1 porsi untuk 1-2 orang</p>
      ${isOpen ? `
        <div class="product-select-indicator" style="height:3px;border-radius:99px;background:var(--border-subtle);transition:background 0.3s;"></div>
        <button class="btn btn-secondary btn-sm" style="margin-top:12px;width:100%;" onclick="selectProduct(${p.id})">
          Pilih Paket Ini
        </button>
      ` : ''}
    </div>
  `).join('');

  if (isOpen) {
    // Event delegation
    list.querySelectorAll('.card-product').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.tagName === 'BUTTON') return;
        const id = parseInt(card.dataset.productId);
        selectProductById(id);
      });
    });
    list.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const card = btn.closest('.card-product');
        selectProductById(parseInt(card.dataset.productId));
      });
    });
  }
}

function selectProductById(id) {
  const product = state.products.find(p => p.id === id);
  if (!product) return;
  state.selectedProduct = product;

  document.querySelectorAll('.card-product').forEach(c => {
    const isSelected = parseInt(c.dataset.productId) === id;
    c.classList.toggle('selected', isSelected);
    const bar = c.querySelector('.product-select-indicator');
    const btn = c.querySelector('button');
    if (bar) bar.style.background = isSelected ? 'var(--brand-primary)' : 'var(--border-subtle)';
    if (btn) {
      btn.textContent = isSelected ? '✓ Dipilih' : 'Pilih Paket Ini';
      btn.className = isSelected ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm';
      btn.style.width = '100%';
      btn.style.marginTop = '12px';
    }
  });

  // Scroll to form
  document.getElementById('order-form-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  updateSummary();
}

// Expose for onclick
window.selectProduct = selectProductById;

function renderZoneOptions(zones) {
  const select = document.getElementById('cod_zone');
  if (!select) return;

  select.innerHTML = `<option value="">-- Pilih titik pengambilan --</option>`;
  zones.forEach(z => {
    const opt = document.createElement('option');
    opt.value = z.id;
    opt.dataset.ongkir = z.ongkir;
    opt.dataset.nama = z.nama_titik;
    opt.textContent = `${z.nama_titik} ${z.ongkir > 0 ? '(+' + formatRupiah(z.ongkir) + ')' : '(Ambil Sendiri)'}`;
    select.appendChild(opt);
  });
}

function setupFormHandlers() {
  const zoneSelect = document.getElementById('cod_zone');
  zoneSelect?.addEventListener('change', (e) => {
    const opt = e.target.selectedOptions[0];
    if (opt && opt.value) {
      const ongkir = parseInt(opt.dataset.ongkir || 0);
      state.selectedZone = {
        id: parseInt(opt.value),
        nama: opt.dataset.nama,
        ongkir,
      };
      document.getElementById('ongkir-display').style.display = 'flex';
      document.getElementById('ongkir-val').textContent = ongkir === 0 ? 'Gratis' : formatRupiah(ongkir);
    } else {
      state.selectedZone = null;
      document.getElementById('ongkir-display').style.display = 'none';
    }
    updateSummary();
  });

  document.getElementById('payment_method')?.addEventListener('change', (e) => {
    const val = e.target.value;
    const info = document.getElementById('transfer-info');
    const hint = document.getElementById('payment-hint');
    if (val === 'transfer') {
      info.style.display = 'block';
      hint.textContent = 'Harap kirimkan bukti transfer ke WhatsApp Admin setelah pesanan masuk.';
    } else {
      info.style.display = 'none';
      hint.textContent = 'Pembayaran dilakukan saat menerima pesanan (COD)';
    }
  });

  document.getElementById('order-form')?.addEventListener('submit', handleSubmit);
}

function updateSummary() {
  const p = state.selectedProduct;
  const z = state.selectedZone;

  document.getElementById('summary-product').textContent = p ? p.nama : '—';
  document.getElementById('summary-harga').textContent = p ? formatRupiah(p.harga) : '—';
  document.getElementById('summary-ongkir').textContent = z ? (z.ongkir === 0 ? 'Gratis' : formatRupiah(z.ongkir)) : '—';

  if (p && z !== undefined && z !== null) {
    const total = p.harga + (z?.ongkir || 0);
    document.getElementById('summary-total').textContent = formatRupiah(total);
  } else {
    document.getElementById('summary-total').textContent = '—';
  }
}

async function handleSubmit(e) {
  e.preventDefault();
  if (state.isSubmitting) return;

  const nama = document.getElementById('nama').value.trim();
  const nomor_hp = document.getElementById('nomor_hp').value.trim();
  const cod_zone_id = parseInt(document.getElementById('cod_zone').value);
  const rawCatatan = document.getElementById('catatan').value.trim();
  const paymentMethod = document.getElementById('payment_method').value;

  const catatan = rawCatatan;

  if (!nama || !nomor_hp) {
    showToast('Lengkapi nama dan nomor HP', 'error');
    return;
  }
  if (!state.selectedProduct) {
    showToast('Pilih paket terlebih dahulu', 'error');
    return;
  }
  if (!cod_zone_id) {
    showToast('Pilih titik COD', 'error');
    return;
  }
  if (!/^0[0-9]{8,12}$/.test(nomor_hp)) {
    showToast('Nomor HP tidak valid (contoh: 081234567890)', 'error');
    return;
  }

  state.isSubmitting = true;
  const btn = document.getElementById('submit-btn');
  btn.classList.add('loading');
  btn.disabled = true;
  btn.textContent = 'Memproses pesanan...';

  try {
    const order = await orders.create({
      nama_customer: nama,
      nomor_hp,
      product_id: state.selectedProduct.id,
      cod_zone_id,
      catatan,
      payment_method: paymentMethod,
    });

    renderSuccess(order, paymentMethod);
  } catch (err) {
    showToast(err.message, 'error');
    btn.classList.remove('loading');
    btn.disabled = false;
    btn.textContent = '✅ Pesan Sekarang';
  } finally {
    state.isSubmitting = false;
  }
}

function renderSuccess(order, paymentMethod = 'cod') {
  const waMessage = `Halo Adinda Seafood! Saya sudah order dengan kode ${order.kode_pesanan}. Mohon konfirmasinya.`;

  document.getElementById('products-section').style.display = 'none';
  document.getElementById('order-form-section').style.display = 'none';
  document.getElementById('quota-section').style.display = 'none';
  document.getElementById('closed-section').style.display = 'none';

  const successSection = document.getElementById('success-section');
  successSection.style.display = 'block';
  successSection.innerHTML = `
    <div class="success-card animate-fadeIn" style="margin-top:32px;">
      <div class="success-icon">✅</div>
      <h2 style="margin-bottom:8px;">Pesanan Masuk!</h2>
      <p style="font-size:0.9rem;margin-bottom:16px;">Simpan kode pesanan ini untuk lacak status pesananmu.</p>
      <div class="order-code">${order.kode_pesanan}</div>

      <div style="background:var(--bg-surface);border-radius:12px;padding:16px;margin:20px 0;text-align:left;">
        <div class="summary-row">
          <span>Penerima</span><span style="color:var(--text-primary);font-weight:600;">${order.nama_customer}</span>
        </div>
        <div class="summary-row">
          <span>Paket</span><span style="color:var(--text-primary);">${order.product_nama}</span>
        </div>
        <div class="summary-row">
          <span>COD di</span><span style="color:var(--text-primary);">${order.cod_zone_nama}</span>
        </div>
        <div class="summary-row">
          <span>Ongkir</span><span>${order.ongkir === 0 ? 'Gratis' : formatRupiah(order.ongkir)}</span>
        </div>
        <div class="summary-row">
          <span>Metode Pembayaran</span><span>${paymentMethod === 'transfer' ? 'Transfer Bank' : 'COD'}</span>
        </div>
        <div class="summary-row total">
          <span>Total Bayar</span>
          <span class="price">${formatRupiah(order.total)}</span>
        </div>
        ${order.catatan ? `<div style="border-top:1px solid var(--border-subtle);margin-top:12px;padding-top:12px;font-size:0.85rem;"><strong>Catatan:</strong> ${order.catatan}</div>` : ''}
      </div>

      <div class="alert alert-info" style="margin-bottom:16px;text-align:left;">
        💡 <span>${
          paymentMethod === 'transfer' 
          ? 'Karena kamu memilih <strong>Transfer Bank</strong>, segera klik tombol di bawah untuk mengirim bukti transfer ke Admin (bisa juga ditransfer pada hari Sabtu saat pengiriman).' 
          : 'Pembayaran dilakukan saat menerima pesanan (<strong>COD</strong>). Admin akan menghubungi kamu saat pesanan siap diantar.'
        }</span>
      </div>

      <div style="display:flex;flex-direction:column;gap:10px;">
        <a href="${getWhatsappUrl(waMessage)}"
           target="_blank"
           class="btn btn-teal btn-block">
          💬 Konfirmasi via WhatsApp Admin
        </a>
        <button class="btn btn-secondary btn-block" onclick="window.location.hash='#/lacak?kode=${order.kode_pesanan}'">
          🔍 Lacak Pesanan
        </button>
        <button class="btn btn-secondary btn-block" onclick="window.location.reload()">
          ➕ Buat Pesanan Lain
        </button>
      </div>
    </div>
  `;

  successSection.scrollIntoView({ behavior: 'smooth' });
}
