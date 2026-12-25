export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const qs = (sel, root = document) => root.querySelector(sel);

export function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export function debounce(fn, ms) {
  let t;
  const run = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  run.cancel = () => clearTimeout(t);
  return run;
}

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function hashUrl(path, params = {}) {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null));
  return `#${path}${q.size ? `?${q}` : ''}`;
}

export const titleFromSlug = (s = '') => s.split('-').filter(Boolean)
  .map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

export const formatTime = (s) => {
  s = Math.floor(s || 0);
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
};

/** Munculkan elemen secara halus saat masuk layar. */
let revealer;
export function reveal(el) {
  if (reducedMotion() || !('IntersectionObserver' in window)) return;
  revealer ||= new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-visible');
    revealer.unobserve(e.target);
  }), { rootMargin: '0px 0px -5% 0px' });
  el.classList.add('reveal');
  revealer.observe(el);
}

export function confirmDialog(message, okLabel = 'Hapus') {
  return new Promise((resolve) => {
    const d = h(`<dialog class="modal"><form method="dialog">
      <p>${esc(message)}</p>
      <div class="modal__actions">
        <button class="btn btn--ghost" value="no">Batal</button>
        <button class="btn" value="yes">${esc(okLabel)}</button>
      </div></form></dialog>`);
    d.addEventListener('close', () => { resolve(d.returnValue === 'yes'); d.remove(); });
    document.body.append(d);
    d.showModal();
  });
}

export const isEpisodeSlug = (slug) => /-(episode|ep)-\d+/i.test(String(slug || ''));
