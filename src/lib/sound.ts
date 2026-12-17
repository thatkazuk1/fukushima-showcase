/**
 * Sound surface. It follows the mixer of Fukushima as it runs on a real system:
 *  - OUTPUT: a Volume slider with a speaker button (mute) and a percentage, then the output devices with a check mark.
 *  - INPUT: a Mic slider with the same parts, then the input devices.
 *  - The word "muted" shows next to the section name when the section is muted.
 * The device names and the values are examples. Nothing here reaches an audio device.
 */

interface Device { name: string }

const OUTPUTS: Device[] = [{ name: 'HDMI / DisplayPort Digital Stereo' }, { name: 'Built-in Audio Analog Stereo' }];
const INPUTS: Device[] = [{ name: 'Built-in Audio Analog Stereo' }];

const ICONS = {
  speaker: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  speakerOff: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6M16 9l6 6"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/>',
  micOff: '<path d="m2 2 20 20M9 9v2a3 3 0 0 0 5.1 2.1M15 9.3V5a3 3 0 0 0-5.7-1.3M5 11a7 7 0 0 0 11.2 5.6M19 11a7 7 0 0 1-.6 2.8M12 18v4"/>',
};

function svg(p: string): string {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}

export interface SoundApi {
  onShow(): void;
}

export function initSound(ctx: { relayout: () => void }): SoundApi {
  const out = { level: 72, muted: false, device: 1 };
  const inp = { level: 27, muted: false, device: 0 };

  function section(
    id: 'out' | 'in',
    state: { level: number; muted: boolean; device: number },
    devices: Device[],
    names: { label: string; head: string },
  ): void {
    const host = document.getElementById(`snd-${id}`)!;
    const input = host.querySelector<HTMLInputElement>('input[type="range"]')!;
    const mute = host.querySelector<HTMLButtonElement>('.snd-mute')!;
    const pct = host.querySelector<HTMLElement>('.snd-pct')!;
    const tag = host.querySelector<HTMLElement>('.snd-tag')!;
    const list = host.querySelector<HTMLElement>('.snd-list')!;

    const paint = (): void => {
      input.value = String(state.level);
      input.style.setProperty('--p', `${state.level}%`);
      input.setAttribute('aria-valuetext', `${state.level}%`);
      pct.textContent = `${state.level}%`;
      tag.textContent = 'muted';
      tag.hidden = !state.muted;
      host.classList.toggle('is-muted', state.muted);
      mute.innerHTML = svg(id === 'out' ? (state.muted ? ICONS.speakerOff : ICONS.speaker) : state.muted ? ICONS.micOff : ICONS.mic);
      mute.setAttribute('aria-pressed', String(state.muted));
      mute.setAttribute('aria-label', `${state.muted ? 'Unmute' : 'Mute'} ${names.label.toLowerCase()}`);
      list.innerHTML = devices
        .map((d, i) => `<button type="button" class="snd-dev${i === state.device ? ' on' : ''}" data-i="${i}" role="radio" aria-checked="${i === state.device}">${svg(id === 'out' ? ICONS.speaker : ICONS.mic)}<span>${d.name}</span><svg class="snd-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg></button>`)
        .join('');
    };

    input.addEventListener('input', () => {
      state.level = Number(input.value);
      if (state.muted && state.level > 0) state.muted = false;
      paint();
    });
    mute.addEventListener('click', () => { state.muted = !state.muted; paint(); });
    list.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('.snd-dev');
      if (!b) return;
      state.device = Number(b.dataset.i);
      paint();
    });
    paint();
  }

  section('out', out, OUTPUTS, { label: 'Volume', head: 'OUTPUT' });
  section('in', inp, INPUTS, { label: 'Mic', head: 'INPUT' });

  return { onShow: () => ctx.relayout() };
}
