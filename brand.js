// Brand components — the creator credit is a core part of Concept Lab’s identity.
export const CREATOR = 'Sanskar Anand Sonawane';
export const CREDIT = `Made by ${CREATOR}`;
export const APP = { name: 'Sanskar’s Concept Lab', tagline: 'Explore. Experiment. Understand.', version: '0.9.0', build: 'Phases 9–10 · Scientific Tools and Quizzes' };

// Decorative orbit + wave motif (purely visual)
export const motifSVG = `<svg class="motif" viewBox="0 0 400 400" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="mg" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#3ee6ff"/><stop offset="1" stop-color="#a78bfa"/></linearGradient>
    <radialGradient id="mc"><stop offset="0" stop-color="#3ee6ff" stop-opacity=".9"/><stop offset="1" stop-color="#3ee6ff" stop-opacity="0"/></radialGradient>
  </defs>
  <g fill="none" stroke="url(#mg)" stroke-width="1.4">
    <ellipse cx="200" cy="200" rx="170" ry="66" opacity=".7"/>
    <ellipse cx="200" cy="200" rx="170" ry="66" transform="rotate(60 200 200)" opacity=".55"/>
    <ellipse cx="200" cy="200" rx="170" ry="66" transform="rotate(120 200 200)" opacity=".45"/>
    <circle cx="200" cy="200" r="120" stroke-dasharray="2 7" opacity=".5"/>
    <path d="M10 330 Q 60 290 110 330 T 210 330 T 310 330 T 410 330" opacity=".35"/>
    <path d="M10 350 Q 60 320 110 350 T 210 350 T 310 350 T 410 350" opacity=".2"/>
  </g>
  <circle cx="200" cy="200" r="34" fill="url(#mc)"/>
  <circle cx="200" cy="200" r="9" fill="#e8fbff"/>
  <circle cx="370" cy="200" r="6" fill="#3ee6ff"/><circle cx="115" cy="53" r="5" fill="#a78bfa"/><circle cx="115" cy="347" r="5" fill="#7cc4ff"/>
</svg>`;

export function creatorHero({ greeting = '', actions = '' } = {}) {
  return `<section class="creator-hero" aria-labelledby="creator-title">
    ${motifSVG}
    <div class="ch-kicker">${APP.name} · ${APP.tagline}</div>
    <h1 class="ch-title" id="creator-title"><span class="made">Made by</span> <span class="name">${CREATOR}</span></h1>
    <p class="ch-sub">${greeting || 'An interactive laboratory for science, mathematics and engineering — change a variable, watch the real result, and understand why.'}</p>
    <div class="ch-row"><span class="ch-pill">CBSE Class 9 focus</span><span class="ch-pill">Classes 6–12</span><span class="ch-pill">Works offline</span><span class="ch-pill">No sign-up</span></div>
    ${actions ? `<div class="ch-actions">${actions}</div>` : ''}
  </section>`;
}

export function creatorBadge(sub = 'Designer and developer of Sanskar’s Concept Lab') {
  return `<div class="creator-badge"><div class="mono-mark" aria-hidden="true">SAS</div>
    <div><div class="eyebrow" style="margin:0 0 4px">Creator</div><div class="cb-title">${CREDIT}</div><div class="muted small">${sub}</div></div></div>`;
}
