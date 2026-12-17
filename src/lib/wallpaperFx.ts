/**
 * Wallpaper transitions on the desktop layers.
 *
 * wave  The real one. awww uses it in Fukushima: a wavy front that sweeps across at an angle of 30 degrees.
 * grow  A circle that grows from the centre.
 * wipe  A straight wipe from the left.
 * fade  A cross-fade.
 * none  An instant swap.
 *
 * Each layer is a full-screen element with the class .wp. The class .on shows the layer.
 * A running transition is finished at once when a new one starts, so quick picks always end on the last pick.
 */
import type { Effect } from './theme';

const DURATION: Record<Effect, number> = { wave: 1300, grow: 1000, wipe: 900, fade: 1200, none: 0 };

const ease = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** The clip-path polygon for the wave, at progress p (0 to 1). Sizes are in pixels of the layer. */
function wavePolygon(w: number, h: number, p: number): string {
  const theta = (30 * Math.PI) / 180;
  const dx = Math.cos(theta);
  const dy = Math.sin(theta);
  const nx = -dy;
  const ny = dx;
  const L = w * Math.abs(dx) + h * Math.abs(dy); // extent along the sweep
  const M = w * Math.abs(nx) + h * Math.abs(ny); // extent across it
  const amp = Math.min(70, L * 0.06);
  const front = -L / 2 - amp * 2 + (L + amp * 4) * p;
  const cx = w / 2;
  const cy = h / 2;
  const pts: string[] = [];
  const steps = 72;
  for (let k = 0; k <= steps; k++) {
    const u = -M / 2 + (M * k) / steps;
    const g = front + amp * Math.sin(u / 46 + p * 7) * Math.sin(Math.PI * Math.min(1, p * 1.3));
    pts.push(`${(cx + dx * g + nx * u).toFixed(1)}px ${(cy + dy * g + ny * u).toFixed(1)}px`);
  }
  const back = -L / 2 - amp * 4;
  pts.push(`${(cx + dx * back + nx * (M / 2)).toFixed(1)}px ${(cy + dy * back + ny * (M / 2)).toFixed(1)}px`);
  pts.push(`${(cx + dx * back + nx * (-M / 2)).toFixed(1)}px ${(cy + dy * back + ny * (-M / 2)).toFixed(1)}px`);
  return `polygon(${pts.join(',')})`;
}

export function createWallpaperFx(layers: HTMLElement[]) {
  let current: HTMLElement | null = layers.find((l) => l.classList.contains('on')) ?? layers[0] ?? null;
  let raf = 0;
  let finish: (() => void) | null = null;

  function clear(el: HTMLElement): void {
    el.style.clipPath = '';
    el.style.zIndex = '';
    el.style.opacity = '';
    el.style.transition = '';
  }

  function settle(next: HTMLElement): void {
    layers.forEach((l) => {
      l.classList.toggle('on', l === next);
      if (l !== next) clear(l);
    });
    next.style.transition = 'none';
    next.classList.add('on');
    clear(next);
    current = next;
  }

  return function show(id: string, effect: Effect): void {
    const next = layers.find((l) => l.dataset.id === id);
    if (!next || next === current) return;

    // Finish a running transition first.
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (finish) { finish(); finish = null; }

    if (effect === 'none') {
      settle(next);
      return;
    }
    if (effect === 'fade') {
      layers.forEach((l) => l.classList.toggle('on', l === next));
      current = next;
      return;
    }

    const stage = next.parentElement!;
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const from = current;
    // The new layer is drawn on top of the old one and revealed by a clip-path.
    next.style.transition = 'none';
    next.style.opacity = '1';
    next.style.zIndex = '2';
    if (from) from.style.zIndex = '1';
    next.style.clipPath = effect === 'wave' ? wavePolygon(w, h, 0) : effect === 'grow' ? 'circle(0px at 50% 50%)' : 'inset(0 100% 0 0)';

    const t0 = performance.now();
    const dur = DURATION[effect];
    finish = () => settle(next);

    const step = (now: number): void => {
      const p = Math.min(1, (now - t0) / dur);
      const e = ease(p);
      if (effect === 'wave') next.style.clipPath = wavePolygon(w, h, e);
      else if (effect === 'grow') next.style.clipPath = `circle(${(Math.hypot(w, h) / 2) * e}px at 50% 50%)`;
      else next.style.clipPath = `inset(0 ${(1 - e) * 100}% 0 0)`;
      if (p < 1) raf = requestAnimationFrame(step);
      else { raf = 0; finish = null; settle(next); }
    };
    raf = requestAnimationFrame(step);
  };
}
