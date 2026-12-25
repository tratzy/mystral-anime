import { getHome, getCompleted, getLatest, getAnimeDetail } from '../api.js';
import { history, bookmarks } from '../storage.js';
import { h, esc, reveal, titleFromSlug } from '../utils.js';
import { animeCard, posterImg, section, itemHref } from '../components/anime-card.js';
import { skeletonRow, errorState } from '../components/skeleton.js';
import { isEpisodeSlug } from '../adapter.js';

const MATCH = {
  featured: /banner|slider|featured|spotlight|hero/i,
  trending: /trend|hot/i,
  recommended: /recommend|rekomen/i,
  recent: /recent|added|new|baru|release/i,
  completed: /complete|selesai/i,
  latest: /latest|terbaru|update/i,
};

export default async function home(root, { signal }) {
  root.innerHTML = `<h1 class="sr-only">Mystral Anime</h1>
    <div data-slot="featured"><div class="hero sk"></div></div>
    ${['continue', 'trending', 'completed', 'latest', 'recommended', 'recent', 'more']
    .map((s) => `<div data-slot="${s}"></div>`).join('')}`;
  const slot = (n) => root.querySelector(`[data-slot="${n}"]`);
  const put = (name, title, items, more, opts) => {
    if (!items?.length) return slot(name).replaceChildren();
    const el = section(title, items.slice(0, 18).map((i, n) => animeCard(i, opts?.(i, n))).join(''), more);
    slot(name).replaceChildren(el);
    reveal(el);
  };

  put('continue', 'Lanjutkan Menonton', history.continueWatching(), '#/library', (e) => ({
    href: `#/watch/${encodeURIComponent(e.slug)}`,
    note: e.episodeLabel || '',
    progress: e.duration ? (e.time / e.duration) * 100 : 0,
  }));
  ['completed', 'latest'].forEach((s) => { slot(s).innerHTML = `<section class="section">${skeletonRow()}</section>`; });

  const [homeRes, popRes, latestRes] = await Promise.allSettled([
    getHome({ signal }), getCompleted(1, { signal }), getLatest(1, { signal }),
  ]);
  if (signal.aborted) return;

  const all = homeRes.status === 'fulfilled' ? homeRes.value : [];
  const used = new Set();
  const take = (kind) => {
    const s = all.find((x) => !used.has(x) && MATCH[kind].test(x.key));
    if (s) used.add(s);
    return s?.items;
  };
  const featured = take('featured');
  const trending = take('trending');
  const recommended = take('recommended');
  const homeCompleted = take('completed');
  const homeLatest = take('latest');
  const recent = take('recent');

  const completed = popRes.value?.items.length ? popRes.value.items : homeCompleted;
  const latest = latestRes.value?.items.length ? latestRes.value.items : homeLatest;

  put('trending', 'Trending Donghua', trending);
  put('completed', 'Donghua Tamat', completed, '#/explore?tab=completed');
  put('latest', 'Episode Terbaru', latest, '#/explore?tab=latest');
  put('recommended', 'Rekomendasi Untukmu', recommended);
  put('recent', 'Baru Ditambahkan', recent);

  const rest = all.filter((s) => !used.has(s)).map((s) =>
    section(titleFromSlug(String(s.key).replace(/[_\s]+/g, '-')), s.items.slice(0, 18).map((i) => animeCard(i)).join('')));
  slot('more').replaceChildren(...rest);
  rest.forEach(reveal);

  const hero = featured?.[0] || recommended?.[0] || completed?.[0] || all[0]?.items[0];
  if (!hero) {
    const failed = [homeRes, popRes, latestRes].find((r) => r.status === 'rejected');
    slot('featured').replaceChildren(errorState(failed?.reason || { name: 'ApiError', type: 'notfound' },
      () => { home(root, { signal }); }));
    return;
  }

  const saved = bookmarks.has(hero.slug);
  const el = h(`<article class="hero">
    <div class="hero__art">${posterImg(hero.poster, hero.title, true)}</div>
    <div class="hero__body">
      <h2>${esc(hero.title)}</h2>
      <p class="hero__syn">${esc(hero.synopsis)}</p>
      <p class="hero__meta">${esc([hero.type, hero.status, hero.episode && `Episode ${hero.episode}`].filter(Boolean).join(' • '))}</p>
      <div class="actions">
        <a class="btn" href="${esc(itemHref(hero))}">▶ Tonton</a>
        ${isEpisodeSlug(hero.slug) ? '' : `<button type="button" class="btn btn--ghost" aria-pressed="${saved}">${saved ? '✓ Tersimpan' : '+ My List'}</button>`}
      </div>
    </div></article>`);
  el.querySelector('button')?.addEventListener('click', (e) => {
    const on = bookmarks.toggle(hero);
    e.currentTarget.textContent = on ? '✓ Tersimpan' : '+ My List';
    e.currentTarget.setAttribute('aria-pressed', on);
  });
  slot('featured').replaceChildren(el);

  // Lengkapi sinopsis hero dari endpoint detail (opsional).
  if (!hero.synopsis && !isEpisodeSlug(hero.slug)) {
    getAnimeDetail(hero.slug, { signal })
      .then((d) => { el.querySelector('.hero__syn').textContent = d.synopsis; })
      .catch(() => {});
  }
}
