/** Navigasi Liquid Glass: refraksi SVG (Chromium), specular, dan indikator pegas. */
import { h, reducedMotion } from '../utils.js';

const ICONS = {
  home: '<path d="M4 11.5 12 4l8 7.500M6.500 10v9h11v-9"/>',
  explore: '<circle cx="12" cy="12" r="8.500"/><path d="m15.500 8.500-2 5-5 2 2-5z"/>',
  schedule: '<rect x="4" y="5.500" width="16" height="14.500" rx="3"/><path d="M8 3.500v4M16 3.500v4M4 10.500h16"/>',
  search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4 4"/>',
  library: '<path d="M7 4h10a1 1 0 0 1 1 1v15l-6-3.800L6 20V5a1 1 0 0 1 1-1z"/>',
};
const ITEMS = [
  ['home', '#/', 'Home'], ['explore', '#/explore', 'Explore'], ['schedule', '#/schedule', 'Schedule'],
  ['search', '#/search', 'Search'], ['library', '#/library', 'Library'],
];

/** Peta perpindahan: netral di tengah, membelok di tepi seperti lensa cembung. */
function displacementMap(w, ht) {
  const c = document.createElement('canvas');
  c.width = w; c.height = ht;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, ht);
  const r = ht / 2;
  const bezel = Math.min(22, r);
  for (let y = 0; y < ht; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const cx = Math.max(r, Math.min(w - r, x));
      const dx = x - cx;
      const dy = y - r;
      const dist = Math.hypot(dx, dy) || 1;
      const t = Math.max(0, Math.min(1, (dist - (r - bezel)) / bezel));
      const k = t * t;
      const i = (y * w + x) * 4;
      img.data[i] = 128 - (dx / dist) * k * 127;
      img.data[i + 1] = 128 - (dy / dist) * k * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

export function createNavbar() {
  const nav = h(`<nav class="glassnav" aria-label="Navigasi utama">
    <svg class="glassnav__defs" aria-hidden="true"><filter id="liquid" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feImage result="map" preserveAspectRatio="none"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="38" xChannelSelector="R" yChannelSelector="G"/>
    </filter></svg>
    <div class="glassnav__glass"></div><div class="glassnav__shine"></div>
    <div class="glassnav__track"><span class="glassnav__drop"></span>
      ${ITEMS.map(([id, href, label]) => `<a class="glassnav__item" data-nav="${id}" href="${href}">
        <svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg><span>${label}</span></a>`).join('')}
    </div></nav>`);
  const drop = nav.querySelector('.glassnav__drop');
  const feImage = nav.querySelector('feImage');

  // backdrop-filter: url() hanya benar-benar dirender di Chromium.
  const chromium = !!navigator.userAgentData?.brands?.some((b) => b.brand === 'Chromium');

  let x = 0; let w = 0; let v = 0; let target = 0; let targetW = 0; let raf = 0; let placed = false;
  const paint = (stretch = 0) => {
    drop.style.width = `${w}px`;
    drop.style.transform = `translateX(${x}px) scale(${1 + stretch}, ${1 - stretch * 0.6})`;
  };
  const step = () => {
    v = (v + (target - x) * 0.16) * 0.72; // pegas teredam
    x += v;
    w += (targetW - w) * 0.25;
    paint(Math.min(Math.abs(v) / 90, 0.3));
    if (Math.abs(v) > 0.1 || Math.abs(target - x) > 0.3) raf = requestAnimationFrame(step);
    else { x = target; w = targetW; paint(); }
  };
  function move(animate = true) {
    const active = nav.querySelector('[aria-current="page"]');
    drop.hidden = !active;
    if (!active) return;
    target = active.offsetLeft;
    targetW = active.offsetWidth;
    cancelAnimationFrame(raf);
    if (!animate || !placed || reducedMotion()) { x = target; w = targetW; v = 0; paint(); placed = true; }
    else raf = requestAnimationFrame(step);
  }

  nav.setActive = (id) => {
    nav.querySelectorAll('.glassnav__item').forEach((a) => {
      if (a.dataset.nav === id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    move();
  };

  new ResizeObserver(() => {
    move(false);
    const { offsetWidth: nw, offsetHeight: nh } = nav;
    if (chromium && nw && nh) {
      feImage.setAttribute('href', displacementMap(nw, nh));
      feImage.setAttribute('width', nw);
      feImage.setAttribute('height', nh);
      nav.classList.add('has-refraction');
    }
  }).observe(nav);

  nav.addEventListener('pointermove', (e) => {
    const r = nav.getBoundingClientRect();
    nav.style.setProperty('--mx', `${e.clientX - r.left}px`);
    nav.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
  const press = (on) => nav.classList.toggle('is-pressed', on);
  nav.addEventListener('pointerdown', () => press(true));
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => nav.addEventListener(t, () => press(false)));
  return nav;
}
