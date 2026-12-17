/**
 * Wallpaper surface. It follows modules/surfaces/Wallpaper.qml of Fukushima as it runs on a real system:
 *  - a header with the folder path and the fit chip,
 *  - a filmstrip: the focused thumbnail is large and lit, the neighbours shrink, dim and lose colour,
 *  - on the focused thumbnail: a resolution badge, and the per-screen picker at the upper right corner,
 *  - a legend: tap sets all screens, corner sets one screen, hold deletes.
 * Arrow keys and the wheel move the focus. A tap on a neighbour glides to it. A tap on the focused thumbnail
 * (or Enter) applies it. Fukushima applies a wallpaper with an awww "wave". The other effects are demo extras.
 *
 * The wallpapers, the screens and the folder are made up. Deleting a wallpaper here only removes it from this page until you reload.
 */
import { wallpapers, type Effect } from './theme';

/** Slot of a thumbnail by its distance from the focus: horizontal offset, scale, opacity, saturation. */
const SLOTS: Record<number, { x: number; sc: number; op: number; sat: number }> = {
  0: { x: 0, sc: 1, op: 1, sat: 1 },
  1: { x: 158, sc: 0.74, op: 0.82, sat: 0.6 },
  2: { x: 234, sc: 0.56, op: 0.52, sat: 0.35 },
  3: { x: 284, sc: 0.44, op: 0.24, sat: 0.2 },
};

const HOLD_MS = 1000;
const FITS = [
  { label: 'Cover', css: 'cover' },
  { label: 'Contain', css: 'contain' },
  { label: 'Stretch', css: '100% 100%' },
  { label: 'Center', css: 'auto' },
] as const;

/** Two example screens, drawn as small rectangles. Sizes are in logical pixels. */
const SCREENS = [
  { name: 'Screen 1', w: 20, h: 12 },
  { name: 'Screen 2', w: 14, h: 9 },
];

const SIZES = ['3840×2160', '2560×1440', '3840×2160', '5120×2880', '2560×1600', '3840×2160', '2560×1440', '3440×1440'];

export interface WallpaperApi {
  /** Mark a wallpaper as the applied one on Screen 1 and move the focus to it. */
  setApplied(id: string): void;
  onShow(): void;
  focusId(id: string): void;
}

