import { auth, orders, settings } from '../../api/index.js';
import { formatRupiah, formatDateTime, getStatusLabel, getCurrentWeekKey, formatWeekKey, showToast } from '../../utils/format.js';
import { renderAdminSettings } from './settings.js';
import { renderAdminGuidePage } from '../customer/guide.js';

let currentView = 'dashboard';
let currentWeek = getCurrentWeekKey();
let allWeeks = [];
let currentOrders = [];
let currentFilter = '';
let currentRecapPeriod = 'po';

export async function renderAdminPage(container, params = {}) {
  if (params.reset) {
    renderResetPassword(container, params.reset);
    return;
  }

  // Check auth
  try {
    const { isAdmin } = await auth.check();
    if (!isAdmin) {
      renderLogin(container);
      return;
    }
  } catch {
    renderLogin(container);
    return;
  }

  renderAdminLayout(container);
}

function renderLogin(container) {
  container.innerHTML = `
    <div class="login-page">
      <div class="login-card">
        <div class="login-icon">🔐</div>
        <h2 style="text-align:center;margin-bottom:6px;">Admin Adinda Seafood</h2>
        <p style="text-align:center;font-size:0.85rem;margin-bottom:28px;">Masukkan password untuk melanjutkan.</p>
        <form id="login-form">
          <div class="form-group">
            <label class="form-label">Password</label>
            <input type="password" id="password-input" class="form-control" placeholder="••••••••••" autofocus>
          </div>
          <div id="login-error" style="color:var(--status-closed);font-size:0.82rem;margin-bottom:12px;display:none;text-align:center;"></div>
          <button type="submit" class="btn btn-primary btn-block">Masuk</button>
        </form>
        <button type="button" id="forgot-password-btn" class="btn btn-secondary btn-block" style="margin-top:10px;">Lupa Password?</button>
        <form id="forgot-password-form" style="display:none;margin-top:16px;">
          <div class="form-group">
            <label class="form-label">Email Admin</label>
            <input type="email" id="admin-email-input" class="form-control" placeholder="email@contoh.com" required>
          </div>
          <button type="submit" class="btn btn-secondary btn-block">Kirim Link Reset</button>
          <div id="forgot-error" style="color:var(--status-closed);font-size:0.82rem;margin-top:10px;text-align:center;"></div>
        </form>
        <div style="text-align:center;margin-top:20px;">
          <a href="#/" style="font-size:0.8rem;color:var(--text-muted);">← Kembali ke halaman order</a>
        </div>
      </div>
    </div>
  `;

  document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = document.getElementById('password-input').value;
    const btn = e.target.querySelector('button');
    const errEl = document.getElementById('login-error');

    btn.disabled = true;
    btn.classList.add('loading');
    btn.textContent = 'Masuk...';
    errEl.style.display = 'none';

    try {
      await auth.login(password);
      renderAdminLayout(container);
    } catch (err) {
      errEl.textContent = err.message || 'Password salah';
      errEl.style.display = 'block';
      btn.disabled = false;
      btn.classList.remove('loading');
      btn.textContent = 'Masuk';
    }
  });

  document.getElementById('forgot-password-btn')?.addEventListener('click', () => {
    const form = document.getElementById('forgot-password-form');
    form.style.display = form.style.display === 'none' ? 'block' : 'none';
  });

  document.getElementById('forgot-password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const error = document.getElementById('forgot-error');
    try {
      await auth.forgotPassword(document.getElementById('admin-email-input').value.trim());
      error.style.color = 'var(--brand-secondary)';
      error.textContent = 'Link reset sudah dikirim. Cek inbox email kamu.';
    } catch (err) {
      error.style.color = 'var(--status-closed)';
      error.textContent = err.message;
    }
  });
}

