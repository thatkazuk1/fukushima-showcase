/**
 * Weather surface. It recreates modules/surfaces/WeatherSurface.qml of Fukushima:
 * a hero line (temperature, condition, humidity), the next six hours and a five-day forecast.
 * The real app reads the Open-Meteo forecast. This demo sends nothing. It makes up the numbers from the town name,
 * so that the same name always gives the same forecast.
 */

const PATHS: Record<string, string> = {
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  rain: '<path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.2"/><path d="M16 14v6M8 14v6M12 16v6"/>',
  snow: '<path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.2"/><path d="M8 15h.01M8 19h.01M12 17h.01M12 21h.01M16 15h.01M16 19h.01"/>',
  fog: '<path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.2"/><path d="M16 17H7M17 21H9"/>',
  storm: '<path d="M6 16.3A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.97"/><path d="m13 12-3 5h4l-3 5"/>',
  drop: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
};

/** Same mapping as Weather.qml: a WMO weather code gives a glyph and a short word. */
function glyphFor(code: number, day: boolean): string {
  if (code === 0) return day ? 'sun' : 'moon';
  if (code <= 3) return 'cloud';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 95) return 'storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  return 'cloud';
}

function labelFor(code: number): string {
  if (code === 0) return 'Clear';
  if (code <= 3) return 'Cloudy';
  if (code === 45 || code === 48) return 'Fog';
  if (code >= 95) return 'Thunder';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'Snow';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'Rain';
  return 'Cloudy';
}

export function icon(name: string, cls = ''): string {
  return `<svg class="wx-ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name] ?? PATHS.cloud}</svg>`;
}

/** A small seeded random number generator (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(text: string): number {
  let h = 2166136261;
  for (const ch of text.toLowerCase().trim()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

const CODES = [0, 0, 2, 3, 45, 61, 63, 71, 80, 95];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface Forecast {
  tempNow: number;
  codeNow: number;
  humidity: number;
  isDay: boolean;
  hourly: { hour: string; code: number; temp: number; day: boolean }[];
  daily: { day: string; code: number; temp: number; rh: number }[];
}

function forecast(city: string): Forecast {
  const rand = rng(hash(city) ^ 0x9e3779b9);
  const base = Math.round(-4 + rand() * 30);
  const now = new Date();
  const hourNow = now.getHours();
  const isDay = hourNow >= 7 && hourNow < 18;
  const hourly = Array.from({ length: 6 }, (_, i) => {
    const h = (hourNow + i + 1) % 24;
    const wave = Math.sin(((h - 9) / 24) * Math.PI * 2) * 4;
    return {
      hour: String(h).padStart(2, '0'),
      code: CODES[Math.floor(rand() * CODES.length)],
      temp: Math.round(base + wave),
      day: h >= 7 && h < 18,
    };
  });
  const daily = Array.from({ length: 5 }, (_, i) => ({
    day: DAYS[(now.getDay() + i) % 7],
    code: CODES[Math.floor(rand() * CODES.length)],
    temp: Math.round(base + 3 + (rand() - 0.5) * 8),
    rh: Math.round(40 + rand() * 50),
  }));
  return { tempNow: base, codeNow: daily[0].code, humidity: Math.round(45 + rand() * 45), isDay, hourly, daily };
}

export interface WeatherApi {
  onShow(): void;
}

export function initWeather(ctx: { relayout: () => void }): WeatherApi {
  const body = document.getElementById('wx-body')!;
  const cityBtn = document.getElementById('wx-city') as HTMLButtonElement;
  const cityIn = document.getElementById('wx-city-in') as HTMLInputElement;
  let city = 'Example Town';

  function render(): void {
    const f = forecast(city);
    const hot = f.codeNow >= 95;
    body.innerHTML = `
      <div class="wx-hero">
        <span class="wx-temp${hot ? ' hot' : ''}">${f.tempNow}°</span>
        <div class="wx-now">
          <div class="wx-line">${icon(glyphFor(f.codeNow, f.isDay), 'big')}<b>${labelFor(f.codeNow)}</b></div>
          <div class="wx-line sm">${icon('drop')}<span>${f.humidity}%</span></div>
        </div>
      </div>
      <p class="wx-h">NEXT HOURS</p>
      <ul class="wx-list">
        ${f.hourly
          .map(
            (h) => `<li><span class="c1">${h.hour}h</span>${icon(glyphFor(h.code, h.day))}<span class="grow wx-w">${labelFor(h.code)}</span><span class="c3">${h.temp}°</span></li>`,
          )
          .join('')}
      </ul>
      <hr class="wx-rule" />
      <p class="wx-h">5 DAY</p>
      <ul class="wx-list wx-days">
        ${f.daily
          .map(
            (d) => `<li><span class="c1">${d.day}</span>${icon(glyphFor(d.code, true))}<span class="grow wx-w">${labelFor(d.code)}</span><span class="c2">${d.rh}%</span><span class="c3">${d.temp}°</span></li>`,
          )
          .join('')}
      </ul>`;
    cityBtn.textContent = city;
    const hv = document.getElementById('hv-wx');
    if (hv) hv.innerHTML = `${icon(glyphFor(f.codeNow, f.isDay))}<span>${f.tempNow}°</span>`;
    ctx.relayout();
  }

  function edit(on: boolean): void {
    cityBtn.hidden = on;
    cityIn.hidden = !on;
    if (on) {
      cityIn.value = city;
      cityIn.focus();
      cityIn.select();
    }
  }

  cityBtn.addEventListener('click', () => edit(true));
  cityIn.addEventListener('keydown', (e) => {
    e.stopPropagation(); // keys such as W or L must not open other surfaces while the reader types
    if (e.key === 'Enter') {
      city = cityIn.value.trim() || city;
      edit(false);
      render();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      edit(false);
    }
  });
  cityIn.addEventListener('blur', () => edit(false));

  render();
  return { onShow: render };
}
