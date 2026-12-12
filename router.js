// Hash router — works on any static host (including GitHub Pages subdirectories) with no server rewrites.
const routes = [];
let current = { cleanup: null, path: null };
let onNavigate = () => {};

/** Register a route. pattern like '/lab/:subject/:item'. loader returns a page module { render(ctx) }. */
export function route(pattern, loader, meta = {}) {
  const keys = [];
  const rx = new RegExp('^' + pattern.replace(/\/:([a-zA-Z]+)/g, (_, k) => { keys.push(k); return '/([^/]+)'; }) + '/?$');
  routes.push({ pattern, rx, keys, loader, meta });
}

export function parseHash(hash = location.hash) {
  const raw = hash.replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  return { path: path || '/', query: Object.fromEntries(new URLSearchParams(qs)) };
}

export function navigate(to, { replace = false } = {}) {
  const target = to.startsWith('#') ? to : '#' + to;
  if (replace) history.replaceState(null, '', target);
  else if (location.hash !== target) { location.hash = target; return; }
  resolve();
}

export function onRoute(fn) { onNavigate = fn; }

export async function resolve() {
  const { path, query } = parseHash();
  let match = null;
  for (const r of routes) {
    const m = path.match(r.rx);
    if (m) { match = { r, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) }; break; }
  }
  if (typeof current.cleanup === 'function') { try { current.cleanup(); } catch (e) { console.warn(e); } }
  current = { cleanup: null, path };
  await onNavigate({ path, query, match });
}

export function setCleanup(fn) { current.cleanup = fn; }
export function start() {
  window.addEventListener('hashchange', resolve);
  resolve();
}
