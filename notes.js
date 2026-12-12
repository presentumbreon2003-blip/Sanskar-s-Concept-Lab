import { icon } from './icons.js';
import { esc, $, timeAgo, confirmDialog, toast, emptyState } from './ui.js';
import { listNotes, getNote, saveNote, deleteNote } from './storage.js';
import { itemById, itemRoute } from './catalog.js';
import { navigate } from './router.js';

export default async function notes(root, { params, query }) {
  const all = await listNotes();
  const editing = params.id ? (params.id === 'new' ? {} : await getNote(params.id)) : null;

  if (params.id && !editing) {
    root.innerHTML = emptyState({ icon: 'note', title: 'Note not found', text: 'It may have been deleted.', action: '<a class="btn btn-primary" href="#/notes">All notes</a>' });
    return { title: 'Note not found', crumbs: [['Notes', '#/notes'], ['Not found']] };
  }

  if (editing) {
    const ref = editing.ref || query.ref || null, item = ref && itemById(ref);
    root.innerHTML = `
      <div class="page-head"><div><div class="eyebrow">Notes</div><h1>${editing.id ? 'Edit note' : 'New note'}</h1>
        ${editing.updated ? `<p>Last saved ${timeAgo(editing.updated)}</p>` : ''}</div>
        <div class="row">${editing.id ? `<button class="btn btn-danger" id="del">${icon('trash')} Delete</button>` : ''}<a class="btn" href="#/notes">Cancel</a><button class="btn btn-primary" id="save">${icon('check')} Save</button></div></div>
      <div class="card stack" style="max-width:900px">
        <div class="field"><label for="t">Title</label><input id="t" class="input" value="${esc(editing.title || '')}" placeholder="e.g. Equations of motion summary"></div>
        <div class="field"><label for="b">Note</label><textarea id="b" class="textarea" style="min-height:360px" placeholder="Write freely. Notes are saved on this device and included in your backup.">${esc(editing.body || '')}</textarea></div>
        ${item ? `<p class="dim small" style="margin:0">Linked to <a href="${itemRoute(item)}">${esc(item.title)}</a></p>` : ''}
        <p class="dim small" style="margin:0"><kbd>Ctrl</kbd> + <kbd>S</kbd> saves.</p>
      </div>`;
    const save = async () => {
      const body = $('#b').value;
      if (!body.trim() && !$('#t').value.trim()) { toast('The note is empty.', { type: 'warning' }); return; }
      const n = await saveNote({ ...editing, title: $('#t').value, body, ref });
      toast('Note saved.', { type: 'success', timeout: 1800 });
      if (!editing.id) navigate(`#/notes/${n.id}`, { replace: true }); else editing.updated = n.updated;
      Object.assign(editing, n);
    };
    $('#save').onclick = save;
    $('#del')?.addEventListener('click', async () => {
      if (await confirmDialog({ title: 'Delete this note?', message: 'This cannot be undone (unless you have a backup).', confirmLabel: 'Delete note', danger: true })) { await deleteNote(editing.id); toast('Note deleted.'); navigate('#/notes'); }
    });
    const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); } };
    document.addEventListener('keydown', onKey);
    if (!editing.id) $('#t').focus();
    return { title: editing.title || 'New note', crumbs: [['Notes', '#/notes'], [editing.title || 'New note']], cleanup: () => document.removeEventListener('keydown', onKey) };
  }

  root.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">My space</div><h1>Notes</h1><p>Your own notes, saved on this device. Notes added from an experiment are linked back to it.</p></div>
      <a class="btn btn-primary" href="#/notes/new">${icon('plus')} New note</a></div>
    ${all.length ? `<div class="field" style="max-width:420px;margin-bottom:var(--sp-4)"><label for="nq" class="sr-only">Filter notes</label><input id="nq" class="input" type="search" placeholder="Filter notes…"></div><div class="grid grid-auto" id="nl"></div>`
      : emptyState({ icon: 'note', title: 'No notes yet', text: 'Capture definitions, results and questions as you experiment. Use “Add note” on any experiment or start one here.', action: '<a class="btn btn-primary" href="#/notes/new">Write your first note</a>' })}`;
  const nl = $('#nl', root);
  const draw = (t = '') => {
    if (!nl) return;
    const list = all.filter((n) => !t || `${n.title} ${n.body}`.toLowerCase().includes(t.toLowerCase()));
    nl.innerHTML = list.map((n) => { const it = n.ref && itemById(n.ref); return `<a class="card card-link" href="#/notes/${n.id}" style="display:flex;flex-direction:column;gap:8px">
      <h3 style="margin:0;font-size:var(--fs-md)">${esc(n.title)}</h3><p class="muted small" style="margin:0;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden">${esc(n.body)}</p>
      <div class="meta" style="margin-top:auto">${timeAgo(n.updated)}${it ? ` · ${esc(it.title)}` : ''}</div></a>`; }).join('') || `<p class="muted">No notes match “${esc(t)}”.</p>`;
  };
  $('#nq', root)?.addEventListener('input', (e) => draw(e.target.value));
  draw();
  return { title: 'Notes', crumbs: [['Notes']] };
}
