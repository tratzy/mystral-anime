const KEYS = {
  bookmarks: 'mystral.bookmarks',
  history: 'mystral.history',
  searches: 'mystral.searches',
};
const memory = {}; // cadangan bila localStorage diblokir / penuh

function read(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return Array.isArray(v) ? v : (memory[key] || []);
  } catch { return memory[key] || []; }
}
function write(key, value) {
  memory[key] = value;
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* mode privat / kuota */ }
}

export const bookmarks = {
  all: () => read(KEYS.bookmarks),
  has: (slug) => read(KEYS.bookmarks).some((b) => b.slug === slug),
  toggle(item) {
    const list = read(KEYS.bookmarks);
    const exists = list.some((b) => b.slug === item.slug);
    write(KEYS.bookmarks, exists
      ? list.filter((b) => b.slug !== item.slug)
      : [{ slug: item.slug, title: item.title, poster: item.poster, savedAt: Date.now() }, ...list]);
    return !exists;
  },
  remove: (slug) => write(KEYS.bookmarks, read(KEYS.bookmarks).filter((b) => b.slug !== slug)),
  clear: () => write(KEYS.bookmarks, []),
};

/** Entri: { slug (episode), seriesSlug, title, episodeLabel, poster, time, duration, watchedAt } */
export const history = {
  all: () => read(KEYS.history),
  get: (slug) => read(KEYS.history).find((x) => x.slug === slug),
  save(entry) {
    const list = read(KEYS.history);
    const prev = list.find((x) => x.slug === entry.slug) || {};
    write(KEYS.history, [{ ...prev, ...entry, watchedAt: Date.now() },
      ...list.filter((x) => x.slug !== entry.slug)].slice(0, 200));
  },
  remove: (slug) => write(KEYS.history, read(KEYS.history).filter((x) => x.slug !== slug)),
  clear: () => write(KEYS.history, []),
  /** Satu entri terbaru per judul, hanya yang belum selesai. */
  continueWatching() {
    const seen = new Set();
    return read(KEYS.history).filter((x) => {
      const key = x.seriesSlug || x.slug;
      if (seen.has(key)) return false;
      seen.add(key);
      return !(x.duration && x.time / x.duration > 0.95);
    });
  },
  removeSeries(key) {
    write(KEYS.history, read(KEYS.history).filter((x) => (x.seriesSlug || x.slug) !== key));
  },
};

export const searches = {
  all: () => read(KEYS.searches),
  add(q) {
    const s = q.trim();
    if (!s) return;
    write(KEYS.searches, [s, ...read(KEYS.searches).filter((x) => x.toLowerCase() !== s.toLowerCase())].slice(0, 10));
  },
  clear: () => write(KEYS.searches, []),
};
