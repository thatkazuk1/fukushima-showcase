/**
 * Theme engine for the live pill.
 *
 * Fukushima has four modes: light, dark, dynamic (colours from the wallpaper) and manual
 * (a hue that you choose, plus dark or light). The real app uses matugen for dynamic and manual.
 * This site uses the Material colour library, which is the same algorithm family.
 * The result is an approximation of the app, not a copy of it.
 *
 * Nothing is stored. A reload returns to the default.
 */
import {
  argbFromHex,
  hexFromArgb,
  hexFromArgb as hex,
  themeFromSourceColor,
  Hct,
} from '@material/material-color-utilities';

export type Mode = 'light' | 'dark' | 'dynamic' | 'manual';

export interface Wallpaper {
  id: string;
  name: string;
  /** The seed colour of the wallpaper. The palette comes from it. */
  seed: string;
  /** CSS background-image value for the small preview (480 px wide). */
  css: string;
  /** Path of the full picture (1920 px wide). */
  full: string;
  artist: string;
  year: string;
  /** The page of the picture on Wikimedia Commons. All pictures are in the public domain. */
  source: string;
}

/** How a new wallpaper replaces the old one. Fukushima itself uses "wave" (awww). The others are demo extras. */
export type Effect = 'wave' | 'grow' | 'wipe' | 'fade' | 'none';

/**
 * The wallpapers are public-domain paintings and prints from Wikimedia Commons.
 * The credits page (src/pages/credits.astro) reads the author, the year and the source from this list.
 */
export const wallpapers: Wallpaper[] = [
  {
    id: 'monk',
    name: 'The Monk by the Sea',
    artist: 'Caspar David Friedrich',
    year: '1808–10',
    seed: '#3d6b62',
    css: "url('/wallpapers/monk-s.webp')",
    full: '/wallpapers/monk.webp',
    source: 'https://commons.wikimedia.org/wiki/File:Caspar_David_Friedrich_-_Der_Mönch_am_Meer_-_Google_Art_Project.jpg',
  },
  {
    id: 'temeraire',
    name: 'The Fighting Temeraire',
    artist: 'J. M. W. Turner',
    year: '1839',
    seed: '#d6914f',
    css: "url('/wallpapers/temeraire-s.webp')",
    full: '/wallpapers/temeraire.webp',
    source: 'https://commons.wikimedia.org/wiki/File:The_Fighting_Temeraire,_JMW_Turner,_National_Gallery.jpg',
  },
  {
    id: 'poppy',
    name: 'Wild Poppies near Argenteuil',
    artist: 'Claude Monet',
    year: '1873',
    seed: '#7a9d54',
    css: "url('/wallpapers/poppy-s.webp')",
    full: '/wallpapers/poppy.webp',
    source: 'https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Poppy_Field_-_Google_Art_Project.jpg',
  },
  {
    id: 'wave',
    name: 'The Great Wave off Kanagawa',
    artist: 'Katsushika Hokusai',
    year: 'c. 1831',
    seed: '#2a5d9f',
    css: "url('/wallpapers/wave-s.webp')",
    full: '/wallpapers/wave.webp',
    source: 'https://commons.wikimedia.org/wiki/File:The_Great_Wave_off_Kanagawa.jpg',
  },
  {
    id: 'moon',
    name: 'Two Men Contemplating the Moon',
    artist: 'Caspar David Friedrich',
    year: '1819–20',
    seed: '#c2793a',
    css: "url('/wallpapers/moon-s.webp')",
    full: '/wallpapers/moon.webp',
    source: 'https://commons.wikimedia.org/wiki/File:Caspar_David_Friedrich_-_Two_Men_Contemplating_the_Moon_-_Google_Art_Project.jpg',
  },
  {
    id: 'redfuji',
    name: 'South Wind, Clear Sky (Red Fuji)',
    artist: 'Katsushika Hokusai',
    year: 'c. 1831',
    seed: '#c4432f',
    css: "url('/wallpapers/redfuji-s.webp')",
    full: '/wallpapers/redfuji.webp',
    source: 'https://commons.wikimedia.org/wiki/File:Red_Fuji_southern_wind_clear_morning.jpg',
  },
  {
    id: 'starry',
    name: 'The Starry Night',
    artist: 'Vincent van Gogh',
    year: '1889',
    seed: '#3f68b8',
    css: "url('/wallpapers/starry-s.webp')",
    full: '/wallpapers/starry.webp',
    source: 'https://commons.wikimedia.org/wiki/File:Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg',
  },
  {
    id: 'sierra',
    name: 'Among the Sierra Nevada, California',
    artist: 'Albert Bierstadt',
    year: '1868',
    seed: '#c9a46a',
    css: "url('/wallpapers/sierra-s.webp')",
    full: '/wallpapers/sierra.webp',
    source: 'https://commons.wikimedia.org/wiki/File:Albert_Bierstadt_-_Among_the_Sierra_Nevada,_California_-_Google_Art_Project.jpg',
  },
  {
    id: 'victoire',
    name: 'Mont Sainte-Victoire',
    artist: 'Paul Cézanne',
    year: 'c. 1902–06',
    seed: '#6a8a5c',
    css: "url('/wallpapers/victoire-s.webp')",
    full: '/wallpapers/victoire.webp',
    source: 'https://commons.wikimedia.org/wiki/File:Paul_Cézanne_-_Mont_Sainte-Victoire_-_Google_Art_Project.jpg',
  },
  {
    id: 'turner2',
    name: 'Rain, Steam and Speed',
    artist: 'J. M. W. Turner',
    year: '1844',
    seed: '#c2a25f',
    css: "url('/wallpapers/turner2-s.webp')",
    full: '/wallpapers/turner2.webp',
    source: 'https://commons.wikimedia.org/wiki/File:J._M._W._Turner_-_Rain,_Steam_and_Speed_–_The_Great_Western_Railway.jpg',
  },
];

