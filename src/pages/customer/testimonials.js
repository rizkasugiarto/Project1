import { testimonials as testimonialsApi } from '../../api/index.js';

const sampleTestimonials = [
  {
    name: 'Teh Rina',
    handle: '@rina_bogor',
    date: '2 hari lalu',
    image: '/img/kepiting.jpg',
    text: 'Kepitingnya fresh, bumbunya meresap banget. Porsi juga pas untuk makan bareng keluarga!',
  },
  {
    name: 'Deden',
    handle: '@deden.sadeng',
    date: '5 hari lalu',
    image: '/img/baby-gurita.jpg',
    text: 'Order gampang, admin fast response, dan paket datang sesuai jadwal. Bakal repeat order lagi.',
  },
  {
    name: 'Mey',
    handle: '@mey.cibedug',
    date: '1 minggu lalu',
    image: '/img/kepiting.jpg',
    text: 'Rasanya enak dan seafood-nya tidak amis. Recommended buat acara keluarga di rumah.',
  },
];

export async function renderTestimonials(container) {
  let testimonials = [];
  try {
    testimonials = await testimonialsApi.getAll();
  } catch (err) {
    console.error('Gagal memuat testimoni:', err);
  }

  const reviewList = [
    ...testimonials.map(item => ({
      name: item.nama,
      handle: 'Customer Adinda Seafood',
      date: new Date(item.created_at).toLocaleDateString('id-ID'),
      image: item.image_url,
      rating: item.rating,
      text: item.komentar,
    })),
    ...sampleTestimonials,
  ];

  container.innerHTML = `
    <div class="customer-header" style="padding-bottom:24px;">
      <div class="store-logo-wrap">
        <div class="store-logo-circle">🦀</div>
      </div>
      <h1 class="store-name">Testimoni Customer</h1>
      <p class="store-tagline">Cerita dari pelanggan Adinda Seafood</p>
    </div>

    <main class="container" style="padding-top:24px;padding-bottom:96px;">
      <form id="testimonial-form" class="card testimonial-form animate-fadeIn" enctype="multipart/form-data">
        <div class="section-header" style="margin-bottom:16px;">
          <span class="section-title">✍️ Tulis Review</span>
        </div>
        <div class="form-group">
          <label class="form-label required" for="testimonial-name">Nama</label>
          <input id="testimonial-name" name="nama" class="form-control" placeholder="Nama kamu" required maxlength="100">
        </div>
        <div class="form-group">
          <label class="form-label required" for="testimonial-comment">Komentar</label>
          <textarea id="testimonial-comment" name="komentar" class="form-control" rows="3" placeholder="Ceritakan pengalaman order kamu..." required maxlength="1000"></textarea>
        </div>
        <div class="testimonial-form-row">
          <div class="form-group" style="flex:1;">
            <label class="form-label" for="testimonial-rating">Rating</label>
            <select id="testimonial-rating" name="rating" class="form-control">
              <option value="5">★★★★★ Sangat puas</option>
              <option value="4">★★★★ Puas</option>
              <option value="3">★★★ Cukup</option>
              <option value="2">★★ Kurang</option>
              <option value="1">★ Tidak puas</option>
            </select>
          </div>
          <div class="form-group" style="flex:1;">
            <label class="form-label" for="testimonial-photo">Foto Pesanan</label>
            <input id="testimonial-photo" name="image" type="file" accept="image/*" class="form-control" style="font-size:0.8rem;padding:6px;">
          </div>
        </div>
        <button id="testimonial-submit" class="btn btn-primary btn-block" type="submit">Kirim Review</button>
      </form>

      <div class="section-header">
        <span class="section-title">💬 Kata Mereka</span>
        <span style="font-size:0.75rem;color:var(--text-muted);">Review pelanggan</span>
      </div>
      <div class="testimonial-feed">
        ${reviewList.map((testimonial, index) => `
          <article class="testimonial-card animate-fadeIn" style="animation-delay:${index * 80}ms;">
            <div class="testimonial-photo-wrap">
              <img src="${testimonial.image}" alt="Pesanan seafood dari ${testimonial.name}" class="testimonial-photo testimonial-photo-clickable">
            </div>
            <div class="testimonial-content">
              <div class="testimonial-author">
                <div class="testimonial-avatar">${testimonial.name.charAt(0)}</div>
                <div>
                  <strong>${testimonial.name}</strong>
                  <div class="testimonial-handle">${testimonial.handle} · ${testimonial.date}</div>
                </div>
              </div>
              <div class="testimonial-rating" aria-label="${testimonial.rating || 5} dari 5 bintang">${'★'.repeat(testimonial.rating || 5)}${'☆'.repeat(5 - (testimonial.rating || 5))}</div>
              <p class="testimonial-text">&quot;${escapeHtml(testimonial.text)}&quot;</p>
            </div>
          </article>
        `).join('')}
      </div>
    </main>
  `;

  container.querySelector('#testimonial-form')?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const button = form.querySelector('#testimonial-submit');
    button.disabled = true;
    button.textContent = 'Mengirim...';

    try {
      await testimonialsApi.create(new FormData(form));
      await renderTestimonials(container);
    } catch (err) {
      button.disabled = false;
      button.textContent = 'Kirim Review';
      alert(err.message);
    }
  });

  container.querySelectorAll('.testimonial-photo-clickable').forEach(image => {
    image.addEventListener('click', () => openPhotoViewer(image.src, image.alt));
  });
}

function openPhotoViewer(src, alt) {
  const viewer = document.createElement('div');
  viewer.className = 'photo-viewer';
  viewer.innerHTML = `
    <button class="photo-viewer-close" type="button" aria-label="Tutup foto">&times;</button>
    <img src="${src}" alt="${escapeHtml(alt)}" class="photo-viewer-image">
  `;

  const close = () => viewer.remove();
  viewer.addEventListener('click', event => {
    if (event.target === viewer || event.target.classList.contains('photo-viewer-close')) close();
  });
  document.body.appendChild(viewer);
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  }[character]));
}
