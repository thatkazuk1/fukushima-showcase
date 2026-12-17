/**
 * System surface. It follows the system monitor of Fukushima as it runs on a real system:
 *  - a header with the uptime,
 *  - three arc gauges: CPU, GPU and MEM, each with a value, a label and a second line (temperature, or the total memory),
 *  - a row of four numbers: NET (down and up), DISK, SWAP and VRAM.
 * All the numbers are examples. They drift a little while the surface is open, to show how the gauges move.
 */

const ARC = 75; // the gauge covers 270 degrees, which is 75% of the circle

interface Gauge { v: number; aux: number }

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

export interface SystemApi {
  onShow(): void;
  onHide(): void;
}

export function initSystem(ctx: { relayout: () => void }): SystemApi {
  const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
  const up = $('sy-up');

  const cpu: Gauge = { v: 29, aux: 61 };
  const gpu: Gauge = { v: 41, aux: 58 };
  const memTotal = 31;
  let mem = 20.8;
  let down = 0.4;
  let upl = 0.1;
  let disk = 42;
  let swap = 2.1;
  let vram = 3.2;
  const vramTotal = 8;
  const started = Date.now();
  let timer = 0;

  function arc(id: string, pct: number): void {
    const el = document.querySelector<SVGElement>(`#${id} .g-val`)!;
    el.setAttribute('stroke-dasharray', `${(ARC * clamp(pct, 0.5, 100)) / 100} 100`);
  }

  function paint(): void {
    $('sy-cpu-v').textContent = String(Math.round(cpu.v));
    $('sy-cpu-a').textContent = `${Math.round(cpu.aux)}°`;
    $('sy-gpu-v').textContent = String(Math.round(gpu.v));
    $('sy-gpu-a').textContent = `${Math.round(gpu.aux)}°`;
    $('sy-mem-v').textContent = mem.toFixed(1);
    $('sy-mem-a').textContent = `/ ${memTotal} GB`;
    arc('sy-cpu', cpu.v);
    arc('sy-gpu', gpu.v);
    arc('sy-mem', (mem / memTotal) * 100);
    $('sy-down').textContent = down.toFixed(1);
    $('sy-upl').textContent = upl.toFixed(1);
    $('sy-disk').textContent = String(Math.round(disk));
    $('sy-swap').textContent = swap.toFixed(1);
    $('sy-vram').textContent = `${vram.toFixed(1)} / ${vramTotal}`;
    const mins = 3 * 24 * 60 + 14 * 60 + 43 + Math.floor((Date.now() - started) / 60000);
    const d = Math.floor(mins / 1440);
    const h = Math.floor((mins % 1440) / 60);
    const m = mins % 60;
    up.textContent = `UP ${d}D ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function step(): void {
    const walk = (n: number, k: number, lo: number, hi: number): number => clamp(n + (Math.random() - 0.5) * k, lo, hi);
    cpu.v = walk(cpu.v, 22, 4, 96);
    cpu.aux = clamp(52 + cpu.v * 0.35 + (Math.random() - 0.5) * 3, 40, 92);
    gpu.v = walk(gpu.v, 14, 2, 98);
    gpu.aux = clamp(48 + gpu.v * 0.3 + (Math.random() - 0.5) * 3, 38, 90);
    mem = walk(mem, 0.5, 12, 28);
    down = Math.random() < 0.55 ? 0 : Math.random() * 6;
    upl = Math.random() < 0.7 ? 0 : Math.random() * 1.4;
    disk = walk(disk, 1, 30, 70);
    vram = walk(vram, 0.2, 0.4, vramTotal - 0.5);
    paint();
  }

  paint();
  return {
    onShow() {
      ctx.relayout();
      if (!timer) timer = window.setInterval(step, 1500);
    },
    onHide() {
      window.clearInterval(timer);
      timer = 0;
    },
  };
}
