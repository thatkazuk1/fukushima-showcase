/**
 * Font surface and Update surface. They follow the live app:
 *  - Font: 字 FONT with a back chevron, a search field (探, "search fonts"), then a list.
 *    The first row is "System default (Inter)". Each row shows its own family. A tap applies the family to the pill.
 *  - Update: 更 UPDATE with a back chevron and one row, "Check for updates", with a download glyph.
 * The families are common ones that most systems have, so the list can look different on your system.
 * The update check is a demo. It never reaches a network.
 */

const FONTS = [
  { name: 'System default (Inter)', css: '' },
  { name: 'Georgia', css: "Georgia, 'Times New Roman', serif" },
  { name: 'Times New Roman', css: "'Times New Roman', Times, serif" },
  { name: 'Arial', css: 'Arial, Helvetica, sans-serif' },
  { name: 'Verdana', css: 'Verdana, Geneva, sans-serif' },
  { name: 'Trebuchet MS', css: "'Trebuchet MS', Helvetica, sans-serif" },
  { name: 'Courier New', css: "'Courier New', Courier, monospace" },
  { name: 'Monospace', css: 'ui-monospace, Menlo, monospace' },
  { name: 'Cursive', css: 'cursive' },
  { name: 'Zen Kaku Gothic New', css: "'Zen Kaku Gothic New', sans-serif" },
];

export interface FontApi {
  onShow(): void;
}

export function initFont(ctx: { relayout: () => void; target: HTMLElement }): FontApi {
  const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
  const input = $<HTMLInputElement>('fn-input');
  const list = $('fn-list');
  const empty = $('fn-empty');
  let sel = 0;

  const esc = (s: string): string => s.replace(/"/g, '&quot;');
  const shown = (): number[] => {
    const q = input.value.trim().toLowerCase();
    return FONTS.map((_, i) => i).filter((i) => !q || FONTS[i].name.toLowerCase().includes(q));
  };

  function paint(): void {
    const idx = shown();
    empty.hidden = idx.length > 0;
    list.hidden = idx.length === 0;
    list.innerHTML = idx
      .map((i) => `<li><button type="button" class="fn-row${i === sel ? ' on' : ''}" data-i="${i}" style="font-family:${esc(FONTS[i].css || 'inherit')}">${FONTS[i].name}</button></li>`)
      .join('');
    ctx.relayout();
  }

  list.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.fn-row');
    if (!b) return;
    sel = Number(b.dataset.i);
    if (FONTS[sel].css) ctx.target.style.setProperty('--font', FONTS[sel].css);
    else ctx.target.style.removeProperty('--font');
    paint();
  });
  input.addEventListener('input', paint);
  input.addEventListener('keydown', (e) => e.stopPropagation());

  paint();
  return {
    onShow() {
      input.value = '';
      paint();
      window.setTimeout(() => input.focus({ preventScroll: true }), 120);
    },
  };
}

export function initUpdate(): void {
  const btn = document.getElementById('up-check') as HTMLButtonElement;
  const label = document.getElementById('up-label')!;
  let busy = false;
  btn.addEventListener('click', () => {
    if (busy) return;
    busy = true;
    btn.classList.add('busy');
    label.textContent = 'Checking...';
    window.setTimeout(() => {
      btn.classList.remove('busy');
      label.textContent = 'Up to date. This is a demo.';
      window.setTimeout(() => { label.textContent = 'Check for updates'; busy = false; }, 2600);
    }, 1200);
  });
}
