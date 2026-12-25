/** Wajik Otakudesu API client. */
import { CONFIG } from '../config.js';
import * as adapt from './adapter.js';
export class ApiError extends Error {
  constructor(type, detail = '') { super(detail || type); this.name = 'ApiError'; this.type = type; this.detail = detail; }
}
const cache = new Map();
const PREFIX = 'mystral.cache:';
function fromCache(key) {
  let hit = cache.get(key);
  if (!hit) { try { hit = JSON.parse(sessionStorage.getItem(PREFIX + key)); } catch {} }
  return hit && hit.expires > Date.now() ? hit.data : null;
}
function toCache(key, data, ttl) {
  const entry = { data, expires: Date.now() + ttl }; cache.set(key, entry);
  try { sessionStorage.setItem(PREFIX + key, JSON.stringify(entry)); } catch {}
}
async function request(path, params = {}, { signal, ttl = 0 } = {}) {
  const key = `${path}?${new URLSearchParams(params)}`;
  if (ttl) { const hit = fromCache(key); if (hit) return hit; }
  if (!navigator.onLine) throw new ApiError('offline');
  const url = new URL(`${CONFIG.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`);
  Object.entries(params).forEach(([k, v]) => { if (v != null && v !== '') url.searchParams.set(k, v); });
  const ctrl = new AbortController();
  const abort = () => ctrl.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, CONFIG.TIMEOUT_MS);
  try {
    let res;
    try { res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } }); }
    catch (e) {
      if (signal?.aborted) throw e;
      if (ctrl.signal.aborted) throw new ApiError('timeout');
      throw new ApiError(navigator.onLine ? 'cors' : 'offline');
    }
    let json;
    try { json = await res.json(); } catch { throw new ApiError('json'); }
    const msg = String(json?.message || '');
    if (res.status === 404) throw new ApiError('notfound', msg);
    if (res.status === 429) throw new ApiError('limit', msg);
    if (!res.ok || (json.statusCode && json.statusCode >= 400)) throw new ApiError('http', msg || `HTTP ${res.status}`);
    if (ttl) toCache(key, json, ttl);
    return json;
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
}
const T = CONFIG.CACHE_TTL;
export const getHome = async (o = {}) => adapt.sections(await request('home', {}, { ...o, ttl: T.home }));
export const getLatest = async (page = 1, o = {}) => adapt.listPage(await request('ongoing', { page }, { ...o, ttl: T.latest }));
export const getList = async (page = 1, genre = '', order = '', o = {}) => adapt.listPage(await request(genre ? `genre/${encodeURIComponent(genre)}` : 'anime', genre ? { page } : {}, { ...o, ttl: T.list }));
export const getCompleted = async (page = 1, o = {}) => adapt.listPage(await request('completed', { page }, { ...o, ttl: T.popular }));
export const searchDonghua = async (query, page = 1, o = {}) => adapt.listPage(await request('search', { q: query }, { ...o, ttl: T.search }));
export const getSchedule = async (o = {}) => adapt.schedule(await request('schedule', {}, { ...o, ttl: T.schedule }));
export const getGenres = async (o = {}) => adapt.genreList(await request('genre', {}, { ...o, ttl: T.genre }));
export async function getAnimeDetail(slug, o = {}) {
  const d = adapt.detail(await request(`anime/${encodeURIComponent(slug)}`, {}, { ...o, ttl: T.detail }), slug);
  if (!d) throw new ApiError('notfound'); return d;
}
export async function getEpisode(slug, o = {}) {
  const d = adapt.episode(await request(`episode/${encodeURIComponent(slug)}`, {}, { ...o, ttl: T.episode }), slug);
  if (!d) throw new ApiError('episode'); return d;
}
export async function getEmbed(slug, server = '', o = {}) {
  if (!server) throw new ApiError('stream', 'Tidak ada server streaming tersedia untuk episode ini.');
  if (server === '__default__') {
    const ep = adapt.episode(await request(`episode/${encodeURIComponent(slug)}`, {}, o), slug);
    const direct = ep?.defaultStreamingUrl || '';
    if (/^https?:\/\//i.test(direct)) return direct;
    throw new ApiError('stream');
  }
  const url = adapt.embedUrl(await request(`server/${encodeURIComponent(server)}`, {}, o));
  if (!url) throw new ApiError('stream'); return url;
}
export function getImage(url) {
  if (!url) return '';
  try { const u = new URL(url, CONFIG.BASE_URL); return /^https?:$/.test(u.protocol) ? u.href : ''; }
  catch { return ''; }
}
