import './styles/base.css';
import './styles/components.css';
import './styles/pages.css';
import { initRouter } from './router.js';

const app = document.getElementById('app');

// Bottom navigation for customer pages
function renderNavigation() {
  const hash = window.location.hash;
  const isAdmin = hash.startsWith('#/admin');

  if (isAdmin) return; // No bottom nav on admin

  const existingNav = document.getElementById('bottom-nav');
  if (existingNav) existingNav.remove();

  const nav = document.createElement('nav');
  nav.id = 'bottom-nav';
  nav.style.cssText = `
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    background: rgba(15, 31, 61, 0.95);
    backdrop-filter: blur(20px);
    border-top: 1px solid rgba(255,255,255,0.06);
    display: flex;
    justify-content: space-around;
    padding: 8px 0 max(8px, env(safe-area-inset-bottom));
    z-index: 100;
  `;

  const isHome = !hash || hash === '#/' || hash === '#';
  const isTestimonials = hash.startsWith('#/testimoni');
  const isTrack = hash.startsWith('#/lacak');
  const isGuide = hash.startsWith('#/panduan');

  nav.innerHTML = `
    <a href="#/" style="
      display:flex;flex-direction:column;align-items:center;gap:3px;
      color:${isHome ? 'var(--brand-primary)' : 'var(--text-muted)'};
      text-decoration:none;font-size:0.65rem;font-weight:600;padding:4px 20px;
      transition:color 0.2s;
    ">
      <span style="font-size:1.3rem;">${isHome ? '🏠' : '🏠'}</span>
      <span>Order</span>
    </a>
    <a href="#/testimoni" style="
      display:flex;flex-direction:column;align-items:center;gap:3px;
      color:${isTestimonials ? 'var(--brand-primary)' : 'var(--text-muted)'};
      text-decoration:none;font-size:0.65rem;font-weight:600;padding:4px 20px;
      transition:color 0.2s;
    ">
      <span style="font-size:1.3rem;">💬</span>
      <span>Testimoni</span>
    </a>
    <a href="#/lacak" style="
      display:flex;flex-direction:column;align-items:center;gap:3px;
      color:${isTrack ? 'var(--brand-primary)' : 'var(--text-muted)'};
      text-decoration:none;font-size:0.65rem;font-weight:600;padding:4px 20px;
      transition:color 0.2s;
    ">
      <span style="font-size:1.3rem;">🔍</span>
      <span>Lacak</span>
    </a>
    <a href="#/panduan" style="
      display:flex;flex-direction:column;align-items:center;gap:3px;
      color:${isGuide ? 'var(--brand-primary)' : 'var(--text-muted)'};
      text-decoration:none;font-size:0.65rem;font-weight:600;padding:4px 14px;
      transition:color 0.2s;
    ">
      <span style="font-size:1.3rem;">📖</span>
      <span>Panduan</span>
    </a>
  `;

  document.body.appendChild(nav);
}

// Init
initRouter(app);
renderNavigation();

window.addEventListener('hashchange', () => {
  renderNavigation();
});