interface Palette {
  [token: string]: string;
}

/** Build the pill tokens from a seed colour. */
export function paletteFromSeed(seed: string, dark: boolean): Palette {
  const theme = themeFromSourceColor(argbFromHex(seed));
  const p = theme.palettes;
  const n = (t: number) => hex(p.neutral.tone(t));
  const nv = (t: number) => hex(p.neutralVariant.tone(t));
  const a = (t: number) => hex(p.primary.tone(t));
  return dark
    ? {
        '--tile': n(6),
        '--card-bot': n(10),
        '--card-top': n(17),
        '--ghost': n(22),
        '--border': nv(30),
        '--cream': nv(90),
        '--bright': n(98),
        '--subtle': nv(80),
        '--dim': nv(60),
        '--faint': nv(50),
        '--icon-dim': nv(80),
        '--tick-rest': nv(90),
        '--accent': a(80),
        '--flame-ink': a(80),
        '--flame-ember': a(30),
        '--flame-tip': a(90),
      }
    : {
        '--tile': n(94),
        '--card-bot': n(92),
        '--card-top': n(96),
        '--ghost': n(90),
        '--border': nv(80),
        '--cream': n(10),
        '--bright': n(4),
        '--subtle': nv(30),
        '--dim': nv(40),
        '--faint': nv(50),
        '--icon-dim': nv(35),
        '--tick-rest': nv(30),
        '--accent': a(40),
        '--flame-ink': a(40),
        '--flame-ember': a(80),
        '--flame-tip': a(30),
      };
}

/** Hue (0 to 359) to a seed colour for manual mode. */
export function seedFromHue(hue: number): string {
  return hexFromArgb(Hct.from(hue, 48, 50).toInt());
}

export interface ThemeState {
  mode: Mode;
  wallpaper: Wallpaper;
  hue: number;
  manualDark: boolean;
}

const TOKENS = [
  '--tile', '--card-bot', '--card-top', '--ghost', '--border', '--cream', '--bright',
  '--subtle', '--dim', '--faint', '--icon-dim', '--tick-rest', '--accent',
  '--flame-ink', '--flame-ember', '--flame-tip',
];

/** Write the theme on the element that carries the .fk class. */
export function applyTheme(el: HTMLElement, state: ThemeState): void {
  el.dataset.theme = state.mode;
  for (const t of TOKENS) el.style.removeProperty(t);
  if (state.mode === 'dynamic') {
    const pal = paletteFromSeed(state.wallpaper.seed, true);
    for (const [k, v] of Object.entries(pal)) el.style.setProperty(k, v);
  } else if (state.mode === 'manual') {
    const pal = paletteFromSeed(seedFromHue(state.hue), state.manualDark);
    for (const [k, v] of Object.entries(pal)) el.style.setProperty(k, v);
  }
}
