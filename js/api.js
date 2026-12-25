/** Klien katalog untuk anime1v-api (https://github.com/FxxMorgan/anime1v-api), provider AnimeAV1. */

// Alamat API. Path relatif berarti API harus dilayani di origin yang sama dengan situs.
const API_BASE = '/api/v1/anime';
const SOURCE = 'https://animeav1.com/media/';
const TIMEOUT_MS = 20000;

// anime1v-api tidak punya endpoint daftar genre.
const GENRES = [['accion', 'Aksi'], ['aventura', 'Petualangan'], ['comedia', 'Komedi'], ['drama', 'Drama'],
  ['fantasia', 'Fantasi'], ['romance', 'Romantis'], ['artes-marciales', 'Bela Diri']];

export class ApiError extends Error {
  constructor(type, detail = '') { super(detail || type); this.name = 'ApiError'; this.type = type; this.detail = detail; }
}

async function request(path, params, signal) {
  if (!navigator.onLine) throw new ApiError('offline');
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  let res;
  try {
    res = await fetch(`${API_BASE}/${path}?${new URLSearchParams(params)}`,
      { signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw new ApiError(timeout.aborted ? 'timeout' : 'http');
  }
  const json = await res.json().catch(() => { throw new ApiError('json'); });
  if (!res.ok || !json.success) throw new ApiError('http', json.message);
  return json.data;
}

// Hasil pencarian mencampur beberapa provider; hanya AnimeAV1 yang punya halaman detail di sini.
const items = (xs = []) => xs.filter((x) => x.url?.startsWith(SOURCE)).map((x) => ({
  slug: x.url.slice(SOURCE.length), title: x.title, poster: x.image || '', type: x.type || '',
  episode: '', status: '', rating: '', synopsis: '', seriesSlug: '', rank: '',
}));

async function catalog(page, genre, signal) {
  const data = await request('catalog', { page, ...(genre && { genre }) }, signal);
  return { items: items(data.results), hasNext: Boolean(data.hasMore) };
}

export const getLatest = (page = 1, o = {}) => catalog(page, '', o.signal);
export const getList = (page = 1, genre = '', order = '', o = {}) => catalog(page, genre, o.signal);
export const getHome = async (o = {}) => [{ key: 'latest', items: (await catalog(1, '', o.signal)).items }];
export const searchDonghua = async (q, page = 1, o = {}) => ({
  items: items((await request('search', { q }, o.signal)).results), hasNext: false,
});
export const getGenres = async () => GENRES.map(([slug, name]) => ({ slug, name }));

export async function getAnimeDetail(slug, o = {}) {
  const d = await request('info', { url: SOURCE + slug }, o.signal);
  return {
    slug, title: d.title, poster: d.image || '', type: d.type || '', status: d.endDate ? 'Tamat' : '',
    rating: d.score ? String(d.score) : '', synopsis: (d.description || '').trim(),
    genres: (d.genres || []).map((g) => ({ name: g.name, slug: g.slug })),
    episodes: (d.episodes || []).map((e) => ({
      slug: `${slug}-episode-${e.number}`, number: e.number, label: `Episode ${e.number}`, date: '',
    })),
    info: [['Japanese', d.titleJapanese], ['Mulai', d.startDate], ['Selesai', d.endDate]].filter(([, v]) => v),
  };
}

const unavailable = (type) => async () => { throw new ApiError(type); };
export const getCompleted = unavailable('nosource');
export const getSchedule = unavailable('nosource');
export const getEpisode = unavailable('noplayer');
export const getEmbed = unavailable('noplayer');

export function getImage(url) {
  if (!url) return '';
  try { const u = new URL(url, location.href); return /^https?:$/.test(u.protocol) ? u.href : ''; }
  catch { return ''; }
}
