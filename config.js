/** Mystral Anime configuration for the local Wajik Otakudesu API. */
export const CONFIG = Object.freeze({
  // Change this origin if you host the Wajik API somewhere other than localhost.
  BASE_URL: 'https://mystralnime-donghub.vercel.app/otakudesu',
  TIMEOUT_MS: 20000,

  // Cache durations (milliseconds).
  CACHE_TTL: {
    home: 5 * 60e3,
    latest: 2 * 60e3,
    list: 10 * 60e3,
    popular: 10 * 60e3,
    search: 5 * 60e3,
    schedule: 30 * 60e3,
    detail: 10 * 60e3,
    genre: 60 * 60e3,
    episode: 5 * 60e3,
  },

  // Wajik returns poster URLs directly; no image-proxy endpoint is needed.
  USE_IMAGE_PROXY: false,
  ORDER_OPTIONS: [{ value: '', label: 'Bawaan' }],
  // Player returned by Wajik is embedded in a sandboxed iframe.
  IFRAME_SANDBOX: 'allow-scripts allow-same-origin allow-forms allow-presentation',
});