function renderResetPassword(container, token) {
  container.innerHTML = `
    <div class="login-page">
      <div class="login-card">
        <div class="login-icon">🔑</div>
        <h2 style="text-align:center;margin-bottom:6px;">Password Baru</h2>
        <p style="text-align:center;font-size:0.85rem;margin-bottom:28px;">Buat password admin minimal 8 karakter.</p>
        <form id="reset-password-form">
          <div class="form-group">
            <label class="form-label">Password Baru</label>
            <input type="password" id="new-password-input" class="form-control" minlength="8" required>
          </div>
          <div class="form-group">
            <label class="form-label">Ulangi Password</label>
            <input type="password" id="confirm-password-input" class="form-control" minlength="8" required>
          </div>
          <div id="reset-error" style="color:var(--status-closed);font-size:0.82rem;margin-bottom:12px;text-align:center;"></div>
          <button type="submit" class="btn btn-primary btn-block">Simpan Password</button>
        </form>
      </div>
    </div>
  `;

  document.getElementById('reset-password-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = document.getElementById('new-password-input').value;
    const confirmation = document.getElementById('confirm-password-input').value;
    const error = document.getElementById('reset-error');
    if (password !== confirmation) {
      error.textContent = 'Konfirmasi password tidak sama';
      return;
    }
    try {
      await auth.resetPassword(token, password);
      container.innerHTML = `<div class="login-page"><div class="login-card"><h2>Password berhasil diubah</h2><a class="btn btn-primary btn-block" href="#/admin">Masuk ke Admin</a></div></div>`;
    } catch (err) {
      error.textContent = err.message;
    }
  });
}

function renderAdminLayout(container) {
  container.innerHTML = `
    <div class="admin-layout">
      <aside class="admin-sidebar" id="admin-sidebar">
        <div class="admin-sidebar-brand">
          <div style="font-size:1.5rem;margin-bottom:4px;">🦀</div>
          <div class="sidebar-logo-text">Adinda Seafood</div>
          <div class="sidebar-role">Dashboard Admin</div>
        </div>
        <nav class="sidebar-nav">
          <button class="sidebar-nav-item active" data-view="dashboard">
            <span class="icon">📊</span> Dashboard
          </button>
          <button class="sidebar-nav-item" data-view="orders">
            <span class="icon">📋</span> Pesanan & Rekapan
          </button>
          <button class="sidebar-nav-item" data-view="settings">
            <span class="icon">⚙️</span> Pengaturan
          </button>
          <button class="sidebar-nav-item" data-view="guide">
            <span class="icon">📖</span> Panduan
          </button>
        </nav>
        <div style="padding:16px 12px;border-top:1px solid var(--border-subtle);margin-top:auto;">
          <button id="logout-btn" class="sidebar-nav-item" style="color:var(--status-closed);width:100%;">
            <span class="icon">🚪</span> Keluar
          </button>
          <div style="margin-top:8px;">
            <a href="#/" style="font-size:0.75rem;color:var(--text-muted);padding:8px 12px;display:block;">
              ← Halaman Order
            </a>
          </div>
        </div>
      </aside>

      <main class="admin-content" id="admin-content">
        <div class="loading-overlay"><div class="spinner"></div><span>Memuat...</span></div>
      </main>
    </div>

    <button class="menu-toggle" id="menu-toggle" style="position:fixed;top:12px;left:12px;z-index:300;">☰</button>
    <div id="sidebar-overlay" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:199;" onclick="closeSidebar()"></div>
  `;

  // Nav handlers
  container.querySelectorAll('.sidebar-nav-item[data-view]').forEach(btn => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      switchView(view, container);
      closeSidebar();
    });
  });

  document.getElementById('logout-btn')?.addEventListener('click', async () => {
    await auth.logout();
    renderLogin(container);
  });

  document.getElementById('menu-toggle')?.addEventListener('click', () => {
    document.getElementById('admin-sidebar')?.classList.toggle('open');
    document.getElementById('sidebar-overlay').style.display = 'block';
  });

  window.closeSidebar = () => {
    document.getElementById('admin-sidebar')?.classList.remove('open');
    document.getElementById('sidebar-overlay').style.display = 'none';
  };

  switchView('dashboard', container);
}

