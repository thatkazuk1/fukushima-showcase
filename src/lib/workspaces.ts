/**
 * Workspace indicator. It recreates components/Workspaces.qml and components/LiquidMarker.qml of Fukushima.
 *
 * Two hosts use the same indicator:
 *  - The hover face of the pill: workspace dots, a hairline and the clock. A click on a dot switches workspace.
 *  - The workspace OSD: the pill grows when you switch workspace. It shows the dots first.
 *    After 650 ms the dots morph into numbers. The active one is a filled disc. Then the pill fades out.
 *
 * The active workspace is a long marker. It moves to the new dot as a liquid blob: a thin neck, a flight, a landing with droplets.
 * One value t goes from 0 to 1 in 520 ms, and every shape is a function of t. The canvas paints only during a move.
 *
 * The workspaces and the urgent dot are made up. Nothing here reads your system.
 */

const NAMES = ['1', '2', '3', '4', '5'];
const DOT = 5;       // logical px
const STICK = 17;
const NUM_DOT = 15;
const NUM_ACT = 21;
const GAP = 8;
const PAD = 12;      // canvas margin
const MOVE_MS = 520;
const NUMBERS_AFTER = 650;
const REVEAL_MS = 320;
const OSD_HOLD = 2200;

const clamp = (v: number): number => Math.max(0, Math.min(1, v));
const easeOut = (v: number): number => 1 - Math.pow(1 - v, 3);
const easeInOut = (v: number): number => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

class Tracker {
  readonly el: HTMLElement;
  private slots: HTMLButtonElement[] = [];
  private canvas: HTMLCanvasElement;
  private raf = 0;
  private active = 0;

  constructor(host: HTMLElement, private unit: () => number, onPick: ((i: number) => void) | null) {
    this.el = host;
    host.classList.add('ws');
    host.innerHTML = '';
    NAMES.forEach((name, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ws-slot';
      b.setAttribute('aria-label', `Workspace ${name}`);
      b.innerHTML = `<i class="ws-mark"></i><b class="ws-num">${name}</b>`;
      if (onPick) b.addEventListener('click', () => onPick(i));
      else b.tabIndex = -1;
      host.append(b);
      this.slots.push(b);
    });
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'ws-liquid';
    this.canvas.setAttribute('aria-hidden', 'true');
    host.append(this.canvas);
  }

  /** Centre x of a slot in CSS px. It uses the target widths, so the marker lands where the dot settles. */
  private centre(i: number, rev: number): number {
    const s = this.unit();
    const wAct = mix(STICK, NUM_ACT, rev);
    const wDot = mix(DOT, NUM_DOT, rev);
    let x = 0;
    for (let k = 0; k < i; k++) x += (k === this.active ? wAct : wDot) + GAP;
    return (x + (i === this.active ? wAct : wDot) / 2) * s;
  }

  setState(active: number, urgent: Set<number>, from: number | null, motion: boolean): void {
    this.active = active;
    this.slots.forEach((b, i) => {
      b.classList.toggle('on', i === active);
      b.classList.toggle('urg', i !== active && urgent.has(i));
      b.setAttribute('aria-current', String(i === active));
    });
    if (from !== null && from !== active && motion) this.run(this.centre(from, 0), this.centre(active, 0));
  }

  /** Width of the indicator in logical px for a reveal value. */
  widthAt(rev: number): number {
    return NAMES.length === 0 ? 0 : mix(STICK, NUM_ACT, rev) + (NAMES.length - 1) * mix(DOT, NUM_DOT, rev) + (NAMES.length - 1) * GAP;
  }

