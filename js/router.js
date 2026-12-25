/** Hash router: aman untuk static hosting (tidak perlu rewrite server). */
const routes = [];
let current = { ctrl: null, cleanup: null };

export const route = (pattern, loader, nav) => routes.push({
  regex: new RegExp(`^${pattern.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`),
  loader, nav,
});

export const navigate = (hash, { replace = false } = {}) => {
  if (replace) location.replace(hash);
  else location.hash = hash;
};

async function render(outlet, onChange) {
  const [path, search = ''] = (location.hash.slice(1) || '/').split('?');
  const match = routes.map((r) => ({ r, m: path.match(r.regex) })).find((x) => x.m);
  if (!match) return navigate('#/', { replace: true });

  current.ctrl?.abort();
  current.cleanup?.();
  const ctrl = new AbortController();
  current = { ctrl, cleanup: null };

  // Setiap navigasi punya wadah sendiri, jadi render lama tidak bisa menimpa.
  const view = document.createElement('div');
  view.className = 'view';
  outlet.replaceChildren(view);
  window.scrollTo(0, 0);
  onChange?.(match.r.nav);

  const params = {};
  Object.entries(match.m.groups || {}).forEach(([k, v]) => {
    try { params[k] = decodeURIComponent(v); } catch { params[k] = v; }
  });

  try {
    const cleanup = await match.r.loader(view, { params, query: new URLSearchParams(search), signal: ctrl.signal });
    if (ctrl.signal.aborted) cleanup?.();
    else current.cleanup = cleanup || null;
  } catch (err) {
    if (ctrl.signal.aborted) return;
    console.error(err);
    const { errorState } = await import('./components/skeleton.js');
    view.replaceChildren(errorState(err, () => render(outlet, onChange)));
  }
}

export function startRouter(outlet, onChange) {
  const run = () => render(outlet, onChange);
  addEventListener('hashchange', run);
  run();
  return run;
}
