/**
 * The scroll story. It does not draw the pill. It sends commands to the pill (see Pill.astro)
 * when the reader scrolls to a new chapter, and it keeps the wallpaper layers in step.
 *
 * Chapters:
 *   0  A laptop with a dark screen. Scrolling starts the boot: log lines, the logo and a progress bar.
 *   1  The lock screen. Scrolling types a code. The lock screen fades out.
 *   2  The bare desktop inside the laptop. Scrolling zooms in until the screen fills the page.
 *   3  The pill drops in.
 *   4  The hover face shows the workspace dots. Later the pill shows the workspace OSD: dots, then numbers.
 *   5  The pill grows into the launcher. It types a search for the reader.
 *   6  The pill grows into the calendar.
 *   7  The pill grows into the theme surface. Dynamic mode starts.
 *   8  The pill grows into the weather surface.
 *   9  A notification arrives as a toast. Later in the chapter the pill grows into the inbox.
 *  10  The pill grows into the usage rings. Scroll raises the load, so the ring colours change.
 *  11  The pill grows into the wallpaper strip. Scroll applies wallpapers with the wave effect.
 *  12  Sound, then the media card.
 *  13  The screen recorder.
 *  14  The system gauges, then the battery.
 *  15  Display. Scroll dims the screen and switches Night light on.
 *  16  Wi-Fi, then Bluetooth.
 *  17  The clipboard history.
 *  18  Appearance, then Font, then the pill layout.
 *  19  Power.
 *
 * Without motion (prefers-reduced-motion) there is no pinning. The pill is in view and the reader clicks it.
 */
import type { Effect, Mode } from './theme';
import { createWallpaperFx } from './wallpaperFx';

interface Command {
  presence?: boolean;
  surface?: string | null;
  mode?: Mode;
  wallpaper?: string;
  effect?: Effect;
  /** Text for the launcher search field. An empty string clears it. */
  type?: string;
  /** Extra percentage points for the example usage providers. */
  load?: number;
  /** Send the next example notification. */
  notify?: boolean;
  /** Switch workspace by one step. The OSD shows. */
  ws?: 1 | -1;
  /** Dim the screen and switch Night light on or off. */
  display?: { brightness: number; night: boolean };
}

const PLAN: Command[] = [
  { presence: false, surface: null, mode: 'dark', wallpaper: 'monk', type: '' },
  { presence: false, surface: null, mode: 'dark', wallpaper: 'monk', type: '' },
  { presence: false, surface: null, mode: 'dark', wallpaper: 'monk', type: '' },
  { presence: true, surface: null, mode: 'dark', wallpaper: 'monk', type: '' },
  { presence: true, surface: 'hover', mode: 'dark', wallpaper: 'monk', type: '' },
  { presence: true, surface: 'launcher', mode: 'dark', wallpaper: 'monk', type: 'fil' },
  { presence: true, surface: 'calendar', mode: 'dark', wallpaper: 'monk', type: '' },
  { presence: true, surface: 'theme', mode: 'dynamic', wallpaper: 'monk', type: '' },
  { presence: true, surface: 'weather', mode: 'dynamic', wallpaper: 'monk', type: '' },
  { presence: true, surface: null, mode: 'dynamic', wallpaper: 'monk', type: '', notify: true },
  { presence: true, surface: 'usage', mode: 'dynamic', wallpaper: 'monk', type: '', load: 0 },
  { presence: true, surface: 'wallpaper', mode: 'dynamic', wallpaper: 'monk', type: '' },
  { presence: true, surface: 'sound', mode: 'dynamic', wallpaper: 'temeraire', type: '' },
  { presence: true, surface: 'recorder', mode: 'dynamic', wallpaper: 'temeraire', type: '' },
  { presence: true, surface: 'system', mode: 'dynamic', wallpaper: 'temeraire', type: '' },
  { presence: true, surface: 'display', mode: 'dynamic', wallpaper: 'temeraire', type: '' },
  { presence: true, surface: 'wifi', mode: 'dynamic', wallpaper: 'temeraire', type: '' },
  { presence: true, surface: 'clipboard', mode: 'dynamic', wallpaper: 'temeraire', type: '' },
  { presence: true, surface: 'appearance', mode: 'dynamic', wallpaper: 'temeraire', type: '' },
  { presence: true, surface: 'power', mode: 'dynamic', wallpaper: 'temeraire', type: '' },
  { presence: true, surface: null, mode: 'dynamic', wallpaper: 'temeraire', type: '' },
];

/**
 * Some chapters show a second surface, or a third, when the reader scrolls further.
 * Each entry: the chapter, then the points (0 to 1 inside the chapter) at which the next surface opens.
 */
