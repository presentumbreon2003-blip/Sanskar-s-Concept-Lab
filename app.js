// Sanskar’s Concept Lab — application bootstrap: shell, navigation, routing, shortcuts, PWA.
import { icon } from './icons.js';
import { route, onRoute, start, setCleanup, navigate } from './router.js';
import { applySettings, getSettings, setSetting, effectiveTheme, onSettings } from './settings.js';
import { openSearch } from './search.js';
import { initPWA } from './pwa.js';
import { esc, $, $$ } from './ui.js';
import { APP, CREDIT } from './brand.js';
import { SUBJECTS } from './catalog.js';
import { requestPersistence } from './storage.js';

const NAV = [
  { group: null, links: [
    { href: '#/', label: 'Home', icon: 'home', match: /^\/$/ },
    { href: '#/explore', label: 'Explore', icon: 'compass', match: /^\/explore/ },
  ] },
  { group: 'Laboratories', links: SUBJECTS.map((s) => ({ href: s.route, label: s.name, icon: s.icon, match: new RegExp('^/lab/' + s.id), dot: s.color })) },
  { group: 'Workspace', links: [
    { href: '#/studio', label: 'Experiment Studio', icon: 'beaker', match: /^\/studio/ },
    { href: '#/formulas', label: 'Formula Library', icon: 'book', match: /^\/formulas/ },
    { href: '#/tools', label: 'Scientific Tools', icon: 'wrench', match: /^\/tools/ },
    { href: '#/quizzes', label: 'Quizzes', icon: 'quiz', match: /^\/quizzes/ },
  ] },
  { group: 'My space', links: [
    { href: '#/learning', label: 'My Learning', icon: 'chart', match: /^\/learning/ },
    { href: '#/bookmarks', label: 'Bookmarks', icon: 'bookmark', match: /^\/bookmarks/ },
    { href: '#/notes', label: 'Notes', icon: 'note', match: /^\/notes/ },
    { href: '#/achievements', label: 'Achievements', icon: 'trophy', match: /^\/achievements/ },
  ] },
  { group: 'App', links: [
    { href: '#/settings', label: 'Settings', icon: 'settings', match: /^\/settings/ },
    { href: '#/about', label: 'About Sanskar’s Concept Lab', icon: 'info', match: /^\/about/ },
  ] },
];

function renderShell() {
  $('#sidebar').innerHTML = `
    <a class="brand" href="#/" aria-label="Sanskar’s Concept Lab home">
      <img src="icon.svg" alt="" width="38" height="38">
      <div><div class="brand-name">Sanskar’s Concept <span>Lab</span></div><div class="brand-tag">${APP.tagline}</div></div>
    </a>
    <nav aria-label="Primary">${NAV.map((g) => `<div class="nav-group">${g.group ? `<div class="nav-group-label">${g.group}</div>` : ''}
      ${g.links.map((l) => `<a class="nav-link" href="${l.href}">${icon(l.icon, 'nav-ico')}<span>${esc(l.label)}</span>${l.dot ? `<span class="dot" style="background:${l.dot}" aria-hidden="true"></span>` : ''}</a>`).join('')}</div>`).join('')}
    </nav>
    <div class="sidebar-foot"><strong>${CREDIT}</strong><br>v${APP.version} · works offline</div>`;

  $('#topbar').innerHTML = `
    <button class="icon-btn menu-btn" id="menuBtn" aria-label="Open navigation menu" aria-controls="sidebar" aria-expanded="false">${icon('menu')}</button>
    <a class="brand-mini" href="#/"><img src="icon.svg" alt="" width="28" height="28"><span>Sanskar’s Concept Lab</span></a>
    <nav class="crumbs" id="crumbs" aria-label="Breadcrumb"></nav>
    <div class="topbar-actions">
      <button class="search-trigger" id="searchBtn" aria-label="Search Sanskar’s Concept Lab (Ctrl+K)">${icon('search')}<span class="st-label">Search Sanskar’s Concept Lab…</span><kbd>Ctrl K</kbd></button>
      <button class="icon-btn" id="themeBtn" aria-label="Toggle light or dark theme" data-tip="Theme">${icon(effectiveTheme() === 'light' ? 'moon' : 'sun')}</button>
    </div>`;

  $('#footer').innerHTML = `
    <div class="credit-inline">${APP.name} — <b>${CREDIT}</b></div>
    <div>${APP.tagline} · v${APP.version} · <a href="#/about">About</a> · <a href="#/settings">Settings</a></div>`;

  $('#bottombar').innerHTML = `
    <a href="#/">${icon('home')}<span>Home</span></a>
    <a href="#/explore">${icon('compass')}<span>Explore</span></a>
    <button id="bbSearch" aria-label="Search">${icon('search')}<span>Search</span></button>
    <a href="#/learning">${icon('chart')}<span>Progress</span></a>
    <button id="bbMenu" aria-label="Open all destinations">${icon('grid')}<span>More</span></button>`;

  const app = $('#app');
  const setDrawer = (open) => { app.classList.toggle('drawer-open', open); $('#menuBtn').setAttribute('aria-expanded', open); if (open) $('#sidebar .nav-link')?.focus(); };
  $('#menuBtn').onclick = () => setDrawer(!app.classList.contains('drawer-open'));
  $('#bbMenu').onclick = () => setDrawer(true);
  $('#scrim').onclick = () => setDrawer(false);
  $('#sidebar').addEventListener('click', (e) => { if (e.target.closest('a')) setDrawer(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && app.classList.contains('drawer-open')) setDrawer(false); });

  $('#searchBtn').onclick = () => openSearch();
  $('#bbSearch').onclick = () => openSearch();
  $('#themeBtn').onclick = () => setSetting('theme', effectiveTheme() === 'light' ? 'dark' : 'light');
  onSettings(() => { $('#themeBtn').innerHTML = icon(effectiveTheme() === 'light' ? 'moon' : 'sun'); });
}

