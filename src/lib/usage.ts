/**
 * Usage surface. It recreates modules/surfaces/UsageSurface.qml of Fukushima:
 * one ring gauge for each AI provider. The outer ring is the weekly window. The inner ring is the 5 hour window.
 * The ring colour follows the load: normal, flame from 80, vermilion from 95.
 * A provider with no data shows an empty ring and the words "no data".
 *
 * The providers and the numbers here are made up. The real app only reads a local file that a collector writes.
 */

interface Win {
  label: string;
  pct: number;
  /** Seconds until the window resets. */
  resetIn: number;
}

interface Provider {
  name: string;
  plan: string;
  mark: string;
  hue: number;
  /** The reader can change the load of this provider with the slider. */
  live: boolean;
  five: Win | null;
  week: Win | null;
  reason?: string;
}

const H = 3600;
const PROVIDERS: Provider[] = [
  {
    name: 'Alpha', plan: 'Pro', mark: 'A', hue: 18, live: true,
    five: { label: '5h', pct: 38, resetIn: 3 * H + 12 * 60 },
    week: { label: '7d', pct: 54, resetIn: 4 * 86400 + 6 * H },
  },
  {
    name: 'Beta', plan: 'Max', mark: 'B', hue: 215, live: true,
    five: { label: '5h', pct: 83, resetIn: 1 * H + 40 * 60 },
    week: { label: '7d', pct: 71, resetIn: 2 * 86400 + 9 * H },
  },
  {
    name: 'Gamma', plan: '', mark: 'G', hue: 150, live: false,
    five: null, week: null, reason: 'Not signed in. The collector has no data for this provider.',
  },
];

