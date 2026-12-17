/**
 * Record surface. It follows the screen recorder of Fukushima as it runs on a real system:
 *  - a header with the status (IDLE, or REC with a timer),
 *  - a source card with corner brackets, the quality line and a chevron,
 *  - a Start recording button (tap),
 *  - Microphone and Desktop sliders,
 *  - the save folder, and a RECENT list with a thumbnail, a date and a size.
 * Nothing records here. A short "recording" only adds an example clip to the list. The thumbnails are made-up gradients.
 */
import { wallpapers } from './theme';

const SOURCES = [
  { name: 'Screen recorder', note: '60 fps · High' },
  { name: 'Window', note: '60 fps · High' },
  { name: 'Region', note: '30 fps · Medium' },
];

interface Clip { when: string; mb: number; css: string }

function stamp(d: Date): string {
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export interface RecorderApi {
  onShow(): void;
}

export function initRecorder(ctx: { relayout: () => void }): RecorderApi {
  const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
  const status = $('rec-status');
  const srcBtn = $<HTMLButtonElement>('rec-src');
  const srcName = $('rec-src-name');
  const srcNote = $('rec-src-note');
  const srcList = $('rec-src-list');
  const go = $<HTMLButtonElement>('rec-go');
  const goText = $('rec-go-text');
  const goHint = $('rec-go-hint');
  const recent = $('rec-recent');
  const count = $('rec-count');
  const clear = $<HTMLButtonElement>('rec-clear');
  const mic = $<HTMLInputElement>('rec-mic');
  const desk = $<HTMLInputElement>('rec-desk');
  const micPct = $('rec-mic-pct');
  const deskPct = $('rec-desk-pct');
  const icon = document.querySelector<HTMLElement>('.hv-ico[data-surface="recorder"]');

  let source = 0;
  let timer = 0;
  let started = 0;
  let clips: Clip[] = [{ when: stamp(new Date(Date.now() - 3 * 3600_000)), mb: 8, css: wallpapers[1].css }];

  function paintSlider(el: HTMLInputElement, out: HTMLElement): void {
    el.style.setProperty('--p', `${el.value}%`);
    out.textContent = `${el.value}%`;
  }
  mic.addEventListener('input', () => paintSlider(mic, micPct));
  desk.addEventListener('input', () => paintSlider(desk, deskPct));
  paintSlider(mic, micPct);
  paintSlider(desk, deskPct);

  function paintSource(): void {
    srcName.textContent = SOURCES[source].name;
    srcNote.textContent = SOURCES[source].note;
    srcList.innerHTML = SOURCES.map((s, i) => `<button type="button" class="rec-opt${i === source ? ' on' : ''}" data-i="${i}" role="radio" aria-checked="${i === source}"><span>${s.name}</span><small>${s.note}</small></button>`).join('');
  }
  srcBtn.addEventListener('click', () => {
    if (timer) return;
    const open = srcList.hidden;
    srcList.hidden = !open;
    srcBtn.setAttribute('aria-expanded', String(open));
    ctx.relayout();
  });
  srcList.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.rec-opt');
    if (!b) return;
    source = Number(b.dataset.i);
    srcList.hidden = true;
    srcBtn.setAttribute('aria-expanded', 'false');
    paintSource();
    ctx.relayout();
  });

  function paintClips(): void {
    count.textContent = `RECENT · ${clips.length}`;
    clear.hidden = clips.length === 0;
    recent.innerHTML = clips
      .map((c) => `<figure class="rec-clip"><div class="rec-thumb" style="background-image:${c.css}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></div><figcaption><span>${c.when}</span><small>${c.mb} MB</small></figcaption></figure>`)
      .join('');
    recent.hidden = clips.length === 0;
  }
  clear.addEventListener('click', () => { clips = []; paintClips(); ctx.relayout(); });

  function tick(): void {
    const s = Math.floor((Date.now() - started) / 1000);
    const p = (n: number): string => String(n).padStart(2, '0');
    status.textContent = `REC ${p(Math.floor(s / 60))}:${p(s % 60)}`;
  }

  go.addEventListener('click', () => {
    if (!timer) {
      started = Date.now();
      timer = window.setInterval(tick, 500);
      tick();
      go.classList.add('on');
      status.classList.add('on');
      goText.textContent = 'Stop recording';
      icon?.classList.add('rec');
      srcList.hidden = true;
      srcBtn.setAttribute('aria-expanded', 'false');
    } else {
      const secs = Math.max(1, Math.round((Date.now() - started) / 1000));
      window.clearInterval(timer);
      timer = 0;
      go.classList.remove('on');
      status.classList.remove('on');
      status.textContent = 'IDLE';
      goText.textContent = 'Start recording';
      icon?.classList.remove('rec');
      clips.unshift({ when: stamp(new Date()), mb: Math.max(1, Math.round(secs * 0.9)), css: wallpapers[(clips.length + 3) % wallpapers.length].css });
      clips = clips.slice(0, 4);
      paintClips();
    }
    goHint.textContent = 'tap';
    ctx.relayout();
  });

  paintSource();
  paintClips();
  return { onShow: () => ctx.relayout() };
}
