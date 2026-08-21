// API wrapper — semua fetch() ke backend Express
const BASE_URL = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    credentials: 'include',
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan');
  return data;
}

// ========== AUTH ==========
export const auth = {
  login: (password) => request('/auth/login', { method: 'POST', body: { password } }),
  forgotPassword: (email) => request('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (token, password) => request('/auth/reset-password', { method: 'POST', body: { token, password } }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  check: () => request('/auth/check'),
};

// ========== SETTINGS ==========
export const settings = {
  get: () => request('/settings'),
  getStatus: () => request('/settings/status'),
  update: (data) => request('/settings', { method: 'PUT', body: data }),
};

// ========== PRODUCTS ==========
export const products = {
  getAll: () => request('/products'),
  create: (data) => request('/products', { method: 'POST', body: data }),
  update: (id, data) => request(`/products/${id}`, { method: 'PUT', body: data }),
  delete: (id) => request(`/products/${id}`, { method: 'DELETE' }),
  uploadImage: (formData) => {
    return fetch(`${BASE_URL}/products/upload`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
      // Jangan set Content-Type, biarkan browser set multipart/form-data boundary
    }).then(async res => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal upload');
      return data;
    });
  }
};

// ========== COD ZONES ==========
export const codZones = {
  getAll: () => request('/cod-zones'),
  getAllAdmin: () => request('/cod-zones/all'),
  create: (data) => request('/cod-zones', { method: 'POST', body: data }),
  update: (id, data) => request(`/cod-zones/${id}`, { method: 'PUT', body: data }),
  delete: (id) => request(`/cod-zones/${id}`, { method: 'DELETE' }),
};

// ========== TESTIMONIALS ==========
export const testimonials = {
  getAll: () => request('/testimonials'),
  getAllAdmin: () => request('/testimonials/all'),
  update: (id, data) => request(`/testimonials/${id}`, { method: 'PATCH', body: data }),
  delete: (id) => request(`/testimonials/${id}`, { method: 'DELETE' }),
  create: (formData) => fetch(`${BASE_URL}/testimonials`, {
    method: 'POST',
    body: formData,
  }).then(async res => {
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Gagal mengirim review');
    return data;
  }),
};

// ========== ORDERS ==========
export const orders = {
  getAll: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/orders${q ? '?' + q : ''}`);
  },
  getSummary: (minggu) => request(`/orders/summary${minggu ? '?minggu=' + minggu : ''}`),
  getRecap: (minggu, period = 'po') => request(`/orders/recap?period=${period}${minggu ? '&minggu=' + minggu : ''}`),
  getWeeks: () => request('/orders/weeks'),
  track: (kode) => request(`/orders/track/${encodeURIComponent(kode)}`),
  create: (data) => request('/orders', { method: 'POST', body: data }),
  updateStatus: (id, status) => request(`/orders/${id}/status`, { method: 'PATCH', body: { status } }),
  updatePaymentStatus: (id, payment_status) => request(`/orders/${id}/payment`, { method: 'PATCH', body: { payment_status } }),
};
