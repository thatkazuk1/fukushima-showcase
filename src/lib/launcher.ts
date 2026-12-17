/**
 * Launcher surface. It recreates modules/surfaces/Launcher.qml of Fukushima:
 * a search field with a counter, a ranked list, a calculator row and a hint.
 * The apps are made up. Nothing runs when you press Enter.
 */

interface App {
  name: string;
  note: string;
  /** Hue for the icon tile. */
  hue: number;
}

const APPS: App[] = [
  { name: 'Calculator', note: 'Do the maths', hue: 205 },
  { name: 'Camera', note: 'Take a photo', hue: 330 },
  { name: 'Clock', note: 'Time and alarms', hue: 35 },
  { name: 'Disks', note: 'System', hue: 150 },
  { name: 'Files', note: 'File manager', hue: 215 },
  { name: 'Fonts', note: 'Browse the installed fonts', hue: 280 },
  { name: 'Image Viewer', note: 'View pictures', hue: 10 },
  { name: 'Mail', note: 'Read and send mail', hue: 195 },
  { name: 'Maps', note: 'Find a place', hue: 130 },
  { name: 'Music Player', note: 'Play your music', hue: 320 },
  { name: 'Notes', note: 'Write things down', hue: 48 },
  { name: 'PDF Reader', note: 'Read documents', hue: 355 },
  { name: 'Photos', note: 'Your photo library', hue: 25 },
  { name: 'Settings', note: 'System', hue: 230 },
  { name: 'System Monitor', note: 'See the load', hue: 170 },
  { name: 'Terminal', note: 'Command line', hue: 260 },
  { name: 'Text Editor', note: 'Edit text files', hue: 90 },
  { name: 'Video Player', note: 'Watch videos', hue: 300 },
  { name: 'Web Browser', note: 'Browse the web', hue: 200 },
  { name: 'Weather', note: 'The forecast', hue: 215 },
];

const ROW = 44;     // logical pixels
const MAX_ROWS = 6;

/** Fuzzy score. A higher number is a better match. -1 means no match. */
function score(query: string, text: string): number {
  const q = query.toLowerCase();
  const t = text.toLowerCase();
  let ti = 0;
  let total = 0;
  let run = 0;
  for (let qi = 0; qi < q.length; qi++) {
    const found = t.indexOf(q[qi], ti);
    if (found < 0) return -1;
    run = found === ti ? run + 1 : 0;
    total += 10 + run * 6 + (found === 0 || t[found - 1] === ' ' ? 8 : 0) - Math.min(found - ti, 6);
    ti = found + 1;
  }
  return total - t.length * 0.1;
}

/**
 * Calculator. It never uses eval. Precedence: + - then * / % then ^ then unary minus.
 * Fukushima shows a result row only when the query is a real calculation.
 */
