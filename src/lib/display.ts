/**
 * Display surface. It follows the display card of Fukushima as it runs on a real system:
 *  - a header with a gear button,
 *  - a Brightness slider, and a Colour section with a vibrance slider,
 *  - Resolution scale chips (1x to 2x),
 *  - two face buttons: Night light and Keep awake,
 *  - a list of displays with a check mark on the chosen one.
 * In this demo the sliders and Night light change how the wallpaper looks on this page. Nothing reaches a real screen.
 * TODO: Compare the section names and the order with the live app on the next lap.
 */

const SCALES = ['1×', '1.25×', '1.5×', '1.75×', '2×'];
const SCREENS = [
  { name: 'Screen 1', note: '2560×1440 · 144 Hz' },
  { name: 'Screen 2', note: '1920×1080 · 60 Hz' },
];

export interface DisplayApi {
  onShow(): void;
  /** The story dims the screen and switches Night light on. */
  set(brightness: number, night: boolean): void;
}

export function initDisplay(ctx: { relayout: () => void }): DisplayApi {
  const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
  const bright = $<HTMLInputElement>('ds-bright');
  const vib = $<HTMLInputElement>('ds-vib');
  const brightPct = $('ds-bright-pct');
  const vibPct = $('ds-vib-pct');
  const scale = $('ds-scale');
  const night = $<HTMLButtonElement>('ds-night');
  const awake = $<HTMLButtonElement>('ds-awake');
  const list = $('ds-list');

  let scaleIdx = 0;
  let screen = 0;

  function apply(): void {
    document.dispatchEvent(new CustomEvent('fk:display', {
      detail: { brightness: Number(bright.value) / 100, vibrance: Number(vib.value) / 100, night: night.getAttribute('aria-pressed') === 'true' },
    }));
  }

  function slider(el: HTMLInputElement, out: HTMLElement): void {
    const paint = (): void => { el.style.setProperty('--p', `${el.value}%`); out.textContent = `${el.value}%`; };
    el.addEventListener('input', () => { paint(); apply(); });
    paint();
  }
  slider(bright, brightPct);
  slider(vib, vibPct);

  function paintScale(): void {
    scale.innerHTML = SCALES.map((s, i) => `<button type="button" role="radio" aria-checked="${i === scaleIdx}" data-i="${i}">${s}</button>`).join('');
  }
  scale.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-i]');
    if (!b) return;
    scaleIdx = Number(b.dataset.i);
    paintScale();
  });

  for (const b of [night, awake]) {
    b.addEventListener('click', () => {
      b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
      apply();
    });
  }

  function paintList(): void {
    list.innerHTML = SCREENS.map((s, i) => `<button type="button" class="snd-dev${i === screen ? ' on' : ''}" role="radio" aria-checked="${i === screen}" data-i="${i}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg><span>${s.name} <small>${s.note}</small></span><svg class="snd-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg></button>`).join('');
  }
  list.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.snd-dev');
    if (!b) return;
    screen = Number(b.dataset.i);
    paintList();
  });

  paintScale();
  paintList();
  return {
    onShow: () => ctx.relayout(),
    set(brightness: number, nightOn: boolean) {
      bright.value = String(Math.round(brightness * 100));
      bright.style.setProperty('--p', `${bright.value}%`);
      brightPct.textContent = `${bright.value}%`;
      night.setAttribute('aria-pressed', String(nightOn));
      apply();
    },
  };
}
