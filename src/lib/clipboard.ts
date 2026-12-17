/**
 * Clipboard surface. It follows modules/surfaces/Clipboard.qml of Fukushima:
 *  - a search field (kanji 控, "Search clipboard") with a counter "shown / total" and a 掃 button,
 *  - a hairline under the field. Holding 掃 for one second wipes the history. The hairline shows the progress,
 *  - rows of 28 px for text and 44 px for images. The selected row has a frame and a return glyph.
 *    A row under the pointer shows a cross that deletes it. Ctrl+X deletes the selected row,
 *  - the arrow keys move the selection, and Return copies the selected entry and closes the surface.
 * This surface was built from the QML source, not from a capture of the running app, because the real history is private.
 * TODO: Compare it with the running app when you can share a capture that holds no private data.
 * All entries are examples. Nothing is copied.
 */
import { wallpapers } from './theme';

interface Entry { text: string; image?: { label: string; size: string; css: string } }

const START: Entry[] = [
  { text: 'npm run build && npm run preview' },
  { text: 'https://example.com/docs/getting-started' },
  { text: '', image: { label: 'Image', size: '1920×1080 · 214 KB', css: wallpapers[0].css } },
  { text: 'Meeting notes: move the review to Thursday at 14:00' },
  { text: 'git switch -c feature/example-branch' },
  { text: '#3a7bd5' },
  { text: '', image: { label: 'Image', size: '800×600 · 62 KB', css: wallpapers[4].css } },
  { text: 'sudo systemctl restart example.service' },
  { text: 'Thank you for the quick reply. I will send the files tomorrow.' },
  { text: '192.168.1.24' },
];

const HOLD_MS = 1000;

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export interface ClipboardApi {
  onShow(): void;
}

export function initClipboard(ctx: { relayout: () => void; close: () => void }): ClipboardApi {
  const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
  const input = $<HTMLInputElement>('cb-input');
  const count = $('cb-count');
  const list = $('cb-list');
  const empty = $('cb-empty');
  const wipe = $<HTMLButtonElement>('cb-wipe');
  const sweep = $('cb-sweep');
  const note = $('cb-note');

  let all: Entry[] = START.slice();
  let sel = 0;
  let holdTimer = 0;
  let holdStart = 0;
  let raf = 0;

  const results = (): Entry[] => {
    const q = input.value.trim().toLowerCase();
    if (!q) return all;
    return all.filter((e) => (e.image ? `${e.image.label} ${e.image.size}` : e.text).toLowerCase().includes(q));
  };

  function paint(): void {
    const r = results();
    sel = Math.max(0, Math.min(sel, r.length - 1));
    count.textContent = `${r.length} / ${all.length}`;
    empty.hidden = r.length > 0;
    empty.textContent = input.value.trim() ? 'No matches' : 'History empty';
    list.hidden = r.length === 0;
    list.innerHTML = r
      .map((e, i) => {
        const on = i === sel;
        const thumb = e.image ? `<span class="cb-thumb" style="background-image:${e.image.css}"></span>` : '';
        const label = e.image ? e.image.label : esc(e.text);
        const size = e.image ? `<span class="cb-size">${e.image.size}</span>` : '';
        return `<li class="cb-row${on ? ' on' : ''}${e.image ? ' img' : ''}" role="option" aria-selected="${on}" data-i="${i}">${thumb}<span class="cb-t">${label}</span>${size}<span class="cb-tail"><i class="cb-ret">↵</i><button type="button" class="cb-x" tabindex="-1" aria-label="Delete this entry">✕</button></span></li>`;
      })
      .join('');
    const onRow = list.querySelector<HTMLElement>('.on');
    if (onRow) {
      // Scroll only the list. scrollIntoView would also move the page.
      if (onRow.offsetTop < list.scrollTop) list.scrollTop = onRow.offsetTop;
      else if (onRow.offsetTop + onRow.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = onRow.offsetTop + onRow.offsetHeight - list.clientHeight;
    }
    ctx.relayout();
  }

  function remove(i: number): void {
    const e = results()[i];
    if (!e) return;
    all = all.filter((x) => x !== e);
    paint();
  }

  function activate(): void {
    const e = results()[sel];
    if (!e) return;
    note.textContent = 'Would copy this entry. This is a demo. Nothing is copied.';
    ctx.close();
  }

  input.addEventListener('input', () => { sel = 0; paint(); });
  input.addEventListener('keydown', (e) => {
    e.stopPropagation();
    const n = results().length;
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(n - 1, sel + 1); paint(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); paint(); }
    else if (e.key === 'Enter') { e.preventDefault(); activate(); }
    else if (e.key === 'x' && e.ctrlKey && input.selectionStart === input.selectionEnd) { e.preventDefault(); remove(sel); }
    else if (e.key === 'Escape') ctx.close();
  });

  list.addEventListener('pointermove', (e) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>('.cb-row');
    if (row && Number(row.dataset.i) !== sel) {
      sel = Number(row.dataset.i);
      list.querySelectorAll('.cb-row').forEach((r) => {
        const on = r === row;
        r.classList.toggle('on', on);
        r.setAttribute('aria-selected', String(on));
      });
    }
  });
  list.addEventListener('click', (e) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>('.cb-row');
    if (!row) return;
    const i = Number(row.dataset.i);
    if ((e.target as HTMLElement).closest('.cb-x')) { remove(i); return; }
    sel = i;
    activate();
  });

  /* Hold the wipe button for one second. The hairline fills while you hold it. */
  function frame(): void {
    const p = Math.min(1, (performance.now() - holdStart) / HOLD_MS);
    sweep.style.width = `${p * 100}%`;
    if (p < 1) raf = requestAnimationFrame(frame);
  }
  function cancel(): void {
    window.clearTimeout(holdTimer);
    cancelAnimationFrame(raf);
    sweep.style.width = '0';
    wipe.classList.remove('holding');
  }
  wipe.addEventListener('pointerdown', () => {
    holdStart = performance.now();
    wipe.classList.add('holding');
    raf = requestAnimationFrame(frame);
    holdTimer = window.setTimeout(() => { cancel(); all = []; paint(); }, HOLD_MS);
  });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel'] as const) wipe.addEventListener(ev, cancel);

  paint();
  return {
    onShow() {
      all = all.length ? all : START.slice();
      input.value = '';
      sel = 0;
      note.textContent = 'Hold 掃 to wipe the history.';
      paint();
      window.setTimeout(() => input.focus({ preventScroll: true }), 120);
    },
  };
}
