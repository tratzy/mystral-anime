import { getAnimeDetail } from '../api.js';
import { bookmarks, history } from '../storage.js';
import { esc, hashUrl } from '../utils.js';
import { posterImg } from '../components/anime-card.js';
import { errorState } from '../components/skeleton.js';
import { toast } from '../components/toast.js';

export default async function detail(root, ctx) {
  const { params: { slug }, signal } = ctx;
  root.innerHTML = '<div class="detail"><div class="sk sk--poster detail__poster"></div><div><div class="sk sk--title"></div><div class="sk sk--line"></div><div class="sk sk--line"></div><div class="sk sk--line short"></div></div></div>';
  let d;
  try {
    d = await getAnimeDetail(slug, { signal });
  } catch (err) {
    if (!signal.aborted) root.replaceChildren(errorState(err, () => detail(root, ctx)));
    return;
  }
  if (signal.aborted) return;
  document.title = `${d.title} — Mystral Anime`;

  const watched = history.all().filter((x) => x.seriesSlug === slug);
  const done = new Set(watched.map((x) => x.slug));
  const resume = watched[0] && d.episodes.find((e) => e.slug === watched[0].slug);
  const start = resume || d.episodes[0];
  const saved = bookmarks.has(slug);

  root.innerHTML = `
    <div class="backdrop">${posterImg(d.poster, '')}</div>
    <article class="detail">
      <div class="detail__poster">${posterImg(d.poster, d.title, true)}</div>
      <div class="detail__info">
        <h1>${esc(d.title)}</h1>
        <p class="hero__meta">${esc([d.type, d.status, d.rating && `★ ${d.rating}`].filter(Boolean).join(' • '))}</p>
        <div class="chips">${d.genres.map((g) => `<a class="chip" href="${esc(hashUrl('/explore', { genre: g.slug }))}">${esc(g.name)}</a>`).join('')}</div>
        <div class="actions">
          ${start ? `<a class="btn" href="#/watch/${encodeURIComponent(start.slug)}">▶ ${resume ? 'Lanjutkan' : 'Putar'} ${esc(start.label)}</a>` : ''}
          <button type="button" class="btn btn--ghost" data-save aria-pressed="${saved}">${saved ? '✓ Tersimpan' : '+ Bookmark'}</button>
        </div>
        ${d.synopsis ? `<p class="detail__syn">${esc(d.synopsis)}</p>` : ''}
        ${d.info.length ? `<dl class="facts">${d.info.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      </div>
    </article>
    <section class="section">
      <header class="section__head"><h2>Episode${d.episodes.length ? ` (${d.episodes.length})` : ''}</h2>
        ${d.episodes.length > 1 ? '<button type="button" class="link" data-sort>Balik urutan</button>' : ''}</header>
      ${d.episodes.length > 24 ? '<input class="input" type="search" data-find placeholder="Cari nomor episode" aria-label="Cari episode">' : ''}
      <div class="episodes"></div>
    </section>`;

  const list = root.querySelector('.episodes');
  let reversed = false;
  let filter = '';
  const draw = () => {
    let eps = d.episodes.filter((e) => e.label.toLowerCase().includes(filter));
    if (reversed) eps = eps.reverse();
    list.innerHTML = eps.map((e) => `<a class="episode ${done.has(e.slug) ? 'is-watched' : ''}" href="#/watch/${encodeURIComponent(e.slug)}">
      <strong>${esc(e.label)}</strong>${e.date ? `<small>${esc(e.date)}</small>` : ''}</a>`).join('')
      || '<p class="muted">Episode tidak tersedia.</p>';
  };
  draw();
  root.querySelector('[data-sort]')?.addEventListener('click', () => { reversed = !reversed; draw(); });
  root.querySelector('[data-find]')?.addEventListener('input', (e) => { filter = e.target.value.trim().toLowerCase(); draw(); });
  root.querySelector('[data-save]').addEventListener('click', (e) => {
    const on = bookmarks.toggle(d);
    e.currentTarget.textContent = on ? '✓ Tersimpan' : '+ Bookmark';
    e.currentTarget.setAttribute('aria-pressed', on);
    toast(on ? 'Ditambahkan ke My List' : 'Dihapus dari My List');
  });
  return () => { document.title = 'Mystral Anime'; };
}