export function initWallpaper(ctx: {
  apply: (id: string, effect: Effect) => void;
  isOpen: () => boolean;
}): WallpaperApi {
  const strip = document.getElementById('strip') as HTMLElement;
  const chips = document.getElementById('fx-chips')!;
  const fitBtn = document.getElementById('wpx-fit') as HTMLButtonElement;
  const legend = document.getElementById('wpx-legend')!;
  const setNote = document.getElementById('wpx-set')!;

  let list = wallpapers.map((w, i) => ({ ...w, size: SIZES[i % SIZES.length] }));
  let focus = 0;
  let applied = 0;
  let appliedOn2 = -1;
  let effect: Effect = 'wave';
  let fit = 0;
  let suppress = false;
  let holdTimer = 0;
  let thumbs: HTMLElement[] = [];

  function build(): void {
    strip.innerHTML = '';
    thumbs = list.map((w, i) => {
      const b = document.createElement('div');
      b.className = 'thumb';
      b.setAttribute('role', 'option');
      b.setAttribute('aria-label', w.name);
      b.style.backgroundImage = w.css;
      b.innerHTML = `
        <span class="tick" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg></span>
        <span class="res">${w.size}</span>
        <span class="mon"><span class="mon-lbl"></span>${SCREENS.map((s, k) => `<button type="button" class="mon-r" data-k="${k}" aria-label="Set on ${s.name} only" style="width:calc(${s.w} * var(--u));height:calc(${s.h} * var(--u))"></button>`).join('')}</span>
        <span class="hold" aria-hidden="true"></span>`;
      b.addEventListener('click', () => {
        if (suppress) { suppress = false; return; }
        if (i === focus) applyFocused(); else setFocus(i);
      });
      // Hold the focused thumbnail to delete it.
      b.addEventListener('pointerdown', (e) => {
        if (i !== focus || (e.target as HTMLElement).closest('.mon') || list.length <= 3) return;
        b.classList.add('holding');
        window.clearTimeout(holdTimer);
        holdTimer = window.setTimeout(() => {
          suppress = true;
          b.classList.remove('holding');
          removeFocused();
        }, HOLD_MS);
      });
      const cancel = (): void => { window.clearTimeout(holdTimer); b.classList.remove('holding'); };
      b.addEventListener('pointerup', cancel);
      b.addEventListener('pointerleave', cancel);
      b.addEventListener('pointercancel', cancel);
      // The per-screen picker.
      b.querySelectorAll<HTMLElement>('.mon-r').forEach((r) => {
        const k = Number(r.dataset.k);
        r.addEventListener('pointerenter', () => showSet(SCREENS[k].name, true));
        r.addEventListener('pointerleave', () => showSet('', false));
        r.addEventListener('click', (e) => {
          e.stopPropagation();
          if (i !== focus) { setFocus(i); return; }
          if (k === 0) applyFocused();
          else {
            appliedOn2 = i;
            layoutStrip();
            showSet(`${SCREENS[1].name} (not shown on this page)`, true);
            window.setTimeout(() => showSet('', false), 1600);
          }
        });
        r.addEventListener('pointerdown', (e) => e.stopPropagation());
      });
      strip.append(b);
      return b;
    });
    layoutStrip();
  }

  function showSet(name: string, on: boolean): void {
    legend.hidden = on;
    setNote.hidden = !on;
    setNote.textContent = on ? `set on ${name} only` : '';
  }

  function removeFocused(): void {
    list = list.filter((_, i) => i !== focus);
    applied = Math.min(applied, list.length - 1);
    if (appliedOn2 >= list.length) appliedOn2 = -1;
    focus = Math.min(focus, list.length - 1);
    build();
  }

  function setFocus(i: number): void {
    focus = Math.max(0, Math.min(list.length - 1, i));
    layoutStrip();
  }

  function applyFocused(): void {
    applied = focus;
    layoutStrip();
    ctx.apply(list[focus].id, effect);
  }

  function layoutStrip(): void {
    thumbs.forEach((t, i) => {
      const d = i - focus;
      const a = Math.abs(d);
      const slot = SLOTS[Math.min(a, 3)];
      const hidden = a > 3;
      const dir = d < 0 ? -1 : 1;
      t.style.setProperty('--x', String(dir * slot.x));
      t.style.setProperty('--sc', String(slot.sc));
      t.style.setProperty('--op', hidden ? '0' : String(slot.op));
      t.style.setProperty('--sat', String(slot.sat));
      t.style.zIndex = String(10 - a);
      t.tabIndex = d === 0 ? 0 : -1;
      t.setAttribute('aria-selected', String(d === 0));
      t.classList.toggle('is-applied', i === applied);
      t.classList.toggle('is-focus', d === 0);
      t.classList.toggle('is-on2', i === appliedOn2);
      t.style.pointerEvents = hidden ? 'none' : 'auto';
    });
  }

  /* Arrow keys, Enter and the wheel work while the surface is open. */
  document.addEventListener('keydown', (e) => {
    if (!ctx.isOpen()) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); setFocus(focus + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); setFocus(focus - 1); }
    else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); applyFocused(); }
  });

  let wheelLock = 0;
  strip.addEventListener('wheel', (e) => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(d) < 8) return;
    e.preventDefault();
    const now = performance.now();
    if (now - wheelLock < 140) return;
    wheelLock = now;
    setFocus(focus + (d > 0 ? 1 : -1));
  }, { passive: false });

  chips.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-fx]');
    if (!b) return;
    effect = b.dataset.fx as Effect;
    chips.querySelectorAll<HTMLElement>('button').forEach((c) => c.setAttribute('aria-checked', String(c === b)));
  });

  fitBtn.addEventListener('click', () => {
    fit = (fit + 1) % FITS.length;
    fitBtn.textContent = FITS[fit].label;
    document.dispatchEvent(new CustomEvent('fk:fit', { detail: FITS[fit].css }));
  });

  build();

  return {
    setApplied(id: string) {
      const i = list.findIndex((w) => w.id === id);
      if (i < 0) return;
      applied = i;
      focus = i;
      layoutStrip();
    },
    onShow() { layoutStrip(); },
    focusId(id: string) {
      const i = list.findIndex((w) => w.id === id);
      if (i >= 0) setFocus(i);
    },
  };
}
