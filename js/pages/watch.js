/** Halaman tonton. <video> untuk file langsung, <iframe> untuk halaman embed. */
import { getEpisode, getEmbed, getAnimeDetail } from '../api.js';
import { history } from '../storage.js';
import { esc, h, formatTime } from '../utils.js';
import { errorState, stateBox } from '../components/skeleton.js';
import { navigate } from '../router.js';
import { toast } from '../components/toast.js';

const IFRAME_SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-presentation';
const VIDEO_FILE = /\.(mp4|webm|ogv|ogg|m3u8)(\?|#|$)/i;

export default async function watch(root, ctx) {
  const { params: { slug }, query, signal } = ctx;
  root.innerHTML = '<div class="watch"><div class="player"><div class="spinner" role="status" aria-label="Memuat episode"></div></div><div class="sk sk--title"></div></div>';

  let ep;
  try {
    ep = await getEpisode(slug, { signal });
  } catch (err) {
    if (!signal.aborted) root.replaceChildren(errorState(err, () => watch(root, ctx)));
    return undefined;
  }
  // Detail judul melengkapi poster, daftar episode, dan navigasi.
  const series = ep.seriesSlug ? await getAnimeDetail(ep.seriesSlug, { signal }).catch(() => null) : null;
  if (signal.aborted) return undefined;

  const episodes = series?.episodes.length ? series.episodes : ep.episodes;
  const index = episodes.findIndex((e) => e.slug === slug);
  const prev = ep.prev || (index > 0 ? episodes[index - 1].slug : '');
  const next = ep.next || (index >= 0 && index < episodes.length - 1 ? episodes[index + 1].slug : '');
  const label = episodes[index]?.label || '';
  const servers = ep.servers || [];
  let server = servers.find((s) => s.id === query.get('server'))?.id || servers[0]?.id || '';
  document.title = `${ep.title} — Mystral Anime`;

  const navButton = (target, text) => (target
    ? `<a class="btn btn--ghost" href="#/watch/${encodeURIComponent(target)}">${text}</a>`
    : `<span class="btn btn--ghost is-disabled" aria-disabled="true">${text}</span>`);

  root.innerHTML = `<div class="watch">
    <div class="watch__main">
      <div class="player"></div>
      <div class="watch__bar">
        <div class="servers" role="group" aria-label="Pilih server">
          ${servers.map((s) => `<button type="button" class="chip" data-server="${esc(s.id)}">${esc(s.label)}</button>`).join('')}
        </div>
        <button type="button" class="chip" data-reload>↻ Muat ulang</button>
        <button type="button" class="chip" data-full>⛶ Layar penuh</button>
      </div>
      <h1>${esc(ep.title)}</h1>
      ${ep.seriesSlug ? `<a class="link" href="#/anime/${encodeURIComponent(ep.seriesSlug)}">${esc(series?.title || 'Lihat detail judul')}</a>` : ''}
      <div class="actions">
        ${navButton(prev, '‹ Sebelumnya')}${navButton(next, 'Berikutnya ›')}
        <label class="toggle"><input type="checkbox" data-auto checked> Auto next</label>
      </div>
      <p class="muted" data-note></p>
    </div>
    ${episodes.length ? `<aside class="watch__list"><h2>Daftar Episode</h2><div class="episodes">
      ${episodes.map((e) => `<a class="episode" href="#/watch/${encodeURIComponent(e.slug)}" ${e.slug === slug ? 'aria-current="true"' : ''}><strong>${esc(e.label)}</strong></a>`).join('')}
    </div></aside>` : ''}
  </div>`;

  const player = root.querySelector('.player');
  const note = root.querySelector('[data-note]');
  const listEl = root.querySelector('.watch__list .episodes');
  const currentEl = listEl?.querySelector('[aria-current]');
  if (currentEl) listEl.scrollTop = currentEl.offsetTop - listEl.offsetTop - 60;

  const entry = {
    slug,
    seriesSlug: ep.seriesSlug,
    title: series?.title || ep.title,
    episodeLabel: label,
    poster: series?.poster || ep.poster,
  };
  let video = null;
  let loadCtrl;
  let lastSave = 0;

  const saveProgress = () => {
    if (video && video.currentTime > 0) {
      history.save({ ...entry, time: video.currentTime, duration: video.duration || 0 });
    }
  };

  const fail = (message) => {
    video = null;
    const box = stateBox('Server streaming gagal', message, { label: 'Muat ulang', run: () => load() });
    player.replaceChildren(box);
  };

  async function load() {
    saveProgress();
    video = null;
    loadCtrl?.abort();
    loadCtrl = new AbortController();
    const mine = loadCtrl.signal;
    player.innerHTML = '<div class="spinner" role="status" aria-label="Memuat video"></div>';
    note.textContent = '';
    root.querySelectorAll('[data-server]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.server === server));

    let url;
    try {
      url = await getEmbed(slug, server, { signal: mine });
    } catch (err) {
      if (!mine.aborted && !signal.aborted) player.replaceChildren(errorState(err, () => load()));
      return;
    }
    if (mine.aborted || signal.aborted) return;
    if (location.protocol === 'https:' && url.startsWith('http:')) {
      fail('Server ini memakai HTTP (tidak aman) sehingga diblokir browser. Pilih server lain.');
      return;
    }
    history.save(entry);

    if (VIDEO_FILE.test(url)) {
      video = h('<video controls playsinline preload="metadata"></video>');
      if (/\.m3u8/i.test(url) && !video.canPlayType('application/vnd.apple.mpegurl')) {
        fail('Stream HLS (.m3u8) tidak didukung browser ini tanpa library tambahan. Pilih server lain.');
        return;
      }
      const resumeAt = history.get(slug)?.time || 0;
      video.addEventListener('loadedmetadata', (e) => {
        const v = e.target;
        if (resumeAt > 5 && resumeAt < v.duration - 10) {
          v.currentTime = resumeAt;
          toast(`Melanjutkan dari ${formatTime(resumeAt)}`);
        }
      });
      video.addEventListener('timeupdate', () => {
        if (Date.now() - lastSave > 5000) { lastSave = Date.now(); saveProgress(); }
      });
      video.addEventListener('pause', saveProgress);
      video.addEventListener('waiting', () => player.classList.add('is-buffering'));
      video.addEventListener('playing', () => player.classList.remove('is-buffering'));
      video.addEventListener('error', () => fail('Video gagal dimuat. Coba server lain.'));
      video.addEventListener('ended', () => {
        saveProgress();
        if (next && root.querySelector('[data-auto]').checked) navigate(`#/watch/${encodeURIComponent(next)}`);
      });
      video.src = url;
      player.replaceChildren(video);
    } else {
      const frame = document.createElement('iframe');
      frame.title = ep.title;
      frame.setAttribute('sandbox', IFRAME_SANDBOX);
      frame.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      const spinner = h('<div class="spinner" role="status" aria-label="Memuat player"></div>');
      frame.addEventListener('load', () => spinner.remove());
      frame.src = url;
      player.replaceChildren(frame, spinner);
      note.textContent = 'Player eksternal: progres detik dan auto next tidak bisa dibaca dari iframe. Jika layar kosong, sumber mungkin menolak disematkan; coba server lain.';
    }
  }

  root.querySelector('.servers').addEventListener('click', (e) => {
    const b = e.target.closest('[data-server]');
    if (!b) return;
    server = b.dataset.server;
    load();
  });
  root.querySelector('[data-reload]').addEventListener('click', load);
  root.querySelector('[data-full]').addEventListener('click', () => {
    const target = video?.webkitEnterFullscreen && !player.requestFullscreen ? video : player;
    const request = target.requestFullscreen || target.webkitRequestFullscreen || target.webkitEnterFullscreen;
    if (request) Promise.resolve(request.call(target)).catch(() => toast('Layar penuh ditolak browser'));
    else toast('Gunakan tombol layar penuh di dalam player');
  });
  addEventListener('pagehide', saveProgress);
  load();

  return () => {
    saveProgress();
    loadCtrl?.abort();
    removeEventListener('pagehide', saveProgress);
    document.title = 'Mystral Anime';
  };
}
