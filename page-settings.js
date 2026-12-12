import { icon } from './icons.js';
import { esc, $, $$, toast, confirmDialog, download, modal } from './ui.js';
import { getSettings, setSetting, replaceSettings, resetSettings, ACCENTS } from './settings.js';
import { exportAll, importAll, resetAll, validateBackup, storageEstimate, persistent } from './storage.js';
import { canPromptInstall, promptInstall, isStandalone, platform, INSTALL_STEPS, onInstallChange } from './pwa.js';
import { APP } from './brand.js';

const SW = { cyan: '#12cff0', violet: '#a78bfa', blue: '#60a5fa', emerald: '#34d399', amber: '#fbbf24', rose: '#fb7185' };

export default async function settingsPage(root) {
  const s = getSettings();
  const est = await storageEstimate();
  const plat = platform();
  root.innerHTML = `
    <div class="page-head"><div><div class="eyebrow">App</div><h1>Settings</h1><p>Preferences are stored on this device. Nothing is sent anywhere.</p></div></div>
    <div class="grid grid-2" style="align-items:start">
      <div class="stack">
        <section class="card stack" aria-labelledby="h-app"><h3 id="h-app" style="margin:0">Appearance</h3>
          <div><div class="label" style="margin-bottom:6px">Theme</div><div class="seg" id="theme">${[['dark', 'Dark'], ['light', 'Light'], ['system', 'Match device']].map(([v, l]) => `<button data-v="${v}" aria-pressed="${s.theme === v}">${l}</button>`).join('')}</div></div>
          <div><div class="label" style="margin-bottom:6px">Accent colour</div><div class="row" id="accent">${ACCENTS.map((a) => `<button class="icon-btn" data-v="${a}" aria-pressed="${s.accent === a}" aria-label="${a} accent" style="border:2px solid ${s.accent === a ? 'var(--text)' : 'transparent'}"><span style="width:22px;height:22px;border-radius:50%;background:${SW[a]};display:block"></span></button>`).join('')}</div></div>
          <div><div class="label" style="margin-bottom:6px">Motion</div><div class="seg" id="motion">${[['system', 'Match device'], ['reduced', 'Reduce motion'], ['full', 'Full']].map(([v, l]) => `<button data-v="${v}" aria-pressed="${s.motion === v}">${l}</button>`).join('')}</div>
            <p class="dim small" style="margin:6px 0 0">Reduces interface animations. Simulations still run when you press Play.</p></div>
        </section>
        <section class="card stack" aria-labelledby="h-learn"><h3 id="h-learn" style="margin:0">Learning</h3>
          <div class="field"><label for="lvl">My class</label><select id="lvl" class="select">${[6, 7, 8, 9, 10, 11, 12].map((l) => `<option value="${l}" ${s.level === l ? 'selected' : ''}>Class ${l}${l === 9 ? ' (default)' : ''}</option>`).join('')}</select>
            <p class="dim small" style="margin:0">Used to order recommendations on the Home page.</p></div>
          <div class="field"><label for="nm">Name for greetings (optional)</label><input id="nm" class="input" maxlength="40" value="${esc(s.name)}" placeholder="e.g. Sanskar"></div>
        </section>
        <section class="card stack" aria-labelledby="h-inst"><h3 id="h-inst" style="margin:0">Install Sanskar’s Concept Lab</h3><div id="install"></div></section>
      </div>
      <div class="stack">
        <section class="card stack" aria-labelledby="h-data"><h3 id="h-data" style="margin:0">Your data</h3>
          <p class="muted small" style="margin:0">Progress, notes, bookmarks, experiment runs and settings are saved in this browser (IndexedDB)${persistent ? '' : ' — <b>but this browser is blocking storage, so data will be lost when you close the tab</b>'}.${est?.usage != null ? ` Currently using about ${(est.usage / 1024).toFixed(0)} KB.` : ''}</p>
          <div class="callout info">Clearing your browser’s site data deletes your progress. Export a backup regularly, especially before changing phones.</div>
          <div class="row"><button class="btn btn-primary" id="exp">${icon('download')} Export backup (JSON)</button>
            <label class="btn" for="imp" style="cursor:pointer">${icon('upload')} Import backup</label><input type="file" id="imp" accept="application/json,.json" class="sr-only"></div>
          <hr style="border:0;border-top:1px solid var(--border);width:100%">
          <div class="row"><button class="btn btn-danger" id="rst">${icon('trash')} Reset all learning data</button><button class="btn btn-ghost" id="rsts">Reset settings only</button></div>
        </section>
        <section class="card stack"><h3 style="margin:0">Keyboard shortcuts</h3>
          <div class="table-wrap" style="max-height:none"><table class="data"><tbody>
            <tr><td>Open search</td><td><kbd>Ctrl</kbd> <kbd>K</kbd> or <kbd>/</kbd></td></tr><tr><td>Move through results</td><td><kbd>↑</kbd> <kbd>↓</kbd> <kbd>Enter</kbd></td></tr>
            <tr><td>Close dialog or menu</td><td><kbd>Esc</kbd></td></tr><tr><td>Save a note</td><td><kbd>Ctrl</kbd> <kbd>S</kbd></td></tr><tr><td>Adjust a slider</td><td><kbd>←</kbd> <kbd>→</kbd> / <kbd>Page Up</kbd></td></tr></tbody></table></div></section>
        <section class="card"><h3>About this build</h3><p class="muted small" style="margin:0">${APP.name} v${APP.version} (${APP.build}). <a href="#/about">About Sanskar’s Concept Lab →</a></p></section>
      </div>
    </div>`;

  const seg = (id, key) => $$(`#${id} button`, root).forEach((b) => b.onclick = () => { setSetting(key, b.dataset.v); $$(`#${id} button`, root).forEach((x) => x.setAttribute('aria-pressed', x === b)); });
  seg('theme', 'theme'); seg('motion', 'motion');
  $$('#accent button', root).forEach((b) => b.onclick = () => { setSetting('accent', b.dataset.v); $$('#accent button', root).forEach((x) => { x.setAttribute('aria-pressed', x === b); x.style.borderColor = x === b ? 'var(--text)' : 'transparent'; }); });
  $('#lvl', root).onchange = (e) => setSetting('level', +e.target.value);
  $('#nm', root).onchange = (e) => { setSetting('name', e.target.value.trim()); toast('Saved.', { type: 'success', timeout: 1500 }); };

  const drawInstall = () => {
    const box = $('#install', root);
    if (isStandalone()) { box.innerHTML = `<div class="callout ok"><b>Installed.</b> You are using Sanskar’s Concept Lab as an app. It works offline.</div>`; return; }
    const steps = INSTALL_STEPS[plat] || INSTALL_STEPS.other;
    box.innerHTML = `${canPromptInstall() ? `<button class="btn btn-primary" id="instBtn">${icon('download')} Install Sanskar’s Concept Lab</button><p class="dim small">Your browser supports one-tap installation.</p>` : ''}
      <p class="muted small" style="margin:${canPromptInstall() ? '8px' : '0'} 0 6px">${canPromptInstall() ? 'Or install manually' : 'How to install on this device'} (${esc(plat === 'other' ? 'your browser' : plat)}):</p>
      <ol class="prose small" style="padding-left:1.3em;margin:0">${steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
      <p class="dim small" style="margin:8px 0 0">Sanskar’s Concept Lab is a Progressive Web App, not an APK — it installs straight from the browser, with no app store needed.</p>`;
    $('#instBtn', root)?.addEventListener('click', async () => { const r = await promptInstall(); if (r === 'dismissed') toast('Installation cancelled.'); drawInstall(); });
  };
  drawInstall();
  const offInstall = onInstallChange(drawInstall);

  $('#exp', root).onclick = async () => {
    const data = await exportAll(getSettings());
    const d = new Date(); const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    download(`Sanskar’s Concept Lab-backup-${stamp}.json`, JSON.stringify(data, null, 2));
    toast('Backup downloaded.', { type: 'success' });
  };
  $('#imp', root).onchange = async (e) => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    let obj;
    try { obj = JSON.parse(await file.text()); } catch { toast('That file is not valid JSON.', { type: 'error', title: 'Import failed' }); return; }
    const errs = validateBackup(obj);
    if (errs.length) { modal({ title: 'Cannot import this file', body: `<ul class="prose">${errs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`, actions: [{ label: 'OK', variant: 'primary' }] }); return; }
    const counts = `${obj.data.notes.length} notes, ${obj.data.runs.length} runs, ${obj.data.events.length} activity records`;
    if (!(await confirmDialog({ title: 'Restore this backup?', message: `Exported ${new Date(obj.exportedAt).toLocaleString()} with ${counts}. This replaces all current data on this device.`, confirmLabel: 'Replace and restore', danger: true }))) return;
    try { await importAll(obj); if (obj.settings) replaceSettings(obj.settings); toast('Backup restored.', { type: 'success' }); setTimeout(() => location.reload(), 800); }
    catch (err) { toast(err.message, { type: 'error', title: 'Import failed' }); }
  };
  $('#rst', root).onclick = async () => {
    if (!(await confirmDialog({ title: 'Delete all learning data?', message: 'Progress, notes, bookmarks, experiment runs and achievements will be permanently removed from this device. Export a backup first if you might want them back.', confirmLabel: 'Delete everything', danger: true }))) return;
    await resetAll(); toast('All learning data deleted.', { type: 'success' });
  };
  $('#rsts', root).onclick = async () => { if (await confirmDialog({ title: 'Reset settings?', message: 'Theme, accent, class and name go back to defaults. Your learning data is not affected.', confirmLabel: 'Reset settings' })) { resetSettings(); toast('Settings reset.'); location.reload(); } };

  return { title: 'Settings', crumbs: [['Settings']], cleanup: offInstall };
}
