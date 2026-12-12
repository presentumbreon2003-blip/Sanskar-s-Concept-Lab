import { icon } from './icons.js';
import { creatorBadge, motifSVG, APP, CREDIT, CREATOR } from './brand.js';
import { ITEMS, SUBJECTS } from './catalog.js';
import { FORMULAS } from './formulas.js';

export default async function about(root) {
  const ready = ITEMS.filter((i) => i.status === 'ready').length;
  root.innerHTML = `
    <section class="creator-hero" aria-labelledby="about-title" style="margin-bottom:var(--sp-6)">${motifSVG}
      <div class="ch-kicker">About</div>
      <h1 class="ch-title" id="about-title" style="font-size:clamp(2.2rem,1.6rem + 3vw,3.6rem)">${APP.name}</h1>
      <p class="ch-sub" style="font-size:var(--fs-lg);color:#dbe5ff;font-weight:600">${APP.tagline}</p>
      <p class="ch-sub" style="margin-top:10px">An interactive scientific learning platform where every simulation is driven by real equations — change an input and the science answers.</p>
    </section>
    ${creatorBadge(`Creator of ${APP.name} — concept, design direction and product vision.`)}
    <div class="grid grid-2 section" style="align-items:start">
      <div class="stack">
        <div class="card"><h3>Mission</h3><p class="muted">Difficult ideas become understandable when you can experiment with them. Sanskar’s Concept Lab lets students explore concepts visually, manipulate variables, observe cause and effect, record observations and check their understanding — free, offline, and without needing an account.</p>
          <p class="muted" style="margin:0"><b>Guiding principle:</b> a simulation is never decorative. Whenever possible, changing an input changes the actual scientific output.</p></div>
        <div class="card"><h3>What’s inside (v${APP.version})</h3><ul class="prose" style="margin:0">
          <li>${ready} fully interactive Physics experiments, each with controls, live graphs, data tables, worked calculations and a knowledge check</li>
          <li>${FORMULAS.length} formulas with symbols, units, conditions and worked examples</li>
          <li>Universal search across experiments, topics, formulas, pages and your notes</li>
          <li>Notes, bookmarks, saved experiment runs, exportable reports and CSV</li>
          <li>Progress, streaks and achievements calculated from your real activity</li>
          <li>Dark and light themes, six accent colours, reduced-motion support</li>
          <li>Installable Progressive Web App that works offline, with JSON backup and restore</li></ul></div>
        <div class="card"><h3>Roadmap</h3><p class="muted small">Sanskar’s Concept Lab is built in phases. Laboratories that are not yet interactive are clearly labelled rather than filled with mock-ups.</p>
          <div class="list">${SUBJECTS.map((s) => `<a class="list-item" href="${s.route}">${icon(s.icon).replace('<svg', `<svg width="20" height="20" style="color:${s.color}"`)}<div class="li-main"><div class="li-title">${s.name}</div><div class="li-sub">${ITEMS.some((i) => i.subject === s.id && i.status === 'ready') ? 'Available now' : `Build phase ${s.phase}`}</div></div></a>`).join('')}</div></div>
      </div>
      <div class="stack">
        <div class="card"><h3>Application details</h3><div class="table-wrap" style="max-height:none"><table class="data"><tbody>
          <tr><td>Name</td><td>${APP.name}</td></tr><tr><td>Tagline</td><td>${APP.tagline}</td></tr><tr><td>Creator</td><td>${CREATOR}</td></tr>
          <tr><td>Version</td><td>${APP.version} (${APP.build})</td></tr><tr><td>Default level</td><td>CBSE Class 9 (Classes 6–12 supported)</td></tr><tr><td>Licence</td><td>MIT</td></tr></tbody></table></div></div>
        <div class="card"><h3>Technology</h3><ul class="prose" style="margin:0">
          <li>Semantic HTML5 and modern CSS (custom properties, grid, container-friendly layouts)</li>
          <li>Vanilla JavaScript ES modules — no frameworks or external libraries</li>
          <li>Canvas 2D for simulations and the in-house chart engine; inline SVG icons</li>
          <li>Numerical methods: fixed-timestep loop with RK4 integration for the pendulum</li>
          <li>IndexedDB for learning data; localStorage for lightweight settings</li>
          <li>Service worker with versioned offline cache and Web App Manifest</li>
          <li>Hash-based routing, so it runs on GitHub Pages from any sub-folder</li></ul></div>
        <div class="card"><h3>Credits and acknowledgements</h3><p class="muted small">Created by ${CREATOR}. Built with assistance from Claude, an AI model by Anthropic, for code and content drafting. Scientific content follows the CBSE/NCERT curriculum and standard physics. Physical constants use commonly taught school values (for example g = 9.8 m/s²); simplified models are labelled where used.</p>
          <p class="muted small" style="margin:0">Uses no third-party code, fonts or images — everything is original to this project.</p></div>
      </div>
    </div>
    <p class="dim small" style="text-align:center;margin-top:var(--sp-8)">${CREDIT} · ${APP.name} v${APP.version}</p>`;
  return { title: 'About', crumbs: [['About Sanskar’s Concept Lab']] };
}