function updateNav(path) {
  $$('#sidebar .nav-link, #bottombar a').forEach((a) => {
    const href = a.getAttribute('href').replace(/^#/, '');
    let active;
    const def = NAV.flatMap((g) => g.links).find((l) => l.href === a.getAttribute('href'));
    if (def) active = def.match.test(path); else active = href === path;
    if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

function setCrumbs(crumbs = []) {
  const all = [['Home', '#/'], ...crumbs];
  $('#crumbs').innerHTML = all.map(([label, href], i) => i === all.length - 1
    ? `<span aria-current="page">${esc(label)}</span>`
    : `<a href="${href}">${esc(label)}</a><span class="sep" aria-hidden="true">/</span>`).join('');
}

/* ---------- Routes ---------- */
const page = (path) => () => import(path);
route('/', page('./home.js'));
route('/explore', page('./explore.js'));
route('/lab/:subject', page('./lab.js'));
route('/lab/:subject/:item', page('./experiment.js'));
route('/formulas', page('./page-formulas.js'));
route('/formulas/:id', page('./page-formulas.js'));
route('/notes', page('./notes.js'));
route('/notes/:id', page('./notes.js'));
route('/bookmarks', page('./bookmarks.js'));
route('/learning', page('./learning.js'));
route('/settings', page('./page-settings.js'));
route('/about', page('./about.js'));
route('/studio', page('./studio.js'));
route('/tools', page('./phase.js'), { which: 'tools' });
route('/quizzes', page('./phase.js'), { which: 'quizzes' });
route('/achievements', page('./page-achievements.js'));

let navToken = 0;
onRoute(async ({ path, query, match }) => {
  const token = ++navToken;
  const main = $('#main');
  updateNav(path);
  if (!match) {
    main.innerHTML = `<div class="empty error-state">${icon('compass')}<h3>Page not found</h3><p>There is nothing at “${esc(path)}”. It may have moved.</p><a class="btn btn-primary" href="#/">Go to Home</a></div>`;
    setCrumbs([['Not found']]); document.title = 'Not found · Sanskar’s Concept Lab';
    return;
  }
  try {
    const mod = await match.r.loader();
    if (token !== navToken) return;
    main.innerHTML = '';
    const res = (await mod.default(main, { params: match.params, query, meta: match.r.meta, path })) || {};
    if (token !== navToken) { res.cleanup?.(); return; }
    setCrumbs(res.crumbs || []);
    document.title = res.title ? `${res.title} · Sanskar’s Concept Lab` : 'Sanskar’s Concept Lab — Explore. Experiment. Understand.';
    if (res.cleanup) setCleanup(res.cleanup);
    if (!query.keepScroll) window.scrollTo({ top: 0 });
    if (!document.querySelector('.modal-root')) main.focus({ preventScroll: true }); // never steal focus from an open dialog
  } catch (err) {
    console.error(err);
    main.innerHTML = `<div class="empty error-state">${icon('info')}<h3>Something went wrong loading this page</h3><p>${esc(err.message || err)}</p><button class="btn" onclick="location.reload()">Reload</button></div>`;
  }
});

/* ---------- Keyboard shortcuts ---------- */
document.addEventListener('keydown', (e) => {
  const typing = /input|textarea|select/i.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
  else if (!typing && e.key === '/' && !document.querySelector('.modal-root')) { e.preventDefault(); openSearch(); }
});

/* ---------- Boot ---------- */
applySettings();
renderShell();
initPWA();
start();
requestPersistence();
window.__conceptlabBooted = true;
window.ConceptLab = { navigate, getSettings, version: APP.version };
