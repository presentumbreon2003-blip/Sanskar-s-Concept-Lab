import { icon } from './icons.js';
import { emptyState, $$, toast } from './ui.js';
import { expCard } from './cards.js';
import { getBookmarks, getProgress, toggleBookmark } from './storage.js';
import { itemById } from './catalog.js';

export default async function bookmarks(root) {
  const draw = async () => {
    const [bms, prog] = await Promise.all([getBookmarks(), getProgress()]);
    const items = bms.map((b) => itemById(b.id)).filter(Boolean);
    root.innerHTML = `
      <div class="page-head"><div><div class="eyebrow">My space</div><h1>Bookmarks</h1><p>Experiments you have saved for quick access. Use the bookmark button on any experiment to add it here.</p></div></div>
      ${items.length ? `<div class="grid grid-auto">${items.map((i) => `<div style="position:relative">${expCard(i, prog[i.id])}<button class="icon-btn" data-rm="${i.id}" aria-label="Remove ${i.title} from bookmarks" style="position:absolute;right:10px;bottom:10px">${icon('trash')}</button></div>`).join('')}</div>`
        : emptyState({ icon: 'bookmark', title: 'No bookmarks yet', text: 'Open an experiment and press “Bookmark” to keep it here.', action: '<a class="btn btn-primary" href="#/explore">Explore experiments</a>' })}`;
    $$('[data-rm]', root).forEach((b) => b.onclick = async () => { await toggleBookmark(b.dataset.rm); toast('Removed from bookmarks.', { timeout: 1800 }); draw(); });
  };
  await draw();
  return { title: 'Bookmarks', crumbs: [['Bookmarks']] };
}
