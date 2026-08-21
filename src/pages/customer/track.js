import { orders } from '../../api/index.js';
import { formatRupiah, formatDateTime, getStatusLabel } from '../../utils/format.js';

export async function renderTrackPage(container, params) {
  const initialKode = params?.kode || '';

  container.innerHTML = `
    <div class="customer-header" style="padding-bottom:0;">
      <h1 class="store-name">Adinda Seafood</h1>
      <p class="store-tagline" style="margin-bottom:0;">Lacak Status Pesanan</p>
    </div>

    <div class="container" style="padding-top:24px;padding-bottom:80px;">
      <div class="card animate-fadeIn" style="margin-bottom:24px;">
        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label">Kode Pesanan atau Nomor HP</label>
          <input
            type="text"
            id="track-input"
            class="form-control"
            placeholder="Contoh: AS-AB12C atau 08123456789"
            value="${initialKode}"
            style="font-family:'Outfit',monospace;font-size:1rem;font-weight:700;letter-spacing:0.05em;"
          >
        </div>
        <button id="track-btn" class="btn btn-primary btn-block">
          🔍 Lacak Pesanan
        </button>
      </div>

      <div id="track-result"></div>
    </div>
  `;

  const input = document.getElementById('track-input');
  const btn = document.getElementById('track-btn');
  const result = document.getElementById('track-result');

  btn.addEventListener('click', () => doTrack(input.value.trim(), result, btn));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') doTrack(input.value.trim(), result, btn);
  });

  if (initialKode) {
    doTrack(initialKode, result, btn);
  }
}

async function doTrack(kode, result, btn) {
  if (!kode) {
    result.innerHTML = `<div class="alert alert-warning">Masukkan kode pesanan atau nomor HP terlebih dahulu.</div>`;
    return;
  }

  btn.disabled = true;
  btn.classList.add('loading');
  btn.textContent = 'Mencari...';
  result.innerHTML = `<div class="loading-overlay"><div class="spinner"></div><span>Mencari pesanan...</span></div>`;

  try {
    const orderList = await orders.track(kode);
    renderResults(orderList, result);
  } catch (err) {
    result.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🔍</div>
        <h3>Pesanan Tidak Ditemukan</h3>
        <p style="font-size:0.85rem;">Pastikan kode pesanan atau nomor HP sudah benar.</p>
      </div>
    `;
  } finally {
    btn.disabled = false;
    btn.classList.remove('loading');
    btn.textContent = '🔍 Lacak Pesanan';
  }
}

function renderResults(orderList, result) {
  result.innerHTML = `
    <div class="animate-stagger" style="display:flex;flex-direction:column;gap:16px;">
      ${orderList.map(order => renderOrderCard(order)).join('')}
    </div>
  `;
}

const statusSteps = ['baru', 'diproses', 'dikirim', 'selesai'];
const statusInfo = {
  baru: { icon: '📋', label: 'Pesanan Diterima', desc: 'Pesananmu sudah masuk dan menunggu diproses.' },
  diproses: { icon: '👨‍🍳', label: 'Sedang Diproses', desc: 'Tim Adinda Seafood sedang mempersiapkan pesananmu.' },
  dikirim: { icon: '🚗', label: 'Dalam Pengiriman', desc: 'Pesananmu sedang dalam perjalanan ke titik COD.' },
  selesai: { icon: '✅', label: 'Selesai', desc: 'Pesanan sudah diterima. Terima kasih sudah order! 🎉' },
};

function renderOrderCard(order) {
  const currentStep = statusSteps.indexOf(order.status);

  return `
    <div class="card card-glass animate-fadeIn">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:20px;">
        <div>
          <div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:4px;">Kode Pesanan</div>
          <div style="font-family:'Outfit',monospace;font-size:1.3rem;font-weight:800;color:var(--brand-primary);letter-spacing:0.05em;">${order.kode_pesanan}</div>
        </div>
        <span class="badge badge-${order.status}">${getStatusLabel(order.status)}</span>
      </div>

      <div style="background:var(--bg-surface);border-radius:12px;padding:16px;margin-bottom:20px;">
        <div class="summary-row"><span>Penerima</span><span style="color:var(--text-primary);font-weight:600;">${order.nama_customer}</span></div>
        <div class="summary-row"><span>Paket</span><span style="color:var(--text-primary);">${order.product_nama}</span></div>
        <div class="summary-row"><span>Titik COD</span><span>${order.cod_zone_nama}</span></div>
        <div class="summary-row"><span>Ongkir</span><span>${order.ongkir === 0 ? 'Gratis' : formatRupiah(order.ongkir)}</span></div>
        <div class="summary-row total">
          <span>Total COD</span>
          <span class="price">${formatRupiah(order.total)}</span>
        </div>
      </div>

      <div style="margin-bottom:20px;">
        <div style="font-size:0.8rem;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:var(--text-muted);margin-bottom:16px;">Status Perjalanan</div>
        <div class="timeline">
          ${statusSteps.map((step, i) => {
            const info = statusInfo[step];
            const isCompleted = i < currentStep;
            const isActive = i === currentStep;
            return `
              <div class="timeline-item ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}">
                <div class="timeline-dot"></div>
                <div class="timeline-label">${info.icon} ${info.label}</div>
                ${isActive || isCompleted ? `<div class="timeline-time">${isActive ? info.desc : '✓ Selesai'}</div>` : ''}
              </div>
            `;
          }).join('')}
        </div>
      </div>

      ${order.catatan ? `
        <div class="alert alert-info" style="font-size:0.82rem;">
          📝 <span><strong>Catatan:</strong> ${order.catatan}</span>
        </div>
      ` : ''}

      <div style="font-size:0.75rem;color:var(--text-muted);margin-top:12px;text-align:right;">
        Dipesan ${formatDateTime(order.created_at)}
      </div>
    </div>
  `;
}