  stop(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.el.classList.remove('running');
    const ctx = this.canvas.getContext('2d');
    ctx?.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  private run(x0: number, x1: number): void {
    this.stop();
    const s = this.unit();
    const cssW = this.el.offsetWidth + 2 * PAD * s;
    const cssH = 34 * s;
    const dpr = window.devicePixelRatio || 1;
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    this.canvas.style.left = `${-PAD * s}px`;
    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
    const mark = this.slots[this.active].querySelector('.ws-mark') as HTMLElement;
    const color = getComputedStyle(mark).backgroundColor;
    const ctx = this.canvas.getContext('2d')!;
    this.el.classList.add('running');
    const t0 = performance.now();

    const step = (now: number): void => {
      const t = clamp((now - t0) / MOVE_MS);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      this.paint(ctx, t, x0 + PAD * s, x1 + PAD * s, cssH / 2, s, color);
      if (t < 1) this.raf = requestAnimationFrame(step);
      else this.stop();
    };
    this.raf = requestAnimationFrame(step);
  }

  private paint(ctx: CanvasRenderingContext2D, t: number, x0: number, x1: number, y: number, s: number, color: string): void {
    const r = (DOT * s) / 2;
    const rest = (STICK * s) / 2;
    const dir = x1 >= x0 ? 1 : -1;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    const dot = (x: number, yy: number, rr: number): void => {
      if (rr <= 0) return;
      ctx.beginPath();
      ctx.arc(x, yy, rr, 0, 2 * Math.PI);
      ctx.fill();
    };
    const capsule = (x: number, yy: number, hl: number, hh: number): void => {
      const half = Math.max(hl, hh);
      ctx.beginPath();
      ctx.arc(x - half + hh, yy, hh, Math.PI / 2, (3 * Math.PI) / 2);
      ctx.arc(x + half - hh, yy, hh, -Math.PI / 2, Math.PI / 2);
      ctx.closePath();
      ctx.fill();
    };

    if (t < 0.55) {
      // Flight: the neck first, then the mass, then the tail catches up.
      const lead = mix(x0, x1, easeOut(clamp(t / 0.3)));
      const mass = mix(x0, x1, easeInOut(clamp((t - 0.08) / 0.47)));
      const tail = mix(x0, mass, clamp((t - 0.25) / 0.3));
      const swell = Math.sin(Math.PI * clamp(t / 0.55));
      ctx.lineWidth = r * 1.1 * (1 - 0.6 * clamp((t - 0.3) / 0.25));
      ctx.beginPath();
      ctx.moveTo(tail, y);
      ctx.lineTo(lead, y);
      ctx.stroke();
      dot(lead, y, r * 0.9);
      dot(tail, y, r * (1 - clamp((t - 0.2) / 0.35)));
      capsule(mass, y, mix(rest, r * 1.8, swell), r * (1 + 0.45 * swell));
      return;
    }
    // Landing: the blob bulges and settles. Droplets fly out.
    const u = clamp((t - 0.55) / 0.45);
    const bulge = Math.sin(Math.PI * clamp(u * 1.35)) * (1 - u * 0.4);
    capsule(x1, y, mix(r * 1.8, rest, easeOut(u)), r * (1 + 0.8 * bulge));
    const drops = [[-95, 1.0, 0.42], [-140, 0.8, 0.3], [75, 0.9, 0.34], [118, 1.15, 0.52], [158, 0.85, 0.38]];
    ctx.globalAlpha = 1 - u * u;
    drops.forEach(([deg, reach, size]) => {
      const a = (deg * Math.PI) / 180;
      const d = r * (1.4 + 2.8 * reach * easeOut(u));
      dot(x1 + dir * Math.cos(a) * (d + rest * 0.35), y + Math.sin(a) * d, r * 1.6 * size * (1 - u * 0.5));
    });
    ctx.globalAlpha = 1;
  }

  setRev(rev: number): void {
    this.el.style.setProperty('--rev', rev.toFixed(3));
  }
}

export interface WorkspacesApi {
  /** Call when a surface of the indicator opens. */
  onShow(name: string): void;
  /** Switch to the next or the previous workspace. With `flash`, the OSD shows where you land. */
  step(dir: 1 | -1, flash: boolean): void;
  /** Width of the OSD in logical px. The pill follows it while the numbers appear. */
  osdWidth(): number;
  /** Close the OSD at once (a key press or a click elsewhere). */
  cancel(): void;
}

export function initWorkspaces(ctx: {
  unit: () => number;
  relayout: () => void;
  open: () => string | null;
  show: (name: string | null) => void;
  reduceMotion: boolean;
}): WorkspacesApi {
  const hoverHost = document.getElementById('ws-hover')!;
  const osdHost = document.getElementById('ws-osd')!;
  const barWs = document.getElementById('bar-ws')!;
  const hvTime = document.getElementById('hv-time')!;
  const hvDate = document.getElementById('hv-date')!;

  let active = 0;
  const urgent = new Set<number>([3]); // Workspace 4 has a window that asks for attention.

  const hover = new Tracker(hoverHost, ctx.unit, (i) => switchTo(i, false));
  const osd = new Tracker(osdHost, ctx.unit, null);

  let rev = 0;
  let revRaf = 0;
  let revTimer = 0;
  let hideTimer = 0;

  function setRev(v: number): void {
    rev = v;
    osd.setRev(v);
    ctx.relayout();
  }

  function animateRev(): void {
    const t0 = performance.now();
    cancelAnimationFrame(revRaf);
    const step = (now: number): void => {
      const k = clamp((now - t0) / REVEAL_MS);
      setRev(easeOut(k));
      if (k < 1) revRaf = requestAnimationFrame(step);
    };
    revRaf = requestAnimationFrame(step);
  }

  function paintAll(from: number | null): void {
    const motion = !ctx.reduceMotion;
    hover.setState(active, urgent, from, motion);
    osd.setState(active, urgent, from, motion && rev < 0.05);
    barWs.textContent = NAMES[active];
  }

  function clock(): void {
    const d = new Date();
    void hvTime; // The pill clock in Pill.astro writes hv-time once a second.
    hvDate.textContent = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  function switchTo(i: number, flash: boolean): void {
    if (i === active || i < 0 || i >= NAMES.length) return;
    const from = active;
    active = i;
    urgent.delete(i);
    if (flash) {
      // The OSD shows only when nothing else is open.
      const o = ctx.open();
      if (o === null || o === 'osd') {
        window.clearTimeout(revTimer);
        window.clearTimeout(hideTimer);
        cancelAnimationFrame(revRaf);
        osd.stop();
        setRev(0);
        ctx.show('osd');
        paintAll(from);
        revTimer = window.setTimeout(animateRev, ctx.reduceMotion ? 0 : NUMBERS_AFTER);
        hideTimer = window.setTimeout(() => { if (ctx.open() === 'osd') ctx.show(null); }, OSD_HOLD);
        return;
      }
    }
    paintAll(from);
  }

  paintAll(null);
  clock();
  window.setInterval(clock, 15000);

  return {
    onShow(name: string) {
      if (name === 'hover') { clock(); hover.setState(active, urgent, null, false); }
    },
    step(dir, flash) {
      switchTo((active + dir + NAMES.length) % NAMES.length, flash);
    },
    osdWidth() {
      return Math.max(120, osd.widthAt(rev) + 40);
    },
    cancel() {
      window.clearTimeout(revTimer);
      window.clearTimeout(hideTimer);
      cancelAnimationFrame(revRaf);
      osd.stop();
    },
  };
}