const STEPS: Record<number, { at: number; surface: string }[]> = {
  12: [{ at: 0.55, surface: 'media' }],
  14: [{ at: 0.55, surface: 'battery' }],
  16: [{ at: 0.55, surface: 'bt' }],
  18: [{ at: 0.34, surface: 'font' }, { at: 0.67, surface: 'pilllayout' }],
};
const DISPLAY_CHAPTER = 15;

/** In the last chapter, scrolling applies these wallpapers, one after another, with the wave effect. */
const WALL_CHAPTER = 11;
const USAGE_CHAPTER = 10;
const NOTIF_CHAPTER = 9;
const WS_CHAPTER = 4;
/** The laptop chapters. */
const BOOT_CHAPTER = 0;
const LOGIN_CHAPTER = 1;
const ZOOM_CHAPTER = 2;
const WALL_SEQUENCE = ['redfuji', 'starry', 'sierra', 'temeraire'];

function send(detail: Command): void {
  document.dispatchEvent(new CustomEvent('fk:command', { detail }));
}

const story = document.getElementById('story');

if (story) {
  const caps = Array.from(story.querySelectorAll<HTMLElement>('.caption'));
  const layers = Array.from(story.querySelectorAll<HTMLElement>('.wp'));
  const hint = story.querySelector<HTMLElement>('.scrollhint');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The laptop. The first three chapters show it boot, unlock and zoom until the screen fills the page.
  const stage = story.querySelector<HTMLElement>('.stage')!;
  const laptop = story.querySelector<HTMLElement>('.laptop')!;
  const screen = story.querySelector<HTMLElement>('.laptop__screen')!;
  const boot$ = story.querySelector<HTMLElement>('.boot')!;
  const logo$ = story.querySelector<HTMLElement>('.boot__logo')!;
  const bar$ = story.querySelector<HTMLElement>('.boot__bar i')!;
  const login = story.querySelector<HTMLElement>('.lockscreen')!;
  const bootLines = Array.from(story.querySelectorAll<HTMLElement>('.boot__log li'));
  const dots = Array.from(story.querySelectorAll<HTMLElement>('.lockscreen__dots i'));
  const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
  const smooth = (x: number): number => { const t = clamp01(x); return t * t * (3 - 2 * t); };
  let tx = 0;
  let ty = 0;
  let k = 1;
  let z = 0;

  const transformLaptop = (): void => {
    laptop.style.transform = reduce || z === 0
      ? ''
      : `translate(${tx * z}px, ${ty * z}px) scale(${1 + (k - 1) * z})`;
  };

  /** Measure the laptop with no zoom. The zoom moves the middle of the screen to the middle of the page. */
  const measure = (): void => {
    laptop.style.transform = '';
    const st = stage.getBoundingClientRect();
    const lr = laptop.getBoundingClientRect();
    const sr = screen.getBoundingClientRect();
    const cx = sr.left + sr.width / 2;
    const cy = sr.top + sr.height / 2;
    const ox = cx - lr.left;
    const oy = cy - lr.top;
    laptop.style.transformOrigin = `${ox}px ${oy}px`;
    tx = st.left + st.width / 2 - cx;
    ty = st.top + st.height / 2 - cy;
    k = Number((Math.max(st.width / sr.width, st.height / sr.height) * 1.004).toFixed(4));
    transformLaptop();
  };

  /** The state of the laptop for chapter c, at progress l (0 to 1) inside the chapter. */
  const laptopFor = (c: number, l: number): void => {
    let boot = 0;
    let logo = 0;
    let bar = 0;
    let lines = 0;
    let loginOp = 0;
    let typed = 0;
    z = 0;
    if (c === BOOT_CHAPTER) {
      boot = 1;
      lines = Math.floor(clamp01((l - 0.05) / 0.5) * (bootLines.length + 0.99));
      logo = smooth((l - 0.3) / 0.25);
      bar = clamp01((l - 0.4) / 0.55);
    } else if (c === LOGIN_CHAPTER) {
      boot = 1 - smooth(l / 0.2);
      logo = 1;
      bar = 1;
      lines = bootLines.length;
      loginOp = 1 - smooth((l - 0.9) / 0.1);
      typed = Math.floor(clamp01((l - 0.25) / 0.5) * (dots.length + 0.99));
    } else if (c === ZOOM_CHAPTER) {
      z = smooth((l - 0.3) / 0.65);
    } else if (c > ZOOM_CHAPTER) {
      z = 1;
    }
    boot$.style.opacity = String(boot);
    boot$.style.filter = boot > 0 && boot < 1 ? `blur(${((1 - boot) * 2).toFixed(2)}px)` : '';
    logo$.style.opacity = String(logo);
    bar$.style.transform = `scaleX(${bar})`;
    login.style.opacity = String(loginOp);
    transformLaptop();
    bootLines.forEach((li, i) => li.classList.toggle('on', i < lines));
    dots.forEach((d, i) => d.classList.toggle('on', i < typed));
    login.toggleAttribute('data-go', c === LOGIN_CHAPTER && l > 0.78);
  };

  measure();
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);

  // The first layer loads with the page. The others load a moment later, one after another.
  layers.forEach((l, i) => {
    const src = l.dataset.bg;
    if (src) window.setTimeout(() => { l.style.backgroundImage = `url('${src}')`; }, 600 + i * 250);
  });

  const showWallpaper = createWallpaperFx(layers);
  document.addEventListener('fk:display', (e) => {
    const d = (e as CustomEvent<{ brightness: number; vibrance: number; night: boolean }>).detail;
    const f = `brightness(${(0.35 + 0.65 * d.brightness).toFixed(2)}) saturate(${(0.5 + d.vibrance).toFixed(2)})${d.night ? ' sepia(0.35) hue-rotate(-12deg)' : ''}`;
    layers.forEach((l) => { l.style.filter = f; });
  });
  document.addEventListener('fk:fit', (e) => {
    const css = (e as CustomEvent<string>).detail;
    layers.forEach((l) => { l.style.backgroundSize = css; l.style.backgroundRepeat = 'no-repeat'; l.style.backgroundPosition = 'center'; });
  });
  document.addEventListener('fk:wallpaper', (e) => {
    const { id, effect } = (e as CustomEvent<{ id: string; effect: Effect }>).detail;
    showWallpaper(id, effect);
  });

  if (reduce) {
    laptopFor(ZOOM_CHAPTER + 1, 0);
    send({ presence: true });
    caps.forEach((c) => c.classList.add('on'));
  } else {
    const N = Math.min(PLAN.length, caps.length);
    let last = -1;
    let lastWall = '';
    let inboxShown = false;
    let wsStep = 0;
    let subStep = 0;
    let displayDirty = false;
    let ticking = false;

    const render = (): void => {
      ticking = false;
      const r = story.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / total));
      const u = p * N;
      const c = Math.min(N - 1, Math.floor(u));
      const l = u - c;

      laptopFor(c, l);

      if (c !== last) {
        last = c;
        lastWall = '';
        inboxShown = false;
        wsStep = 0;
        subStep = 0;
        caps.forEach((cap, i) => cap.classList.toggle('on', i === c));
        send(PLAN[c]);
        if (displayDirty && c !== DISPLAY_CHAPTER) {
          displayDirty = false;
          send({ display: { brightness: 1, night: false } });
        }
        if (hint) hint.classList.toggle('gone', c > 0);
      }

      // In the workspace chapter, the dots come first. Then scrolling switches workspace and the OSD shows.
      if (c === WS_CHAPTER) {
        const want = l > 0.8 ? 3 : l > 0.62 ? 2 : l > 0.4 ? 1 : 0;
        while (wsStep < want) {
          wsStep++;
          send({ surface: null, ws: 1 });
        }
      }

      // In the notification chapter, a toast comes first. Then the pill grows into the inbox.
      if (c === NOTIF_CHAPTER && l > 0.5 && !inboxShown) {
        inboxShown = true;
        send({ surface: 'inbox' });
      }

      // Chapters with a second or third surface.
      const steps = STEPS[c];
      if (steps) {
        while (subStep < steps.length && l > steps[subStep].at) {
          send({ surface: steps[subStep].surface });
          subStep++;
        }
      }

      // In the display chapter, scrolling dims the screen. Night light comes on near the end.
      if (c === DISPLAY_CHAPTER) {
        displayDirty = true;
        send({ display: { brightness: Math.max(0.35, 1 - l * 0.8), night: l > 0.6 } });
      }

      // In the usage chapter, scrolling adds load, so the rings turn to flame and then vermilion.
      if (c === USAGE_CHAPTER) send({ load: Math.round(Math.min(1, l * 1.3) * 40) });

      // In the last chapter, scrolling walks through the wallpapers. Each one arrives with a wave.
      if (c === WALL_CHAPTER) {
        const i = Math.min(WALL_SEQUENCE.length - 1, Math.floor(l * WALL_SEQUENCE.length * 1.15));
        const id = WALL_SEQUENCE[i];
        if (id !== lastWall && l > 0.12) {
          lastWall = id;
          send({ wallpaper: id, effect: 'wave' });
        }
      }
    };

    const onScroll = (): void => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(render);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    render();
  }
}
