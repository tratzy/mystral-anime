/** Translate the Wajik Otakudesu API payloads into the view model used by Mystral. */
const text = (v) => typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';
const dataOf = (json) => json?.data ?? {};
export const isEpisodeSlug = (slug) => /-(episode|ep)-\d+/i.test(String(slug || ''));
export const seriesFromEpisodeSlug = (slug) => String(slug || '').replace(/-(episode|ep)-\d+.*$/i, '');
const animeItem = (x) => {
  if (!x || typeof x !== 'object') return null;
  const slug = text(x.animeId || x.episodeId || x.slug);
  if (!slug) return null;
  const ep = text(x.episodes || x.latestEpisode || x.episode);
  return {
    slug, title: text(x.title) || slug, poster: text(x.poster), episode: ep,
    status: text(x.status), type: text(x.type), rating: text(x.score),
    synopsis: Array.isArray(x.synopsis?.paragraphList) ? x.synopsis.paragraphList.join('\n\n') : text(x.synopsis),
    seriesSlug: text(x.animeId), rank: '',
  };
};
const list = (xs) => (Array.isArray(xs) ? xs.map(animeItem).filter(Boolean) : []);
const genres = (xs) => (Array.isArray(xs) ? xs.map((g) => ({ name: text(g.title), slug: text(g.genreId) })).filter((g) => g.name && g.slug) : []);
const episodes = (xs) => (Array.isArray(xs) ? xs.map((e) => {
  const slug = text(e.episodeId);
  return slug ? { slug, number: null, label: text(e.title) || slug, date: '' } : null;
}).filter(Boolean) : []);

export function sections(json) {
  const home = dataOf(json);
  return ['ongoing', 'completed'].flatMap((kind) => {
    const items = list(home?.[kind]?.animeList);
    return items.length ? [{ key: kind === 'ongoing' ? 'latest' : 'completed', items }] : [];
  });
}
export function listPage(json) {
  const data = dataOf(json);
  let values = Array.isArray(data) ? data : data.animeList || data.list || [];
  if (values.some((x) => Array.isArray(x?.animeList))) values = values.flatMap((x) => x.animeList || []);
  const pagination = json?.pagination;
  return { items: list(values), hasNext: typeof pagination?.hasNextPage === 'boolean' ? pagination.hasNextPage : false };
}
export function genreList(json) { return genres(dataOf(json).genreList); }
export function schedule(json) {
  const rows = dataOf(json).scheduleList || [];
  const dayKey = (value) => {
    const d = text(value).toLowerCase();
    const map = [['senin','monday'],['selasa','tuesday'],['rabu','wednesday'],['kamis','thursday'],['jumat','friday'],["jum'at",'friday'],['sabtu','saturday'],['minggu','sunday'],['ahad','sunday']];
    return map.find(([id]) => d.startsWith(id))?.[1] || d;
  };
  const days = rows.map((row) => ({ day: dayKey(row.title), items: list(row.animeList) })).filter((x) => x.items.length);
  return { days, flat: [] };
}
export function detail(json, slug) {
  const d = dataOf(json).details;
  if (!d) return null;
  return {
    ...animeItem({ ...d, animeId: slug }), slug, title: text(d.title) || slug,
    poster: text(d.poster), status: text(d.status), type: text(d.type), rating: text(d.score),
    synopsis: Array.isArray(d.synopsis?.paragraphList) ? d.synopsis.paragraphList.join('\n\n') : '',
    genres: genres(d.genreList), episodes: episodes(d.episodeList),
    info: [['Japanese', d.japanese], ['Produser', d.producers], ['Durasi', d.duration], ['Tayang', d.aired], ['Studio', d.studios], ['Episode', d.episodes]]
      .filter(([, v]) => text(v)).map(([k, v]) => [k, text(v)]),
  };
}
export function episode(json, slug) {
  const d = dataOf(json).details;
  if (!d) return null;
  const srv = (d.server?.qualityList || []).flatMap((quality) => (quality.serverList || []).map((server) => ({ id: text(server.serverId), label: [quality.title, server.title].filter(Boolean).join(' · ') || 'Server' })));
  const eps = episodes(d.info?.episodeList);
  const neighbor = (obj) => text(obj?.episodeId);
  return {
    slug, title: text(d.title) || slug, seriesSlug: text(d.animeId), poster: '',
    servers: srv.length ? srv : (text(d.defaultStreamingUrl) ? [{ id: '__default__', label: 'Default stream' }] : []), episodes: eps, prev: neighbor(d.prevEpisode), next: neighbor(d.nextEpisode),
    defaultStreamingUrl: text(d.defaultStreamingUrl),
  };
}
export function embedUrl(json) {
  const val = text(dataOf(json).details?.url || dataOf(json).url);
  if (val.startsWith('//')) return `https:${val}`;
  return /^https?:\/\//i.test(val) ? val : '';
}
export function titleFromSlug(slug) { return text(slug).replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()); }
