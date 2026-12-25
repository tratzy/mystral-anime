/** Grid berhalaman: Load More + infinite scroll, tanpa memuat seluruh katalog. */
import { h } from '../utils.js';
import { animeCard } from './anime-card.js';
import { skeletonCards, errorState, stateBox } from './skeleton.js';

export function pagedGrid(fetchPage, { signal, rank = false, empty = 'Belum ada data.' } = {}) {
  const el = h(`<div class="paged">
    <div class="grid"></div><div class="paged__status"></div>
    <button type="button" class="btn paged__more" hidden>Muat lagi</button></div>`);
  const grid = el.querySelector('.grid');
  const status = el.querySelector('.paged__status');
  const more = el.querySelector('.paged__more');
  const seen = new Set();
  let page = 1;
  let busy = false;
  let done = false;
  let autoLoads = 0;
  let observer;

  async function load() {
    if (busy || done || signal?.aborted) return;
    busy = true;
    more.hidden = true;
    status.replaceChildren();
    grid.insertAdjacentHTML('beforeend', skeletonCards(page === 1 ? 12 : 6));
    grid.setAttribute('aria-busy', 'true');
    try {
      const { items, hasNext } = await fetchPage(page);
      if (signal?.aborted) return;
      grid.querySelectorAll('.card--skeleton').forEach((n) => n.remove());
      const fresh = items.filter((i) => !seen.has(i.slug) && seen.add(i.slug));
      grid.insertAdjacentHTML('beforeend', fresh.map((it, n) =>
        animeCard(it, rank ? { rank: it.rank || seen.size - fresh.length + n + 1 } : {})).join(''));
      // Halaman tanpa item baru = akhir daftar (mencegah loop request).
      done = hasNext === false || fresh.length === 0;
      if (!seen.size) status.replaceChildren(stateBox('Kosong', empty));
      page += 1;
      more.hidden = done;
    } catch (err) {
      if (signal?.aborted) return;
      grid.querySelectorAll('.card--skeleton').forEach((n) => n.remove());
      if (page > 1 && err.type === 'notfound') done = true;
      else {
        observer?.disconnect();
        status.replaceChildren(errorState(err, () => { load(); }));
      }
    } finally {
      busy = false;
      grid.removeAttribute('aria-busy');
    }
  }

  more.addEventListener('click', () => { autoLoads = 0; load(); });
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(([e]) => {
      // Maksimal 3 muat otomatis, setelah itu tunggu tombol.
      if (e.isIntersecting && page > 1 && !more.hidden && autoLoads < 3) { autoLoads += 1; load(); }
    }, { rootMargin: '300px' });
    observer.observe(more);
    signal?.addEventListener('abort', () => observer.disconnect());
  }
  load();
  return el;
}
