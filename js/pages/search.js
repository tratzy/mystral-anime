import { searchDonghua } from '../api.js';
import { searches } from '../storage.js';
import { debounce, esc, hashUrl } from '../utils.js';
import { pagedGrid } from '../components/paged-grid.js';
import { stateBox } from '../components/skeleton.js';

export default async function search(root, { query, signal }) {
  root.innerHTML = `<header class="page-head"><h1>Search</h1></header>
    <form class="searchbar" role="search">
      <input type="search" name="q" placeholder="Contoh: renegade immortal" autocomplete="off" aria-label="Cari donghua">
    </form><div data-history></div><div data-results></div>`;
  const form = root.querySelector('form');
  const input = form.elements.q;
  const results = root.querySelector('[data-results]');
  const historyBox = root.querySelector('[data-history]');
  let ctrl;
  let last = null;

  function drawHistory() {
    const list = searches.all();
    historyBox.innerHTML = !input.value && list.length ? `<div class="history-chips">
      <span>Pencarian terakhir</span>
      ${list.map((q) => `<button type="button" class="chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}
      <button type="button" class="link" data-clear>Hapus riwayat</button></div>` : '';
  }

  function run(value, save = false) {
    const q = value.trim();
    if (save && q.length >= 2) searches.add(q);
    if (q === last) return;
    last = q;
    ctrl?.abort(); // batalkan request pencarian lama
    ctrl = new AbortController();
    window.history.replaceState(null, '', hashUrl('/search', { q }));
    drawHistory();
    if (q.length < 2) {
      results.replaceChildren(stateBox('Cari donghua', 'Ketik minimal 2 huruf.'));
      return;
    }
    const { signal: s } = ctrl;
    results.replaceChildren(pagedGrid((p) => searchDonghua(q, p, { signal: s }),
      { signal: s, empty: `Tidak ada hasil untuk “${q}”.` }));
  }

  const live = debounce((v) => run(v), 450);
  input.addEventListener('input', () => { drawHistory(); live(input.value); });
  form.addEventListener('submit', (e) => { e.preventDefault(); live.cancel(); run(input.value, true); input.blur(); });
  results.addEventListener('click', (e) => { if (e.target.closest('.card')) searches.add(input.value); });
  historyBox.addEventListener('click', (e) => {
    if (e.target.closest('[data-clear]')) { searches.clear(); drawHistory(); return; }
    const chip = e.target.closest('[data-q]');
    if (chip) { input.value = chip.dataset.q; run(input.value, true); }
  });

  input.value = query.get('q') || '';
  run(input.value);
  if (matchMedia('(pointer: fine)').matches) input.focus();
  return () => { live.cancel(); ctrl?.abort(); };
}
