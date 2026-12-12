// Shared UI primitives: escaping, formatting, toasts, modals, confirmation dialogs.
import { icon } from './icons.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

/** Format a number for display with sensible precision and no "-0". */
export function fmt(v, digits = 2) {
  if (v == null || Number.isNaN(v)) return '—';
  if (!Number.isFinite(v)) return v > 0 ? '∞' : '−∞';
  const a = Math.abs(v);
  if (a !== 0 && (a >= 1e6 || a < 1e-3)) return v.toExponential(2).replace('e', '×10^').replace('+', '');
  const s = v.toFixed(digits);
  return /^-0\.?0*$/.test(s) ? s.slice(1) : s;
}
export const fmtSigned = (v, d = 2) => (v > 0 ? '+' : '') + fmt(v, d);

export function timeAgo(ts) {
  if (!ts) return '';
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  const m = Math.round(s / 60); if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24); if (d < 7) return `${d} day${d > 1 ? 's' : ''} ago`;
  return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
export function duration(ms) {
  const m = Math.round(ms / 60000);
  if (m < 1) return '< 1 min';
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}

/* ---------- Toasts ---------- */
let toastRoot;
export function toast(message, { title = '', type = 'info', timeout = 4000, actions = [] } = {}) {
  if (!toastRoot) {
    toastRoot = el('<div class="toasts" role="region" aria-label="Notifications" aria-live="polite"></div>');
    document.body.append(toastRoot);
  }
  const t = el(`<div class="toast ${type}" role="status">
    <div class="t-body">${title ? `<b>${esc(title)}</b>` : ''}<span>${esc(message)}</span>
      ${actions.length ? '<div class="t-actions"></div>' : ''}</div>
    <button class="icon-btn" aria-label="Dismiss notification" style="width:28px;height:28px">${icon('x')}</button></div>`);
  const close = () => t.remove();
  t.querySelector('button').onclick = close;
  actions.forEach((a) => {
    const b = el(`<button class="btn btn-sm ${a.primary ? 'btn-primary' : ''}">${esc(a.label)}</button>`);
    b.onclick = () => { a.onClick?.(); close(); };
    t.querySelector('.t-actions').append(b);
  });
  toastRoot.append(t);
  if (timeout) setTimeout(close, timeout);
  return close;
}

/* ---------- Modal ---------- */
export function modal({ title, body, actions = [], className = '', onClose, labelledBy } = {}) {
  const prevFocus = document.activeElement;
  const root = el(`<div class="modal-root"><div class="modal ${className}" role="dialog" aria-modal="true" ${title ? 'aria-labelledby="modal-title"' : labelledBy ? `aria-label="${esc(labelledBy)}"` : ''}>
    ${title ? `<div class="modal-head"><h2 id="modal-title">${esc(title)}</h2><button class="icon-btn" data-close aria-label="Close dialog">${icon('x')}</button></div>` : ''}
    <div class="modal-body"></div>${actions.length ? '<div class="modal-actions"></div>' : ''}</div></div>`);
  const box = root.querySelector('.modal');
  const bodyEl = root.querySelector('.modal-body');
  if (typeof body === 'string') bodyEl.innerHTML = body; else if (body) bodyEl.append(body);
  let closed = false;
  const close = (result) => {
    if (closed) return; closed = true;
    root.remove(); document.removeEventListener('keydown', onKey, true);
    prevFocus?.focus?.(); onClose?.(result);
  };
  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key === 'Tab') { // focus trap
      const f = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', box).filter((n) => !n.disabled && n.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  document.addEventListener('keydown', onKey, true);
  root.addEventListener('mousedown', (e) => { if (e.target === root) close(); });
  root.querySelector('[data-close]')?.addEventListener('click', () => close());
  actions.forEach((a) => {
    const b = el(`<button class="btn ${a.variant ? 'btn-' + a.variant : ''}">${esc(a.label)}</button>`);
    b.onclick = async () => { const r = a.onClick ? await a.onClick() : a.value; if (r !== false) close(a.value ?? r); };
    root.querySelector('.modal-actions').append(b);
  });
  document.body.append(root);
  requestAnimationFrame(() => (box.querySelector('[autofocus], input, textarea, .modal-actions .btn-primary, button') || box).focus());
  return { root, box, close };
}

export function confirmDialog({ title = 'Are you sure?', message = '', confirmLabel = 'Confirm', danger = false } = {}) {
  return new Promise((resolve) => {
    modal({
      title, body: `<p class="muted">${esc(message)}</p>`,
      actions: [{ label: 'Cancel', value: false }, { label: confirmLabel, variant: danger ? 'danger' : 'primary', value: true }],
      onClose: (r) => resolve(!!r),
    });
  });
}

export function emptyState({ icon: ic = 'sparkle', title, text, action = '' }) {
  return `<div class="empty">${icon(ic)}<h3>${esc(title)}</h3><p>${esc(text)}</p>${action}</div>`;
}

export function download(filename, text, type = 'application/json') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = el(`<a href="${url}" download="${esc(filename)}"></a>`);
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
