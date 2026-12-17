/**
 * Media card. It follows the media surface of Fukushima as it runs on a real system:
 *  - an art tile with a music note on the left,
 *  - a title ("Nothing playing" when no player runs), then the source and the time,
 *  - three kanji buttons: 前 (previous), 休 (pause), 次 (next),
 *  - a wavy progress line.
 * No player runs here. The tracks are made up, and the sound is not real. The first tap on 休 starts an example track.
 * TODO: The live app shows no player in the capture. The glyph for the paused state is a guess. Check it with a real player.
 */
import { wallpapers } from './theme';

const TRACKS = [
  { title: 'Evening Loop', length: 200 },
  { title: 'Quiet Harbor', length: 154 },
  { title: 'Paper Lanterns', length: 231 },
];

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>';

function mmss(s: number): string {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

export interface MediaApi {
  onShow(): void;
  onHide(): void;
}

export function initMedia(ctx: { relayout: () => void }): MediaApi {
  const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
  const art = $('md-art');
  const title = $('md-title');
  const meta = $('md-meta');
  const prev = $<HTMLButtonElement>('md-prev');
  const mid = $<HTMLButtonElement>('md-mid');
  const next = $<HTMLButtonElement>('md-next');
  const played = document.getElementById('md-played') as unknown as SVGPathElement;
  const rest = document.getElementById('md-rest') as unknown as SVGPathElement;
  const dot = document.getElementById('md-dot') as unknown as SVGCircleElement;

  let track = -1; // -1 means nothing plays
  let pos = 0;
  let playing = false;
  let visible = false;
  let raf = 0;
  let last = 0;

  const W = 300; // viewBox width of the progress line
  const MID = 8;
  const AMP = 2.6;

  function path(x0: number, x1: number, phase: number, wavy: boolean): string {
    if (!wavy) return `M${x0} ${MID}H${x1}`;
    let d = '';
    for (let x = x0; x <= x1; x += 2) {
      const y = MID + Math.sin(x / 7 - phase) * AMP;
      d += `${d ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(2)}`;
    }
    return d;
  }

  function line(phase: number): void {
    const len = track < 0 ? 1 : TRACKS[track].length;
    const x = 4 + (W - 8) * Math.min(1, pos / len);
    played.setAttribute('d', path(4, Math.max(4.5, x), phase, playing));
    rest.setAttribute('d', `M${x} ${MID}H${W - 4}`);
    dot.setAttribute('cx', String(x));
    dot.setAttribute('cy', String(playing ? MID + Math.sin(x / 7 - phase) * AMP : MID));
  }

  function paint(): void {
    if (track < 0) {
      title.textContent = 'Nothing playing';
      meta.innerHTML = '<span>Browser</span><span>/ 0:00 - 0:00</span>';
      art.style.backgroundImage = '';
    } else {
      title.textContent = TRACKS[track].title;
      meta.innerHTML = `<span>Browser</span><span>/ ${mmss(pos)} - ${mmss(TRACKS[track].length)}</span>`;
      art.style.backgroundImage = wallpapers[(track * 3 + 2) % wallpapers.length].css;
    }
    art.classList.toggle('has', track >= 0);
    mid.innerHTML = playing || track < 0 ? '休' : PLAY;
    mid.setAttribute('aria-label', playing ? 'Pause' : track < 0 ? 'Play an example track' : 'Play');
    mid.classList.toggle('on', playing);
    prev.disabled = next.disabled = track < 0;
    line(performance.now() / 400);
  }

  function frame(now: number): void {
    raf = 0;
    if (!visible) return;
    const dt = Math.min(0.2, (now - last) / 1000);
    last = now;
    if (playing) {
      pos += dt;
      if (pos >= TRACKS[track].length) { track = (track + 1) % TRACKS.length; pos = 0; }
    }
    // The time text changes once a second. Update it only then.
    const sec = Math.floor(pos);
    if (sec !== (frame as unknown as { s?: number }).s) {
      (frame as unknown as { s?: number }).s = sec;
      if (track >= 0) meta.lastElementChild!.textContent = `/ ${mmss(pos)} - ${mmss(TRACKS[track].length)}`;
    }
    line(now / 400);
    if (playing) raf = requestAnimationFrame(frame);
  }

  function kick(): void {
    last = performance.now();
    if (!raf && visible && playing) raf = requestAnimationFrame(frame);
  }

  mid.addEventListener('click', () => {
    if (track < 0) { track = 0; pos = 0; playing = true; }
    else playing = !playing;
    paint();
    kick();
  });
  const go = (d: number): void => {
    if (track < 0) return;
    track = (track + d + TRACKS.length) % TRACKS.length;
    pos = 0;
    paint();
  };
  prev.addEventListener('click', () => (pos > 3 ? ((pos = 0), paint()) : go(-1)));
  next.addEventListener('click', () => go(1));

  paint();
  return {
    onShow() { visible = true; paint(); kick(); ctx.relayout(); },
    onHide() { visible = false; },
  };
}
