/** Skeleton loading serta tampilan kosong/error. */
import { h, esc } from '../utils.js';

const card = '<div class="card card--skeleton" aria-hidden="true"><div class="sk sk--poster"></div><div class="sk sk--line"></div><div class="sk sk--line short"></div></div>';
export const skeletonCards = (n = 12) => card.repeat(n);
export const skeletonRow = () => `<div class="rail">${skeletonCards(7)}</div>`;

const MESSAGES = {
  offline: ['Koneksi internet terputus', 'Periksa jaringan Anda lalu coba lagi.'],
  cors: ['API tidak dapat diakses', 'Server tidak terjangkau atau memblokir request dari situs ini (CORS). Hanya pemilik API yang bisa mengizinkan origin situs ini; JavaScript tidak bisa melewatinya.'],
  timeout: ['API terlalu lama merespons', 'Server tidak menjawab tepat waktu.'],
  limit: ['Batas request tercapai', 'Tunggu sebentar sebelum mencoba lagi.'],
  notfound: ['Data tidak ditemukan', 'Konten ini tidak tersedia di API.'],
  http: ['Server API bermasalah', 'API mengembalikan error.'],
  json: ['Response tidak valid', 'API tidak mengirim JSON yang bisa dibaca.'],
  api: ['Permintaan ditolak API', 'API melaporkan kegagalan.'],
  episode: ['Episode tidak tersedia', 'Detail episode ini tidak diberikan oleh API.'],
  stream: ['Server streaming gagal', 'API tidak memberikan URL video yang bisa diputar. Coba server lain atau muat ulang.'],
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
  return stateBox(title, body + extra, retry && { label: 'Coba lagi', run: retry });
}
