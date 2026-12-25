/** Skeleton loading serta tampilan kosong/error. */
import { h, esc } from '../utils.js';

const card = '<div class="card card--skeleton" aria-hidden="true"><div class="sk sk--poster"></div><div class="sk sk--line"></div><div class="sk sk--line short"></div></div>';
export const skeletonCards = (n = 12) => card.repeat(n);
export const skeletonRow = () => `<div class="rail">${skeletonCards(7)}</div>`;

const MESSAGES = {
  offline: ['Koneksi internet terputus', 'Periksa jaringan Anda lalu coba lagi.'],
  nosource: ['Belum tersedia', 'Sumber katalog tidak menyediakan data ini.'],
  noplayer: ['Pemutar belum tersedia', 'Baru katalog yang tersambung; video belum bisa diputar.'],
  timeout: ['API terlalu lama merespons', 'Server tidak menjawab tepat waktu.'],
  http: ['Server API bermasalah', 'Katalog tidak bisa diambil.'],
  json: ['Response tidak valid', 'API tidak mengirim JSON yang bisa dibaca.'],
  stream: ['Server streaming gagal', 'Video tidak bisa diputar. Coba server lain atau muat ulang.'],
  unknown: ['Terjadi kesalahan', 'Halaman ini gagal ditampilkan.'],
};

export function stateBox(title, body, action) {
  const el = h(`<div class="state" role="status">
    <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="17"/><path d="M14 29c6-9 14 5 20-8"/></svg>
    <h3>${esc(title)}</h3><p>${esc(body)}</p></div>`);
  if (action) {
    const btn = h(`<button type="button" class="btn">${esc(action.label)}</button>`);
    btn.addEventListener('click', action.run);
    el.append(btn);
  }
  return el;
}

export function errorState(err, retry) {
  const type = err?.name === 'ApiError' ? err.type : 'unknown';
  const [title, body] = MESSAGES[type] || MESSAGES.unknown;
  const extra = err?.detail ? ` (${String(err.detail).slice(0, 140)})` : '';
  return stateBox(title, body + extra, retry && type !== 'nosource' && type !== 'noplayer' && { label: 'Coba lagi', run: retry });
}
