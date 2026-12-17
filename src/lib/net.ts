/**
 * Wi-Fi and Bluetooth surfaces. They follow the live app:
 *  - Wi-Fi: 波 WIFI and the connected network name; QR, speed and refresh buttons; a switch.
 *    Then a two-column stats grid (ping, packet loss, receiving, sending, downloaded, uploaded, IP, gateway),
 *    the band row (WI-FI BAND with AUTOMATIC), KNOWN NETWORKS (the connected one is lit, with its IP below) and OTHER NETWORKS.
 *  - Bluetooth: 歯 BLUETOOTH, "Scanning...", a switch, and a list of devices. Each has an icon tile, a name and a status line.
 * Every network, device, address and number here is made up. Nothing connects to anything.
 */

const WIFI_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/></svg>';

interface Net { name: string; ip?: string }

const KNOWN: Net[] = [
  { name: 'Example-Home-5G', ip: '192.168.1.24' },
  { name: 'Example-Home-2.4G', ip: '192.168.1.31' },
  { name: 'Example-IoT' },
];
const OTHER: Net[] = [{ name: 'Example-Guest' }, { name: 'Example-Cafe' }];

export interface NetApi {
  onShow(): void;
  onHide(): void;
}

export function initWifi(ctx: { relayout: () => void }): NetApi {
  const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
  const sw = $<HTMLButtonElement>('wf-sw');
  const body = $('wf-body');
  const current = $('wf-cur');
  const known = $('wf-known');
  const other = $('wf-other');
  const note = $('wf-note');
  const refresh = $<HTMLButtonElement>('wf-refresh');
  const band = $<HTMLButtonElement>('wf-auto');
  const bandLbl = $('wf-band');

  let connected = 0;
  let down = 22.22;
  let up = 3.11;
  let timer = 0;

  function rows(list: Net[], offset: number, isKnown: boolean): string {
    return list
      .map((n, i) => {
        const idx = offset + i;
        const on = isKnown && idx === connected;
        return `<button type="button" class="wf-net${on ? ' on' : ''}" data-i="${idx}" data-known="${isKnown}"><span>${n.name}</span>${WIFI_ICON}</button>${on && n.ip ? `<p class="wf-ip">${n.ip}</p>` : ''}`;
      })
      .join('');
  }

  function paint(): void {
    known.innerHTML = rows(KNOWN, 0, true);
    other.innerHTML = rows(OTHER, KNOWN.length, false);
    current.textContent = sw.getAttribute('aria-checked') === 'true' ? `· ${KNOWN[connected].name}` : '';
    $('wf-ipv').textContent = KNOWN[connected].ip ?? '192.168.1.40';
    $('wf-gw').textContent = '192.168.1.1';
    $('wf-dl').textContent = `${down.toFixed(2)} GB`;
    $('wf-ul').textContent = `${up.toFixed(2)} GB`;
  }

  function stats(): void {
    const rx = Math.random() < 0.4 ? 0 : Math.random() * 3.2;
    const tx = Math.random() < 0.6 ? 0 : Math.random() * 0.6;
    $('wf-rx').textContent = rx === 0 ? '0 B/s' : `${rx.toFixed(1)} MB/s`;
    $('wf-tx').textContent = tx === 0 ? '0 B/s' : `${(tx * 1000).toFixed(0)} KB/s`;
    $('wf-ping').textContent = `${Math.round(18 + Math.random() * 20)} ms`;
    down += rx * 0.0015;
    up += tx * 0.0015;
    $('wf-dl').textContent = `${down.toFixed(2)} GB`;
    $('wf-ul').textContent = `${up.toFixed(2)} GB`;
  }

  sw.addEventListener('click', () => {
    const on = sw.getAttribute('aria-checked') !== 'true';
    sw.setAttribute('aria-checked', String(on));
    body.hidden = !on;
    note.hidden = on;
    paint();
    ctx.relayout();
  });

  band.addEventListener('click', () => {
    const on = band.getAttribute('aria-checked') !== 'true';
    band.setAttribute('aria-checked', String(on));
    bandLbl.textContent = on ? 'WI-FI BAND: 5GHZ' : 'WI-FI BAND: 5GHZ';
  });

  refresh.addEventListener('click', () => {
    refresh.classList.add('spin');
    window.setTimeout(() => refresh.classList.remove('spin'), 900);
  });

  body.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.wf-net');
    if (!b) return;
    const i = Number(b.dataset.i);
    if (b.dataset.known === 'true') {
      connected = i;
      paint();
    } else {
      b.classList.add('shake');
      window.setTimeout(() => b.classList.remove('shake'), 500);
    }
    $('wf-demo').textContent = 'Demo. No connection is made.';
  });

  paint();
  stats();
  return {
    onShow() { ctx.relayout(); if (!timer) timer = window.setInterval(stats, 1500); },
    onHide() { window.clearInterval(timer); timer = 0; },
  };
}

/* ---------- Bluetooth ---------- */

type Kind = 'keyboard' | 'speaker' | 'mouse' | 'pad';
interface Dev { name: string; kind: Kind; addr: string; on: boolean }

const KIND_ICON: Record<Kind, string> = {
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  speaker: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  mouse: '<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 6v4"/>',
  pad: '<rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4M8 10v4M15 11h.01M18 13h.01"/>',
};

export function initBluetooth(ctx: { relayout: () => void }): NetApi {
  const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
  const sw = $<HTMLButtonElement>('bt2-sw');
  const list = $('bt2-list');
  const state = $('bt2-state');
  const off = $('bt2-off');

  const devs: Dev[] = [
    { name: 'Example Keyboard', kind: 'keyboard', addr: 'AA:BB:CC:00:00:01', on: false },
    { name: 'Example Headphones', kind: 'speaker', addr: 'AA:BB:CC:00:00:02', on: true },
    { name: 'Example Earbuds', kind: 'speaker', addr: 'AA:BB:CC:00:00:03', on: false },
    { name: 'Example Mouse', kind: 'mouse', addr: 'AA:BB:CC:00:00:04', on: false },
  ];

  function paint(): void {
    list.innerHTML = devs
      .map((d, i) => `<button type="button" class="bt2-dev${d.on ? ' on' : ''}" data-i="${i}"><span class="bt2-tile"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${KIND_ICON[d.kind]}</svg></span><span class="bt2-t"><b>${d.name}</b><small>paired · ${d.on ? 'connected' : 'disconnected'} · ${d.addr}</small></span></button>`)
      .join('');
  }

  list.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.bt2-dev');
    if (!b) return;
    const d = devs[Number(b.dataset.i)];
    d.on = !d.on;
    paint();
  });

  sw.addEventListener('click', () => {
    const on = sw.getAttribute('aria-checked') !== 'true';
    sw.setAttribute('aria-checked', String(on));
    list.hidden = !on;
    off.hidden = on;
    state.textContent = on ? 'Scanning...' : '';
    ctx.relayout();
  });

  paint();
  return { onShow: () => ctx.relayout(), onHide: () => undefined };
}
