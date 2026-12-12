// Shared card renderers used across pages.
import { icon } from './icons.js';
import { esc, timeAgo } from './ui.js';
import { subjectById, itemRoute } from './catalog.js';

export function expCard(item, prog = null, { compact = false } = {}) {
  const subj = subjectById(item.subject);
  const planned = item.status !== 'ready';
  const status = planned ? `<span class="badge">Phase ${item.phase || '—'}</span>`
    : prog?.completed ? `<span class="badge badge-success">${icon('check', '').replace('<svg', '<svg width="12" height="12"')} Completed</span>`
    : prog ? `<span class="badge badge-accent">In progress</span>` : `<span class="badge badge-violet">New</span>`;
  return `<a class="card card-link exp-card" href="${itemRoute(item)}" ${planned ? 'aria-describedby="planned-note"' : ''}>
    <div class="card-title-row"><span class="exp-ico" style="${planned ? 'opacity:.6' : ''}">${icon(item.icon)}</span>${status}</div>
    <div><h3 style="margin-bottom:6px">${esc(item.title)}</h3>${compact ? '' : `<p>${esc(item.summary)}</p>`}</div>
    <div class="exp-foot meta"><span style="color:${subj.color}">●</span> ${esc(subj.short)} · ${esc(item.category)} · Class ${item.level}${prog?.lastOpened ? ` · ${timeAgo(prog.lastOpened)}` : ''}</div>
  </a>`;
}

export function subjectTile(s, done = 0, total = 0) {
  return `<a class="subject-tile" href="${s.route}"><span class="sw" style="background:${s.color}22;color:${s.color}">${icon(s.icon)}</span>
    <div style="min-width:0"><b>${esc(s.name)}</b><small>${total ? `${done}/${total} completed` : `Coming in phase ${s.phase}`}</small></div></a>`;
}
