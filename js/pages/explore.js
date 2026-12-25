/** Explore: Katalog (filter + sort), Terbaru, Tamat, Genre. State disimpan di URL. */
import { getList, getLatest, getCompleted, getGenres } from '../api.js';
import { CONFIG } from '../../config.js';
import { esc, hashUrl } from '../utils.js';
import { pagedGrid } from '../components/paged-grid.js';
import { errorState, stateBox } from '../components/skeleton.js';
import { navigate } from '../router.js';

const TABS = [['all', 'Katalog'], ['latest', 'Terbaru'], ['completed', 'Tamat'], ['genres', 'Genre']];

export default async function explore(root, { query, signal }) {
  const tab = TABS.some(([id]) => id === query.get('tab')) ? query.get('tab') : 'all';
  const genre = query.get('genre') || '';
  const order = query.get('order') || '';

  root.innerHTML = `<header class="page-head"><h1>Explore</h1>
    <a class="searchlink" href="#/search">Cari judul donghua…</a></header>
    <div class="tabs">${TABS.map(([id, label]) =>
    `<a class="chip" href="${hashUrl('/explore', { tab: id === 'all' ? '' : id })}" ${id === tab ? 'aria-current="true"' : ''}>${label}</a>`).join('')}</div>
    <div data-body></div>`;
  const body = root.querySelector('[data-body]');

  if (tab === 'latest') return void body.append(pagedGrid((p) => getLatest(p, { signal }), { signal }));
  if (tab === 'completed') return void body.append(pagedGrid((p) => getCompleted(p, { signal }), { signal }));

  if (tab === 'genres') {
    body.innerHTML = '<div class="genres">' + '<span class="sk sk--chip"></span>'.repeat(14) + '</div>';
    try {
      const genres = await getGenres({ signal });
      if (signal.aborted) return;
      body.firstChild.innerHTML = genres.map((g) =>
        `<a class="genre-tile" href="${esc(hashUrl('/explore', { genre: g.slug }))}">${esc(g.name)}</a>`).join('');
      if (!genres.length) body.replaceChildren(stateBox('Kosong', 'API tidak mengirim daftar genre.'));
    } catch (err) {
      if (!signal.aborted) body.replaceChildren(errorState(err, () => explore(root, { query, signal })));
    }
    return;
  }

  body.innerHTML = `<div class="filters">
    <label>Genre<select name="genre"><option value="">Semua genre</option>
      ${genre ? `<option value="${esc(genre)}" selected>${esc(genre)}</option>` : ''}</select></label>
    <label>Urutkan<select name="order">${CONFIG.ORDER_OPTIONS.map((o) =>
    `<option value="${esc(o.value)}" ${o.value === order ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select></label>
  </div>`;
  const select = body.querySelector('[name="genre"]');
  body.querySelector('.filters').addEventListener('change', () => {
    navigate(hashUrl('/explore', { genre: select.value, order: body.querySelector('[name="order"]').value }));
  });
  body.append(pagedGrid((p) => getList(p, genre, order, { signal }),
    { signal, empty: 'Tidak ada donghua untuk filter ini.' }));

  getGenres({ signal }).then((genres) => {
    if (!genres.length) return;
    select.innerHTML = '<option value="">Semua genre</option>' + genres.map((g) =>
      `<option value="${esc(g.slug)}" ${g.slug === genre ? 'selected' : ''}>${esc(g.name)}</option>`).join('');
  }).catch(() => {});
}