function short(sec: number): string {
  if (sec <= 0) return 'due';
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${Math.max(1, m)}m`;
}

const tint = (pct: number): string => (pct >= 95 ? 'var(--flame-core)' : pct >= 80 ? 'var(--flame-ink)' : 'var(--cream)');

/** Ring geometry. It is the same as components/RingGauge.qml: size 70, stroke 5.5. */
const SIZE = 70;
const STROKE = 5.5;
const GAP = Math.max(2, STROKE * 0.55);
const R1 = SIZE / 2 - STROKE / 2;
const R2 = R1 - STROKE - GAP;
const C1 = 2 * Math.PI * R1;
const C2 = 2 * Math.PI * R2;

export interface UsageApi {
  onShow(): void;
  setLoad(value: number): void;
}

export function initUsage(ctx: { relayout: () => void }): UsageApi {
  const cards = document.getElementById('u-cards')!;
  const slider = document.getElementById('u-load') as HTMLInputElement;
  const loadOut = document.getElementById('u-load-v')!;
  const tip = document.getElementById('u-tip')!;
  let extra = 0; // percentage points that the slider adds

  const pct = (w: Win | null, live: boolean): number => (w ? Math.min(100, Math.round(w.pct + (live ? extra : 0))) : -1);

  cards.innerHTML = PROVIDERS.map(
    (p, i) => `
    <div class="u-card" tabindex="0" data-i="${i}" role="group" aria-label="${p.name}">
      <div class="u-ringbox">
        <svg viewBox="0 0 ${SIZE} ${SIZE}" class="u-ring" aria-hidden="true">
          <circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${R1}" class="trk" stroke-width="${STROKE}"/>
          <circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${R1}" class="arc o" stroke-width="${STROKE}" stroke-dasharray="${C1}" stroke-dashoffset="${C1}"/>
          <circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${R2}" class="trk" stroke-width="${STROKE}"/>
          <circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${R2}" class="arc n" stroke-width="${STROKE}" stroke-dasharray="${C2}" stroke-dashoffset="${C2}"/>
        </svg>
        <b class="u-mid">–</b>
      </div>
      <p class="u-name"><i class="u-mark" style="--h:${p.hue}">${p.mark}</i>${p.name}</p>
      <p class="u-plan"></p>
      <p class="u-line l5"><span>5h</span><b></b><em></em></p>
      <p class="u-line l7"><span>7d</span><b></b><em></em></p>
    </div>`,
  ).join('');

  const els = Array.from(cards.querySelectorAll<HTMLElement>('.u-card'));

  /** Three small rings for the hover menu. */
  function mini(): void {
    const host = document.getElementById('hv-rings');
    if (!host) return;
    const r1 = 9.5, r2 = 6;
    const c = (r: number): number => 2 * Math.PI * r;
    host.innerHTML = PROVIDERS.map((p) => {
      const week = pct(p.week, p.live);
      const five = pct(p.five, p.live);
      const arc = (r: number, v: number): string =>
        v < 0 ? '' : `<circle class="a" cx="12" cy="12" r="${r}" stroke="${tint(v)}" stroke-width="2.4" stroke-dasharray="${c(r)}" stroke-dashoffset="${c(r) * (1 - v / 100)}"/>`;
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="t" cx="12" cy="12" r="${r1}" stroke-width="2.4"/><circle class="t" cx="12" cy="12" r="${r2}" stroke-width="2.4"/>${arc(r1, week)}${arc(r2, five)}</svg>`;
    }).join('');
  }

  function paint(animate: boolean): void {
    mini();
    els.forEach((el, i) => {
      const p = PROVIDERS[i];
      const week = pct(p.week, p.live);
      const five = pct(p.five, p.live);
      const peak = Math.max(week, five);
      const live = peak >= 0;
      el.classList.toggle('is-empty', !live);
      const o = el.querySelector<SVGCircleElement>('.arc.o')!;
      const n = el.querySelector<SVGCircleElement>('.arc.n')!;
      const set = (c: SVGCircleElement, full: number, v: number, w: Win | null): void => {
        c.style.stroke = v >= 0 && w ? tint(v) : 'transparent';
        c.style.strokeDashoffset = String(v >= 0 ? full * (1 - Math.min(100, v) / 100) : full);
      };
      // The week is the outer ring. The 5 hour window is the inner ring.
      if (animate) {
        o.style.transition = 'none'; n.style.transition = 'none';
        o.style.strokeDashoffset = String(C1); n.style.strokeDashoffset = String(C2);
        void o.getBoundingClientRect();
        o.style.transition = ''; n.style.transition = '';
      }
      set(o, C1, week, p.week);
      set(n, C2, five, p.five);
      const mid = el.querySelector<HTMLElement>('.u-mid')!;
      mid.textContent = live ? `${peak}%` : '–';
      mid.style.color = live ? tint(peak) : '';
      el.querySelector('.u-plan')!.textContent = live ? p.plan : 'no data';
      (['l5', 'l7'] as const).forEach((k) => {
        const w = k === 'l5' ? p.five : p.week;
        const v = k === 'l5' ? five : week;
        const line = el.querySelector<HTMLElement>('.' + k)!;
        line.hidden = !live;
        const b = line.querySelector('b') as HTMLElement;
        b.textContent = w ? `${v}%` : '–';
        b.style.color = w ? tint(v) : '';
        line.querySelector('em')!.textContent = w ? short(w.resetIn) : '–';
      });
    });
  }

  function showTip(el: HTMLElement): void {
    const p = PROVIDERS[Number(el.dataset.i)];
    const lines = p.week && p.five
      ? [p.five, p.week].map((w) => `${w.label}  ${pct(w, p.live)}%  ·  ${short(w.resetIn)}`).join('\n')
      : (p.reason ?? '');
    tip.querySelector('b')!.textContent = p.name;
    tip.querySelector('span')!.textContent = lines;
    tip.hidden = false;
    const host = tip.offsetParent as HTMLElement;
    const hr = host.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    const half = tip.offsetWidth / 2;
    const x = Math.max(half + 4, Math.min(hr.width - half - 4, er.left - hr.left + er.width / 2));
    tip.style.left = `${x}px`;
    tip.style.top = `${er.bottom - hr.top - er.height * 0.38}px`;
  }

  els.forEach((el) => {
    el.addEventListener('pointerenter', () => showTip(el));
    el.addEventListener('pointerleave', () => { tip.hidden = true; });
    el.addEventListener('focus', () => showTip(el));
    el.addEventListener('blur', () => { tip.hidden = true; });
  });

  function setLoad(v: number): void {
    extra = v;
    slider.value = String(v);
    loadOut.textContent = v === 0 ? 'Example week' : `+${v} points`;
    paint(false);
  }

  slider.addEventListener('input', () => setLoad(Number(slider.value)));

  paint(false);

  return {
    onShow() { paint(true); ctx.relayout(); },
    setLoad,
  };
}
