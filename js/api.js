/** Sumber data belum dipasang: setiap permintaan data gagal dengan 'nosource'. */
export class ApiError extends Error {
  constructor(type, detail = '') { super(detail || type); this.name = 'ApiError'; this.type = type; this.detail = detail; }
}
const unavailable = async () => { throw new ApiError('nosource'); };

export const getHome = unavailable;
export const getLatest = unavailable;
export const getList = unavailable;
export const getCompleted = unavailable;
export const searchDonghua = unavailable;
export const getSchedule = unavailable;
export const getGenres = unavailable;
export const getAnimeDetail = unavailable;
export const getEpisode = unavailable;
export const getEmbed = unavailable;

export function getImage(url) {
  if (!url) return '';
  try { const u = new URL(url, location.href); return /^https?:$/.test(u.protocol) ? u.href : ''; }
  catch { return ''; }
}
