/**
 * Battery surface. It follows the battery card of Fukushima as it runs on a real system:
 *  - a header with the status word (DISCHARGING, CHARGING),
 *  - the charge in large type and the time left,
 *  - a line with a dot at the charge,
 *  - RATE in watts, HEALTH with a bar, and the energy line (Wh and cycles).
 * The numbers are examples. The live app reads them from the system. The Demo row only changes the state of this page.
 */

const FULL_WH = 53;
const HEALTH = 91;
const CYCLES = 74;
const DISCHARGE_W = 14.2;
const CHARGE_W = 32.4;

export interface BatteryApi {
  onShow(): void;
}

export function initBattery(ctx: { relayout: () => void }): BatteryApi {
  const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
  const status = $('bt-status');
  const pct = $('bt-pct');
  const left = $('bt-left');
  const line = $('bt-line');
  const rate = $('bt-rate');
  const healthPct = $('bt-health');
  const healthBar = $('bt-health-bar');
  const energy = $('bt-energy');
  const seg = $('bt-seg');
  const level = $<HTMLInputElement>('bt-level');
  const bar = document.querySelector<HTMLElement>('.bar__bat');
  const hv = document.getElementById('hv-bat');

  let charge = 72;
  let charging = false;

  function paint(): void {
    const wh = (charge / 100) * FULL_WH;
    status.textContent = charging ? 'CHARGING' : 'DISCHARGING';
    pct.textContent = `${charge}%`;
    const hours = charging ? (FULL_WH - wh) / CHARGE_W : wh / DISCHARGE_W;
    const m = Math.round(hours * 60);
    const t = m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m` : `${m}m`;
    left.textContent = charge >= 100 && charging ? 'Fully charged' : `${t} ${charging ? 'until full' : 'remaining'}`;
    line.style.setProperty('--p', `${charge}%`);
    rate.textContent = `${charging ? '+' : '−'}${(charging ? CHARGE_W : DISCHARGE_W).toFixed(1)} W`;
    healthPct.textContent = `${HEALTH}%`;
    healthBar.style.setProperty('--p', `${HEALTH}%`);
    energy.textContent = `${wh.toFixed(1)} of ${FULL_WH.toFixed(1)} Wh · ${CYCLES} cycles`;
    level.value = String(charge);
    level.style.setProperty('--p', `${charge}%`);
    seg.querySelectorAll<HTMLElement>('button').forEach((b) => b.setAttribute('aria-checked', String((b.dataset.state === 'charging') === charging)));
    if (bar) bar.textContent = `${charge}%`;
    if (hv) hv.textContent = `${charge}%`;
    pct.classList.toggle('low', charge <= 20 && !charging);
  }

  level.addEventListener('input', () => { charge = Number(level.value); paint(); });
  seg.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-state]');
    if (!b) return;
    charging = b.dataset.state === 'charging';
    paint();
  });

  paint();
  return { onShow: () => ctx.relayout() };
}