function switchView(view, container) {
  currentView = view;
  container.querySelectorAll('.sidebar-nav-item[data-view]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });

  const content = document.getElementById('admin-content');
  if (view === 'dashboard') renderDashboard(content);
  else if (view === 'orders') renderOrders(content);
  else if (view === 'settings') renderAdminSettings(content);
  else if (view === 'guide') renderAdminGuidePage(content);
}

// ============ DASHBOARD ============
async function renderDashboard(content) {
  content.innerHTML = `<div class="loading-overlay"><div class="spinner"></div></div>`;

  try {
    const [settingsData, settingsFull] = await Promise.all([
      settings.getStatus(),
      settings.get(),
    ]);

    let weeks = await orders.getWeeks();

    // Inject active PO date into weeks list if not present (same logic as Orders)
    if (settingsFull.tanggal_po) {
      const activeDate = settingsFull.tanggal_po.split('T')[0];
      if (!weeks.includes(activeDate)) weeks.unshift(activeDate);
      // Auto-select the active PO date on first load
      if (!window.dashboardInitialized) {
        currentWeek = activeDate;
        window.dashboardInitialized = true;
      }
    }

    allWeeks = weeks;

    const summary = await orders.getSummary(currentWeek);
    const omzet = parseInt(summary.total_omzet || 0);
    const total = parseInt(summary.total_pesanan || 0);

    content.innerHTML = `
      <div class="admin-topbar">
        <h1 class="admin-page-title">Dashboard</h1>
        <div style="display:flex;align-items:center;gap:12px;">
          <span class="badge ${settingsData.isOpen ? 'badge-open' : 'badge-closed'}">
            ${settingsData.isOpen ? '🟢 Pre-order Buka' : '🔴 Pre-order Tutup'}
          </span>
        </div>
      </div>

      <div class="filter-bar">
        <select class="filter-select" id="week-select">
          <option value="${currentWeek}">${formatWeekKey(currentWeek)} (Ini)</option>
          ${weeks.filter(w => w !== currentWeek).map(w => `<option value="${w}">${formatWeekKey(w)}</option>`).join('')}
        </select>
      </div>

      <div class="stats-grid animate-stagger">
        <div class="stat-card accent-orange">
          <div class="stat-label">Total Pesanan</div>
          <div class="stat-value">${total}</div>
          <div class="stat-sub">minggu ini</div>
        </div>
        <div class="stat-card accent-teal">
          <div class="stat-label">Sisa Kuota</div>
          <div class="stat-value">${summary.sisa_slot}</div>
          <div class="stat-sub">dari ${summary.kuota} slot</div>
        </div>
        <div class="stat-card accent-green">
          <div class="stat-label">Estimasi Omzet</div>
          <div class="stat-value" style="font-size:1.3rem;">${formatRupiah(omzet)}</div>
          <div class="stat-sub">belum termasuk selesai</div>
        </div>
      </div>

      <div class="status-grid animate-stagger">
        ${[
          { label: 'Baru', val: summary.baru || 0, cls: 'badge-baru' },
          { label: 'Diproses', val: summary.diproses || 0, cls: 'badge-diproses' },
          { label: 'Dikirim', val: summary.dikirim || 0, cls: 'badge-dikirim' },
          { label: 'Selesai', val: summary.selesai || 0, cls: 'badge-selesai' },
        ].map(s => `
          <div class="stat-card" style="padding:16px;text-align:center;">
            <div class="stat-value" style="font-size:1.5rem;">${s.val}</div>
            <span class="badge ${s.cls}" style="margin-top:8px;">${s.label}</span>
          </div>
        `).join('')}
      </div>

      <div class="section-header">
        <span class="section-title">📋 Pesanan Terbaru</span>
        <button class="btn btn-secondary btn-sm" onclick="document.querySelector('[data-view=orders]').click()">Lihat Semua →</button>
      </div>

      <div id="recent-orders">
        <div class="loading-overlay"><div class="spinner"></div></div>
      </div>
    `;

    document.getElementById('week-select')?.addEventListener('change', async (e) => {
      currentWeek = e.target.value;
      renderDashboard(content);
    });

    // Load recent orders
    const recentOrders = await orders.getAll({ minggu: currentWeek });
    const recent = recentOrders.slice(0, 5);
    renderOrdersTable(document.getElementById('recent-orders'), recent);

  } catch (err) {
    content.innerHTML = `<div class="alert alert-warning">Gagal memuat dashboard: ${err.message}</div>`;
  }
}

// Removed renderRekapan() as it's merged with Orders

// ============ ORDERS ============
async function renderOrders(content) {
  content.innerHTML = `<div class="loading-overlay"><div class="spinner"></div></div>`;

  try {
    const settingsData = await settings.get();
    let weeks = await orders.getWeeks();
    
    // Inject active PO date into weeks list if not present
    if (settingsData.tanggal_po) {
      const activeDate = settingsData.tanggal_po.split('T')[0];
      if (!weeks.includes(activeDate)) weeks.unshift(activeDate);
      if (currentWeek === getCurrentWeekKey() && !window.hasInitializedWeek) {
        currentWeek = activeDate;
        window.hasInitializedWeek = true;
      }
    }
    
    allWeeks = weeks;
    const weekKey = currentWeek;
    const [ordersData, recapDataRaw] = await Promise.all([
      orders.getAll({ minggu: weekKey }),
      orders.getRecap(weekKey, currentRecapPeriod)
    ]);
    currentOrders = ordersData;

    content.innerHTML = `
      <div class="admin-topbar">
        <h1 class="admin-page-title">Pesanan</h1>
      </div>

      <div class="filter-bar">
        <select class="filter-select" id="orders-week-select">
          <option value="${weekKey}">${formatWeekKey(weekKey)} (Ini)</option>
          ${weeks.filter(w => w !== weekKey).map(w => `<option value="${w}">${formatWeekKey(w)}</option>`).join('')}
        </select>
        <select class="filter-select" id="orders-status-filter">
          <option value="">Semua Status</option>
          <option value="baru">Baru</option>
          <option value="diproses">Diproses</option>
          <option value="dikirim">Dikirim</option>
          <option value="selesai">Selesai</option>
        </select>
        <div style="display:flex;gap:8px;align-items:center;background:var(--bg-surface);padding:4px 8px;border-radius:8px;border:1px solid var(--border-subtle);">
          <select class="filter-select" id="batch-target-status" style="border:none;background:transparent;">
            <option value="diproses">Semua jadi Diproses</option>
            <option value="dikirim">Semua jadi Dikirim</option>
            <option value="selesai">Semua jadi Selesai</option>
          </select>
          <button class="btn btn-primary btn-sm" id="batch-process-btn">⚡ Terapkan</button>
        </div>
        <div class="batch-payment-control">
          <select class="filter-select" id="batch-target-payment">
            <option value="belum">Semua pembayaran Belum</option>
            <option value="selesai">Semua pembayaran Selesai</option>
          </select>
          <button class="btn btn-secondary btn-sm" id="batch-payment-btn">Terapkan Pembayaran</button>
        </div>
      </div>

      <div id="recap-summary-wrap"></div>
      <div id="zone-summary-wrap"></div>
      <div id="orders-table-wrap"></div>
    `;

    renderFilteredOrders(recapDataRaw);

    document.getElementById('orders-week-select')?.addEventListener('change', async (e) => {
      currentWeek = e.target.value;
      const [newOrders, newRecap] = await Promise.all([
        orders.getAll({ minggu: currentWeek }),
        orders.getRecap(currentWeek, currentRecapPeriod)
      ]);
      currentOrders = newOrders;
      renderFilteredOrders(newRecap);
    });

    document.getElementById('orders-status-filter')?.addEventListener('change', (e) => {
      currentFilter = e.target.value;
      renderFilteredOrders(); // Recap stays the same (no filter for recap by status usually, or we can filter it)
    });

    document.getElementById('batch-process-btn')?.addEventListener('click', async () => {
      const targetStatus = document.getElementById('batch-target-status').value;
      const targetLabel = getStatusLabel(targetStatus);
      
      const filtered = currentFilter ? currentOrders.filter(o => o.status === currentFilter) : currentOrders;
      const toUpdate = filtered.filter(o => o.status !== targetStatus);
      
      if (toUpdate.length === 0) { 
        showToast(`Tidak ada pesanan yang perlu diubah ke "${targetLabel}"`, 'info'); 
        return; 
      }
      
      if (!confirm(`Ubah status ${toUpdate.length} pesanan menjadi "${targetLabel}"?`)) return;

      for (const order of toUpdate) {
        await orders.updateStatus(order.id, targetStatus);
      }
      showToast(`${toUpdate.length} pesanan diubah menjadi ${targetLabel}!`, 'success');
      currentOrders = await orders.getAll({ minggu: currentWeek });
      renderFilteredOrders();
    });

    document.getElementById('batch-payment-btn')?.addEventListener('click', async () => {
      const targetPayment = document.getElementById('batch-target-payment').value;
      const targetLabel = targetPayment === 'selesai' ? 'Selesai' : 'Belum';
      const filtered = currentFilter ? currentOrders.filter(o => o.status === currentFilter) : currentOrders;
      const toUpdate = filtered.filter(o => (o.payment_status || 'belum') !== targetPayment);

      if (toUpdate.length === 0) {
        showToast(`Semua pembayaran sudah ${targetLabel}`, 'info');
        return;
      }
      if (!confirm(`Ubah ${toUpdate.length} pembayaran menjadi "${targetLabel}"?`)) return;

      for (const order of toUpdate) {
        await orders.updatePaymentStatus(order.id, targetPayment);
        order.payment_status = targetPayment;
      }
      showToast(`${toUpdate.length} status pembayaran diubah menjadi ${targetLabel}!`, 'success');
      renderFilteredOrders();
    });

  } catch (err) {
    content.innerHTML = `<div class="alert alert-warning">Gagal memuat pesanan: ${err.message}</div>`;
  }
}

let currentRecapDataRaw = [];
function renderFilteredOrders(recapDataRaw = null) {
  if (recapDataRaw) currentRecapDataRaw = recapDataRaw;

  const filtered = currentFilter
    ? currentOrders.filter(o => o.status === currentFilter)
    : currentOrders;
  
  renderRecapSummary(document.getElementById('recap-summary-wrap'), currentRecapDataRaw);
  renderZoneSummary(document.getElementById('zone-summary-wrap'), filtered);
  renderOrdersTable(document.getElementById('orders-table-wrap'), filtered);
}

function renderRecapSummary(wrap, recapData) {
  if (!wrap) return;

  if (!recapData || recapData.length === 0) {
    wrap.innerHTML = `
      <div style="background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:var(--radius-lg);padding:16px;margin-bottom:20px;">
        <h3 style="font-size:0.95rem;margin:0 0 12px 0;color:var(--text-heading);">📊 Rekapan Produk (Semua Status)</h3>
        <div style="margin-bottom: 16px;">
          <label style="font-size:0.85rem; margin-right:8px;">Pilih Periode:</label>
          <select id="recap-period-select" class="filter-select" style="padding:4px 8px;font-size:0.85rem;background:white;color:black;">
            <option value="po" ${currentRecapPeriod === 'po' ? 'selected' : ''}>Per PO (Saat Ini)</option>
            <option value="hari" ${currentRecapPeriod === 'hari' ? 'selected' : ''}>Hari Ini</option>
            <option value="minggu" ${currentRecapPeriod === 'minggu' ? 'selected' : ''}>Minggu Ini</option>
            <option value="bulan" ${currentRecapPeriod === 'bulan' ? 'selected' : ''}>Bulan Ini</option>
            <option value="tahun" ${currentRecapPeriod === 'tahun' ? 'selected' : ''}>Tahun Ini</option>
            <option value="semua" ${currentRecapPeriod === 'semua' ? 'selected' : ''}>Semua Waktu</option>
          </select>
        </div>
        <p style="color:var(--text-muted);font-size:0.9rem;margin:0;">Tidak ada data rekapan untuk periode yang dipilih.</p>
      </div>
    `;
    setupRecapPeriodListener(wrap);
    return;
  }

  const totalOmzet = recapData.reduce((sum, r) => sum + parseInt(r.total_omzet_produk), 0);
  const totalPesanan = recapData.reduce((sum, r) => sum + parseInt(r.jumlah_pesanan), 0);

  wrap.innerHTML = `
    <div style="background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:var(--radius-lg);padding:16px;margin-bottom:20px;">
      <h3 style="font-size:0.95rem;margin:0 0 12px 0;color:var(--text-heading);">📊 Rekapan Produk (Semua Status)</h3>
      <div style="margin-bottom: 16px;">
        <label style="font-size:0.85rem; margin-right:8px;">Pilih Periode:</label>
        <select id="recap-period-select" class="filter-select" style="padding:4px 8px;font-size:0.85rem;background:white;color:black;">
          <option value="po" ${currentRecapPeriod === 'po' ? 'selected' : ''}>Per PO (Saat Ini)</option>
          <option value="hari" ${currentRecapPeriod === 'hari' ? 'selected' : ''}>Hari Ini</option>
          <option value="minggu" ${currentRecapPeriod === 'minggu' ? 'selected' : ''}>Minggu Ini</option>
          <option value="bulan" ${currentRecapPeriod === 'bulan' ? 'selected' : ''}>Bulan Ini</option>
          <option value="tahun" ${currentRecapPeriod === 'tahun' ? 'selected' : ''}>Tahun Ini</option>
          <option value="semua" ${currentRecapPeriod === 'semua' ? 'selected' : ''}>Semua Waktu</option>
        </select>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:0.9rem;">
        <thead>
          <tr style="border-bottom:2px solid var(--border-subtle);text-align:left;">
            <th style="padding:8px 12px;color:var(--text-muted);font-weight:600;width:40px;">#</th>
            <th style="padding:8px 12px;color:var(--text-muted);font-weight:600;">Produk</th>
            <th style="padding:8px 12px;color:var(--text-muted);font-weight:600;text-align:center;">Jumlah</th>
            <th style="padding:8px 12px;color:var(--text-muted);font-weight:600;text-align:right;">Omzet (Rp)</th>
          </tr>
        </thead>
        <tbody>
          ${recapData.map((r, i) => `
            <tr>
              <td style="padding:8px 12px;border-bottom:1px solid var(--border-subtle);">${i + 1}</td>
              <td style="padding:8px 12px;border-bottom:1px solid var(--border-subtle);font-weight:600;">${r.nama}</td>
              <td style="padding:8px 12px;border-bottom:1px solid var(--border-subtle);text-align:center;font-weight:bold;font-size:1.1rem;">${r.jumlah_pesanan}</td>
              <td style="padding:8px 12px;border-bottom:1px solid var(--border-subtle);text-align:right;color:var(--brand-primary);font-weight:600;">${formatRupiah(r.total_omzet_produk)}</td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr style="background:var(--bg-surface);">
            <td colspan="2" style="padding:8px 12px;font-weight:700;">TOTAL</td>
            <td style="padding:8px 12px;text-align:center;font-weight:700;font-size:1.1rem;">${totalPesanan}</td>
            <td style="padding:8px 12px;text-align:right;font-weight:700;color:var(--brand-primary);font-size:1.1rem;">${formatRupiah(totalOmzet)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  `;
  setupRecapPeriodListener(wrap);
}

function setupRecapPeriodListener(wrap) {
  const select = wrap.querySelector('#recap-period-select');
  if (select) {
    select.addEventListener('change', async (e) => {
      currentRecapPeriod = e.target.value;
      select.disabled = true;
      try {
        const newRecap = await orders.getRecap(currentWeek, currentRecapPeriod);
        currentRecapDataRaw = newRecap;
        renderRecapSummary(wrap, currentRecapDataRaw);
      } catch (err) {
        showToast('Gagal memuat rekapan: ' + err.message, 'error');
        select.disabled = false;
      }
    });
  }
}

function renderZoneSummary(wrap, orderList) {
  if (!wrap) return;
  
  if (orderList.length === 0) {
    wrap.innerHTML = '';
    return;
  }

  const zoneOrders = {};
  orderList.forEach(o => {
    if (!zoneOrders[o.cod_zone_nama]) zoneOrders[o.cod_zone_nama] = [];
    zoneOrders[o.cod_zone_nama].push(o);
  });

  const sortedZones = Object.entries(zoneOrders).sort((a, b) => b[1].length - a[1].length);

  wrap.innerHTML = `
    <div style="background:var(--bg-card);border:1px solid var(--border-subtle);border-radius:var(--radius-lg);padding:16px;margin-bottom:20px;">
      <h3 style="font-size:0.95rem;margin-bottom:12px;color:var(--text-heading);">📍 Rekap Pengiriman per Titik COD</h3>
      <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(200px, 1fr));gap:12px;">
        ${sortedZones.map(([zone, zoneOrderList], index) => `
          <div class="zone-summary-item" data-zone-summary="${index}" style="background:var(--bg-surface);padding:8px 12px;border-radius:var(--radius-md);border:1px solid var(--border-subtle);cursor:pointer;">
            <div style="display:flex;justify-content:space-between;">
              <span style="font-size:0.85rem;color:var(--text-secondary);">${zone}</span>
              <span style="font-weight:700;color:var(--brand-primary);">${zoneOrderList.length}</span>
            </div>
            <div class="zone-customer-list" style="display:none;margin-top:8px;padding-top:8px;border-top:1px solid var(--border-subtle);">
              ${zoneOrderList.map(o => `<div style="font-size:0.78rem;color:var(--text-secondary);padding:3px 0;">${o.nama_customer} <span style="color:var(--text-muted);">(${o.kode_pesanan})</span></div>`).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  wrap.querySelectorAll('.zone-summary-item').forEach(item => {
    item.addEventListener('click', () => {
      const list = item.querySelector('.zone-customer-list');
      list.style.display = list.style.display === 'none' ? 'block' : 'none';
    });
  });
}

function renderOrdersTable(wrap, orderList) {
  if (!wrap) return;

  if (orderList.length === 0) {
    wrap.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📭</div>
        <h3>Belum ada pesanan</h3>
        <p>Pesanan minggu ini akan muncul di sini.</p>
      </div>
    `;
    return;
  }

  wrap.innerHTML = `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Kode</th>
            <th>Nama</th>
            <th>Paket</th>
            <th>Titik COD</th>
            <th>Ongkir</th>
            <th>Total</th>
            <th>Status</th>
            <th>Metode Bayar</th>
            <th>Status Bayar</th>
            <th>Catatan</th>
            <th>Waktu</th>
          </tr>
        </thead>
        <tbody>
          ${orderList.map((o, i) => `
            <tr>
              <td style="color:var(--text-muted);">${i + 1}</td>
              <td style="font-family:'Outfit',monospace;font-weight:700;color:var(--brand-primary);font-size:0.82rem;">${o.kode_pesanan}</td>
              <td>
                <div class="td-name">${o.nama_customer}</div>
                <a href="${getCustomerWhatsappUrl(o)}" target="_blank" rel="noopener"
                   style="font-size:0.75rem;color:var(--brand-secondary);text-decoration:underline;">
                  ${o.nomor_hp}
                </a>
              </td>
              <td style="font-size:0.82rem;">${o.product_nama}</td>
              <td style="font-size:0.82rem;max-width:140px;">${o.cod_zone_nama}</td>
              <td>${o.ongkir === 0 ? '<span style="color:var(--text-muted);">Gratis</span>' : formatRupiah(o.ongkir)}</td>
              <td style="font-weight:700;color:var(--text-primary);">${formatRupiah(o.total)}</td>
              <td>
                <select class="status-select ${o.status}" data-order-id="${o.id}" onchange="updateStatus(this)">
                  <option value="baru" ${o.status === 'baru' ? 'selected' : ''}>Baru</option>
                  <option value="diproses" ${o.status === 'diproses' ? 'selected' : ''}>Diproses</option>
                  <option value="dikirim" ${o.status === 'dikirim' ? 'selected' : ''}>Dikirim</option>
                  <option value="selesai" ${o.status === 'selesai' ? 'selected' : ''}>Selesai</option>
                </select>
              </td>
              <td style="font-size:0.8rem;">${o.payment_method === 'transfer' ? 'Transfer' : 'COD'}</td>
              <td>
                <select class="status-select ${o.payment_status === 'selesai' ? 'selesai' : 'baru'}" data-order-id="${o.id}" onchange="updatePaymentStatus(this)">
                  <option value="belum" ${o.payment_status !== 'selesai' ? 'selected' : ''}>Belum</option>
                  <option value="selesai" ${o.payment_status === 'selesai' ? 'selected' : ''}>Selesai</option>
                </select>
              </td>
              <td style="font-size:0.78rem;max-width:180px;color:var(--text-secondary);">${o.catatan || '—'}</td>
              <td style="font-size:0.75rem;color:var(--text-muted);white-space:nowrap;">${formatDateTime(o.created_at)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function getCustomerWhatsappUrl(order) {
  const phone = String(order.nomor_hp || '').replace(/\D/g, '').replace(/^0/, '62');
  const message = `Halo ${order.nama_customer}, ini Admin Adinda Seafood terkait pesanan ${order.kode_pesanan}.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

// Global function for status change
window.updateStatus = async function(select) {
  const id = select.dataset.orderId;
  const newStatus = select.value;
  const oldStatus = select.className.replace('status-select ', '').trim();

  try {
    await orders.updateStatus(id, newStatus);
    select.className = `status-select ${newStatus}`;

    // Update local data
    const order = currentOrders.find(o => o.id == id);
    if (order) order.status = newStatus;

    showToast(`Status diubah ke "${getStatusLabel(newStatus)}"`, 'success');
  } catch (err) {
    showToast('Gagal ubah status: ' + err.message, 'error');
    select.value = oldStatus;
  }
};

window.updatePaymentStatus = async function(select) {
  const id = select.dataset.orderId;
  try {
    await orders.updatePaymentStatus(id, select.value);
    showToast('Status pembayaran diperbarui!', 'success');
  } catch (err) {
    showToast('Gagal memperbarui pembayaran: ' + err.message, 'error');
  }
};
