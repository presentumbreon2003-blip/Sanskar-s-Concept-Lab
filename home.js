import { creatorHero } from './brand.js';
import { icon } from './icons.js';
import { esc, duration, timeAgo } from './ui.js';
import { expCard, subjectTile } from './cards.js';
import { learningStats, evaluateAchievements } from './achievements.js';
import { getSettings } from './settings.js';
import { SUBJECTS, ITEMS, itemById, itemRoute, subjectById } from './catalog.js';
import { DISCOVERIES } from './discoveries.js';
import { CHALLENGES } from './challenges.js';
import { bus } from './storage.js';

const dayOfYear = (d = new Date()) => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000);

export default async function home(root) {
  const settings = getSettings();
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const greet = settings.name ? `${hello}, ${esc(settings.name)}. ` : `${hello}. `;

  const draw = async () => {
    const st = await learningStats();
    const ach = await evaluateAchievements(st);
    const prog = st.prog;
    const recent = Object.entries(prog).filter(([id]) => itemById(id)).sort((a, b) => b[1].lastOpened - a[1].lastOpened).slice(0, 4).map(([id]) => itemById(id));
    const cont = recent.find((i) => !prog[i.id].completed);
    const ready = ITEMS.filter((i) => i.status === 'ready');
    const recommended = ready.filter((i) => !prog[i.id]).sort((a, b) => Math.abs(a.level - settings.level) - Math.abs(b.level - settings.level)).slice(0, 3);
    const doy = dayOfYear();
    const disc = DISCOVERIES[doy % DISCOVERIES.length];
    const chal = CHALLENGES[doy % CHALLENGES.length];
    const chalItem = itemById(chal.exp);
    const unlocked = ach.filter((a) => a.unlocked);
    const bookmarked = st.bms.map((b) => itemById(b.id)).filter(Boolean).slice(0, 3);
    const pct = st.readyCount ? Math.round((st.completed / st.readyCount) * 100) : 0;
    const firstUse = st.visited === 0;

    root.innerHTML = `
      ${creatorHero({
        greeting: `${greet}${firstUse ? 'Welcome to Sanskar’s Concept Lab — pick a laboratory, move a slider, and watch the science respond.' : 'Ready to pick up where you left off? Every result here is calculated live from the variables you choose.'}`,
        actions: `${cont ? `<a class="btn btn-primary" href="${itemRoute(cont)}">${icon('play')} Continue: ${esc(cont.title)}</a>` : `<a class="btn btn-primary" href="#/lab/physics/phy-motion">${icon('play')} Start with the Motion Lab</a>`}
          <button class="btn" id="heroSearch">${icon('search')} Search everything</button>`,
      })}

      <div class="grid grid-4 section stats-grid" style="margin-top:var(--sp-6)" aria-label="Your learning statistics">
        <div class="card stat"><span class="k">Experiments completed</span><span class="v">${st.completed}<small class="dim" style="font-size:1rem"> / ${st.readyCount}</small></span><div class="progress" style="margin-top:8px" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Overall completion"><span style="width:${pct}%"></span></div></div>
        <div class="card stat"><span class="k">Learning streak</span><span class="v">${st.streak.current} day${st.streak.current === 1 ? '' : 's'}</span><span class="dim small">Best: ${st.streak.best} · Active days: ${st.streak.activeDays}</span></div>
        <div class="card stat"><span class="k">Time experimenting</span><span class="v">${duration(st.minutes * 60000)}</span><span class="dim small">${st.visited} experiment${st.visited === 1 ? '' : 's'} opened</span></div>
        <div class="card stat"><span class="k">Saved work</span><span class="v">${st.runsCount + st.notes.length}</span><span class="dim small">${st.runsCount} runs · ${st.notes.length} notes</span></div>
      </div>

      <div class="dash section">
        <div>
          ${recent.length ? `<div class="section-head"><h2>Recently opened</h2><a href="#/learning" class="small">My Learning →</a></div>
            <div class="grid grid-2">${recent.map((i) => expCard(i, prog[i.id], { compact: true })).join('')}</div>` :
            `<div class="empty">${icon('beaker')}<h3>Your lab notebook is empty — for now</h3><p>Experiments you open will appear here, along with your progress. Nothing is tracked until you start.</p><a class="btn btn-primary" href="#/lab/physics">Open the Physics Lab</a></div>`}

          <div class="section"><div class="section-head"><h2>${recommended.length ? 'Recommended for you' : 'Featured simulations'}</h2><a class="small" href="#/explore">Explore all →</a></div>
            <div class="grid grid-3">${(recommended.length ? recommended : ready.slice(0, 3)).map((i) => expCard(i, prog[i.id])).join('')}</div></div>

          <div class="section"><div class="section-head"><h2>Laboratories</h2></div>
            <div class="grid grid-3">${SUBJECTS.map((s) => { const r = ready.filter((i) => i.subject === s.id); return subjectTile(s, r.filter((i) => prog[i.id]?.completed).length, r.length); }).join('')}</div></div>

          <div class="section"><div class="section-head"><h2>Progress overview</h2></div>
            <div class="card stack">${SUBJECTS.map((s) => {
              const r = ready.filter((i) => i.subject === s.id); const d = r.filter((i) => prog[i.id]?.completed).length; const p = r.length ? Math.round((d / r.length) * 100) : 0;
              return `<div><div class="row" style="justify-content:space-between"><span class="small" style="font-weight:600">${esc(s.name)}</span><span class="dim small">${r.length ? `${d}/${r.length} · ${p}%` : 'Opens in a later phase'}</span></div>
                <div class="progress" style="margin-top:6px" role="progressbar" aria-label="${esc(s.name)} progress" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><span style="width:${p}%;${r.length ? '' : 'opacity:.25'}"></span></div></div>`;
            }).join('')}</div></div>
        </div>

        <aside class="stack" aria-label="Daily and personal highlights">
          <div class="card"><div class="eyebrow">Daily scientific discovery</div>
            <div class="daily"><span class="d-ico">${icon('sparkle')}</span><div><h3 style="font-size:var(--fs-md);margin-bottom:6px">${esc(disc.title)}</h3><p class="muted small" style="margin:0">${esc(disc.text)}</p><div class="dim small" style="margin-top:8px">${esc(subjectById(disc.subject)?.short || '')}</div></div></div></div>

          <div class="card"><div class="eyebrow">Daily challenge</div>
            <p style="font-weight:600;margin-bottom:10px">${esc(chal.text)}</p>
            <a class="btn btn-sm btn-primary" href="${itemRoute(chalItem)}">${icon('target')} Try it in ${esc(chalItem.title)}</a></div>

          <div class="card"><div class="section-head" style="margin-bottom:10px"><h3 style="margin:0;font-size:var(--fs-md)">Recent achievements</h3><a class="small" href="#/achievements">All</a></div>
            ${unlocked.length ? `<div class="list">${unlocked.slice(-3).reverse().map((a) => `<div class="list-item">${icon(a.icon).replace('<svg', '<svg width="22" height="22" style="color:var(--accent)"')}<div class="li-main"><div class="li-title">${esc(a.title)}</div><div class="li-sub">${esc(a.text)}</div></div></div>`).join('')}</div>`
              : `<p class="muted small" style="margin:0">No achievements yet. Open your first experiment to unlock <b>First Steps</b>.</p>`}</div>

          <div class="card"><div class="section-head" style="margin-bottom:10px"><h3 style="margin:0;font-size:var(--fs-md)">Bookmarked experiments</h3><a class="small" href="#/bookmarks">All</a></div>
            ${bookmarked.length ? `<div class="list">${bookmarked.map((i) => `<a class="list-item" href="${itemRoute(i)}">${icon(i.icon).replace('<svg', '<svg width="20" height="20" style="color:var(--accent)"')}<div class="li-main"><div class="li-title">${esc(i.title)}</div><div class="li-sub">${esc(subjectById(i.subject).short)}</div></div></a>`).join('')}</div>`
              : `<p class="muted small" style="margin:0">Use the bookmark button on any experiment to keep it here.</p>`}</div>

          ${st.notes.length ? `<div class="card"><div class="section-head" style="margin-bottom:10px"><h3 style="margin:0;font-size:var(--fs-md)">Latest note</h3><a class="small" href="#/notes">All notes</a></div>
            <a class="list-item" href="#/notes/${st.notes[0].id}"><div class="li-main"><div class="li-title">${esc(st.notes[0].title)}</div><div class="li-sub">${timeAgo(st.notes[0].updated)}</div></div></a></div>` : ''}
        </aside>
      </div>`;
    root.querySelector('#heroSearch').onclick = () => import('./search.js').then((m) => m.openSearch());
  };
  await draw();
  const onChange = () => draw();
  bus.addEventListener('progress', onChange);
  return { title: 'Home', crumbs: [], cleanup: () => bus.removeEventListener('progress', onChange) };
}