function calc(input: string): string | null {
  const src = input.replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/');
  if (!/^[0-9+\-*/^%().,]+$/.test(src) || !/[0-9]/.test(src)) return null;
  if (!/[+\-*/^%]/.test(src.slice(1)) && !/^\(/.test(src)) return null;
  let i = 0;
  const fail = (): never => { throw new Error('parse'); };
  function expr(): number {
    let v = term();
    while (src[i] === '+' || src[i] === '-') v = src[i++] === '+' ? v + term() : v - term();
    return v;
  }
  function term(): number {
    let v = power();
    while (src[i] === '*' || src[i] === '/' || src[i] === '%') {
      const op = src[i++];
      const r = power();
      v = op === '*' ? v * r : op === '/' ? v / r : v % r;
    }
    return v;
  }
  function power(): number {
    const b = unary();
    if (src[i] === '^') { i++; return Math.pow(b, power()); }
    return b;
  }
  function unary(): number {
    if (src[i] === '-') { i++; return -unary(); }
    if (src[i] === '+') { i++; return unary(); }
    return primary();
  }
  function primary(): number {
    if (src[i] === '(') {
      i++;
      const v = expr();
      if (src[i++] !== ')') fail();
      return v;
    }
    const m = /^[0-9]*\.?[0-9]+/.exec(src.slice(i));
    if (!m) return fail();
    i += m[0].length;
    return parseFloat(m[0]);
  }
  try {
    const v = expr();
    if (i !== src.length || !Number.isFinite(v)) return null;
    return String(Number(v.toPrecision(12)));
  } catch {
    return null;
  }
}

export interface LauncherApi {
  /** Call when the surface opens. It focuses the field. */
  onShow(): void;
  /** Set the query by code (the story uses this to type for the reader). */
  type(text: string): void;
  /** True when the reader typed. The story then stops typing for them. */
  touched(): boolean;
}

export function initLauncher(ctx: { relayout: () => void; close: () => void }): LauncherApi {
  const input = document.getElementById('l-input') as HTMLInputElement;
  const count = document.getElementById('l-count')!;
  const calcRow = document.getElementById('l-calc')!;
  const calcVal = document.getElementById('l-calc-v')!;
  const calcRet = document.getElementById('l-calc-ret')!;
  const list = document.getElementById('l-list')!;
  const empty = document.getElementById('l-empty')!;
  const hint = document.getElementById('l-hint')!;

  let results: App[] = APPS;
  let selected = 0;
  let calcValue: string | null = null;
  let typed = false;
  let timer = 0;

  function render(): void {
    const q = input.value.trim();
    calcValue = q ? calc(q) : null;
    results = q
      ? APPS.map((a) => ({ a, s: Math.max(score(q, a.name), a.note.toLowerCase().includes(q.toLowerCase()) ? 4 : -1) }))
          .filter((x) => x.s >= 0)
          .sort((x, y) => y.s - x.s)
          .map((x) => x.a)
      : APPS;
    if (selected >= results.length) selected = 0;
    count.textContent = `${results.length} / ${APPS.length}`;
    calcRow.hidden = calcValue === null;
    calcVal.textContent = calcValue ?? '';
    calcRet.textContent = '↵ copy';
    empty.hidden = results.length > 0 || calcValue !== null;
    hint.hidden = q.length > 0;
    list.innerHTML = '';
    results.forEach((a, i) => {
      const li = document.createElement('li');
      li.className = 'l-row' + (i === selected && calcValue === null ? ' on' : '');
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(i === selected));
      li.innerHTML = `<i class="l-ico" style="--h:${a.hue}"></i><span class="l-txt"><b></b><small></small></span><kbd>↵</kbd>`;
      li.querySelector('i')!.textContent = a.name.slice(0, 1);
      li.querySelector('b')!.textContent = a.name;
      li.querySelector('small')!.textContent = a.note;
      li.addEventListener('pointermove', () => { if (selected !== i) { selected = i; mark(); } });
      li.addEventListener('click', () => launch(a));
      list.append(li);
    });
    const rows = Math.min(results.length, MAX_ROWS);
    list.style.setProperty('--rows', String(rows));
    ctx.relayout();
  }

  function mark(): void {
    Array.from(list.children).forEach((el, i) => {
      el.classList.toggle('on', i === selected && calcValue === null);
      el.setAttribute('aria-selected', String(i === selected));
    });
    list.children[selected]?.scrollIntoView({ block: 'nearest' });
  }

  function launch(a: App): void {
    hint.hidden = false;
    hint.textContent = `Would open ${a.name}. This is a demo. Nothing runs.`;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => { ctx.close(); }, 1100);
  }

  input.addEventListener('input', () => { typed = true; selected = 0; render(); });
  input.addEventListener('keydown', (e) => {
    typed = true;
    if (e.key === 'ArrowDown') { e.preventDefault(); selected = Math.min(results.length - 1, selected + 1); mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); selected = Math.max(0, selected - 1); mark(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (calcValue !== null) {
        calcRet.textContent = 'copied';
        navigator.clipboard?.writeText(calcValue).catch(() => {});
      } else if (results[selected]) launch(results[selected]);
    }
  });

  render();

  return {
    onShow() {
      hint.textContent = '⭳ Drag an AppImage onto the pill';
      window.setTimeout(() => input.focus({ preventScroll: true }), 80);
    },
    type(text: string) {
      typed = false;
      input.value = '';
      render();
      let n = 0;
      window.clearInterval(timer);
      const id = window.setInterval(() => {
        if (typed || n >= text.length) { window.clearInterval(id); return; }
        n++;
        input.value = text.slice(0, n);
        selected = 0;
        render();
        typed = false; // our own render does not count as the reader typing
      }, 160);
      timer = id;
    },
    touched: () => typed,
  };
}
