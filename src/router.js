import { renderCustomerPage } from './pages/customer/index.js';
import { renderTrackPage } from './pages/customer/track.js';
import { renderTestimonials } from './pages/customer/testimonials.js';
import { renderGuidePage } from './pages/customer/guide.js';
import { renderAdminPage } from './pages/admin/index.js';

const routes = {
  '/': renderCustomerPage,
  '/testimoni': renderTestimonials,
  '/panduan': renderGuidePage,
  '/lacak': renderTrackPage,
  '/admin': renderAdminPage,
};

export function initRouter(container) {
  function navigate() {
    const hash = window.location.hash.slice(1) || '/';
    // Parse path and query params
    const [path, queryStr] = hash.split('?');
    const params = {};
    if (queryStr) {
      queryStr.split('&').forEach(pair => {
        const [k, v] = pair.split('=');
        params[decodeURIComponent(k)] = decodeURIComponent(v || '');
      });
    }

    const handler = routes[path] || routes['/'];
    container.innerHTML = '';
    handler(container, params);
  }

  window.addEventListener('hashchange', navigate);
  navigate();
}
