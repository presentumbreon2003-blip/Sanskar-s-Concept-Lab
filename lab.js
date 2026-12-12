import { icon } from './icons.js';
import { esc } from './ui.js';
import { expCard } from './cards.js';
import { getProgress } from './storage.js';
import { SUBJECTS, ITEMS, subjectById } from './catalog.js';

// What each upcoming lab will contain (from the Sanskar’s Concept Lab specification).
const ROADMAP = {
  chemistry: ['Interactive periodic table (all 118 elements)', 'Atom constructor', 'Atomic structure explorer', 'Electronic configuration', 'Isotopes and ions', 'Molecules and chemical bonds', 'Chemical formula explorer', 'Algorithmic equation balancer', 'Conservation of mass visualiser', 'States of matter', 'Diffusion simulation', 'Separation methods', 'Acids, bases and salts'],
  biology: ['Zoomable plant and animal cells', 'Clickable organelles with functions', 'Cell membrane, nucleus, cytoplasm', 'Mitochondria and chloroplasts', 'Tissues', 'Human organ systems', 'Nutrition and respiration', 'Interactive photosynthesis', 'Transportation', 'Reproduction and genetics', 'Ecosystems and food chains', 'Biodiversity'],
  mathematics: ['Scientific calculator', 'Graph plotter with zoom, pan and intersections', 'Algebra visualiser and equation explorer', 'Coordinate geometry board', 'Draggable geometry constructions', 'Triangle explorer', 'Quadrilateral explorer (square → kite)', 'Circle explorer', 'Mensuration visualiser', 'Statistics laboratory', 'Probability simulator', 'Trigonometry visualiser'],
  space: ['Interactive solar system', 'Planet explorer with information panel', 'Moon phases', 'Gravity comparisons', 'Orbital concepts', 'Earth rotation and revolution', 'Star and galaxy explorer', 'Space exploration timeline'],
  engineering: ['Lever simulator', 'Pulley simulator', 'Inclined plane simulator', 'Mechanical advantage calculator', 'Gear concepts', 'Electrical circuits', 'Bridge structure visualiser', 'Structural load concepts', 'Engineering design challenges'],
};

export default async function lab(root, { params }) {
  const s = subjectById(params.subject);
  if (!s) { root.innerHTML = `<div class="empty">${icon('compass')}<h3>Unknown laboratory</h3><p>Choose one from the menu.</p></div>`; return { title: 'Not found' }; }
  const prog = await getProgress();
  const items = ITEMS.filter((i) => i.subject === s.id);
  const ready = items.filter((i) => i.status === 'ready');
  const done = ready.filter((i) => prog[i.id]?.completed).length;
  const cats = [...new Set(items.map((i) => i.category))];

  root.innerHTML = `
    <div class="page-head">
      <div><div class="eyebrow" style="color:${s.color}">Laboratory</div><h1>${esc(s.name)}</h1><p>${esc(s.blurb)}</p></div>
      ${ready.length ? `<div class="card row" style="padding:12px 16px"><div class="ring" style="--p:${ready.length ? (done / ready.length) * 100 : 0}"><span>${done}/${ready.length}</span></div><div><div style="font-weight:700">Completed</div><div class="dim small">${ready.length} interactive · ${items.length - ready.length} planned</div></div></div>` : ''}
    </div>
    ${ready.length ? cats.map((c) => `<div class="cat-head"><h2>${esc(c)}</h2><span class="line"></span></div>
        <div class="grid grid-auto">${items.filter((i) => i.category === c).map((i) => expCard(i, prog[i.id])).join('')}</div>`).join('')
      + `<p class="dim small" id="planned-note" style="margin-top:var(--sp-6)">Cards marked “Phase N” are scheduled for a later build phase and are not yet interactive.</p>`
    : `<div class="phase-card"><div class="eyebrow">In development · build phase ${s.phase}</div><h2>The ${esc(s.name)} is being built</h2>
        <p class="muted">This laboratory is part of Concept Lab’s phased build. Rather than show non-working mock-ups, it stays closed until its simulations really calculate. Here is what it will contain:</p>
        <ul>${(ROADMAP[s.id] || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <div class="row" style="margin-top:var(--sp-5)"><a class="btn btn-primary" href="#/lab/physics">${icon('atom')} Try the Physics Lab now</a><a class="btn" href="#/formulas">${icon('book')} Formula Library</a></div></div>`}
    <div class="section"><div class="section-head"><h2>Other laboratories</h2></div>
      <div class="row">${SUBJECTS.filter((x) => x.id !== s.id).map((x) => `<a class="chip" href="${x.route}" style="height:36px">${icon(x.icon).replace('<svg', '<svg width="16" height="16"')} ${esc(x.name)}</a>`).join('')}</div></div>`;
  return { title: s.name, crumbs: [[s.name]] };
}
