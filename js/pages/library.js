import { bookmarks, history } from '../storage.js';
import { confirmDialog, esc, formatTime, hashUrl } from '../utils.js';
import { animeCard } from '../components/anime-card.js';
import { stateBox } from '../components/skeleton.js';

const TABS = [['list', 'My List'], ['continue', 'Lanjutkan'], ['history', 'Riwayat']];

export default async function library(root, { query }) {
  const tab = TABS.some(([id]) => id === query.get('tab')) ? query.get('tab') : 'list';
  root.innerHTML = `<header class="page-head"><h1>Library</h1>
      <button type="button" class="link" data-clear>Hapus semua</button></header>
    <div class="tabs">${TABS.map(([id, label]) =>
    `<a class="chip" href="${hashUrl('/library', { tab: id })}" ${id === tab ? 'aria-current="true"' : ''}>${label}</a>`).join('')}</div>
    <div data-body></div>`;
  const body = root.querySelector('[data-body]');
  const clear = root.querySelector('[data-clear]');

  const wrap = (card, key) => `<div class="removable">${card}
    <button type="button" class="removable__btn" data-remove="${esc(key)}" aria-label="Hapus">×</button></div>`;

  function draw() {
    const items = tab === 'list' ? bookmarks.all() : tab === 'continue' ? history.continueWatching() : history.all();
    clear.hidden = !items.length || tab === 'continue';
    if (!items.length) {
      body.replaceChildren(stateBox('Masih kosong',
        tab === 'list' ? 'Simpan donghua dari halaman detail.' : 'Episode yang Anda buka akan muncul di sini.'));
      return;
    }
    body.innerHTML = `<div class="grid">${items.map((x) => {
      if (tab === 'list') return wrap(animeCard(x, { href: `#/anime/${encodeURIComponent(x.slug)}` }), x.slug);
      const note = [x.episodeLabel, x.time ? formatTime(x.time) : ''].filter(Boolean).join(' • ');
      return wrap(animeCard(x, {
        href: `#/watch/${encodeURIComponent(x.slug)}`,
        note,
        progress: x.duration ? (x.time / x.duration) * 100 : 0,
      }), tab === 'continue' ? (x.seriesSlug || x.slug) : x.slug);
    }).join('')}</div>`;
  }

  body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-remove]');
    if (!b) return;
    const key = b.dataset.remove;
    if (tab === 'list') bookmarks.remove(key);
    else if (tab === 'continue') history.removeSeries(key);
    else history.remove(key);
    draw();
  });
  clear.addEventListener('click', async () => {
    if (!(await confirmDialog(tab === 'list' ? 'Hapus seluruh My List?' : 'Hapus seluruh riwayat tontonan?'))) return;
    (tab === 'list' ? bookmarks : history).clear();
    draw();
  });
  draw();
}
