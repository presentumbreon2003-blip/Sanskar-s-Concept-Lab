// Honest "in development" destinations for features scheduled in later build phases.
import { icon } from './icons.js';
import { esc } from './ui.js';

const PAGES = {
  tools: { title: 'Scientific Tools', icon: 'wrench', phase: 9, intro: 'A toolbox of working calculators and converters for science homework and lab work.',
    list: ['Scientific calculator — trigonometry, logs, powers, roots, brackets, history', 'Unit converter — length, mass, time, area, volume, speed, acceleration, force, energy, power, temperature', 'Graphing — bar, line, scatter and function graphs', 'Scientific notation converter', 'Significant figures helper', 'Percentage and ratio calculators', 'Density and speed calculators'] },
  quizzes: { title: 'Quizzes', icon: 'quiz', phase: 10, intro: 'Topic tests with real answer checking, explanations and score history.',
    list: ['Multiple-choice, true/false and numerical answers', 'Topic-based tests and difficulty levels', 'Timed practice mode', 'Explanations for every answer', 'Score summaries and quiz history', 'Mistake notebook with retry', 'Confidence-based spaced revision scheduler'] },
};

export default async function phase(root, { meta }) {
  const p = PAGES[meta.which];
  if (!p) { const m = await import(`./${meta.which}.js`); return m.default(root, { meta }); }
  root.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">Workspace</div><h1>${esc(p.title)}</h1><p>${esc(p.intro)}</p></div></div>
    <div class="phase-card"><div class="eyebrow">In development · build phase ${p.phase}</div><h2>Coming in a later build phase</h2>
      <p class="muted" style="max-width:65ch">Sanskar’s Concept Lab is being built in phases. This section opens once its tools really calculate, so for now there is nothing interactive here. Planned contents:</p>
      <ul>${p.list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="row" style="margin-top:var(--sp-5)">${meta.which === 'quizzes' ? `<a class="btn btn-primary" href="#/lab/physics">${icon('quiz')} Try the knowledge checks inside each Physics experiment</a>` : `<a class="btn btn-primary" href="#/formulas">${icon('book')} Use the Formula Library</a>`}</div></div>`;
  return { title: p.title, crumbs: [[p.title]] };
}
