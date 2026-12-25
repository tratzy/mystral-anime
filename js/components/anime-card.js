import { esc, h } from '../utils.js';
import { getImage } from '../api.js';
import { isEpisodeSlug } from '../adapter.js';

export function posterImg(url, title, eager = false) {
  const src = getImage(url) || 'assets/images/poster-fallback.svg';
  return `<img src="${esc(src)}" alt="${esc(title)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" data-poster>`;
}

export const itemHref = (it) => (isEpisodeSlug(it.slug)
  ? `#/watch/${encodeURIComponent(it.slug)}`
  : `#/anime/${encodeURIComponent(it.slug)}`);

export function animeCard(it, { rank, href, progress, note } = {}) {
  const badge = note ?? (it.episode ? (/^\d+(\.\d+)?$/.test(it.episode) ? `Ep ${it.episode}` : it.episode) : '');
  const meta = [it.type, it.status, it.rating && `★ ${it.rating}`].filter(Boolean).join(' • ');
  return `<a class="card" href="${esc(href || itemHref(it))}">
    <div class="card__poster">
      ${posterImg(it.poster, it.title)}
      ${rank ? `<span class="card__rank">${esc(rank)}</span>` : ''}
      ${badge ? `<span class="card__badge">${esc(badge)}</span>` : ''}
      ${progress ? `<span class="card__progress"><i style="width:${Math.min(100, progress)}%"></i></span>` : ''}
    </div>
    <h3 class="card__title">${esc(it.title)}</h3>
    ${meta ? `<p class="card__meta">${esc(meta)}</p>` : ''}
  </a>`;
}

export function section(title, html, moreHref) {
  return h(`<section class="section">
    <header class="section__head"><h2>${esc(title)}</h2>
      ${moreHref ? `<a class="link" href="${esc(moreHref)}">Lihat semua</a>` : ''}</header>
    <div class="rail">${html}</div></section>`);
}
