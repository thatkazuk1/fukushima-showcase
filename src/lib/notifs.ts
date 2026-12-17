/**
 * Notifications. It recreates two parts of Fukushima:
 *  - the inbox surface (modules/surfaces/Link.qml): notifications grouped by app, critical entries first,
 *    equal neighbours folded into "×N", a NEW counter, CLEAR, and a do-not-disturb switch.
 *  - the toast (modules/surfaces/Toast.qml): the pill grows into a card with an icon tile, the app name,
 *    a summary, a body and action pills. It goes away after a short time, unless it is critical.
 *    A click dismisses it. The notification stays in the inbox.
 *
 * All notifications here are made up. The demo reads and sends nothing.
 */

interface Note {
  id: number;
  app: string;
  summary: string;
  body: string;
  critical: boolean;
  actions: string[];
  /** Arrival time in ms. */
  t: number;
  seen: boolean;
}

type Sample = Omit<Note, 'id' | 't' | 'seen'>;

const SAMPLES: Sample[] = [
  { app: 'Mail', summary: 'Maria Lopez', body: 'Can you review the draft before Friday?', critical: false, actions: ['Open', 'Reply'] },
  { app: 'Chat', summary: 'Team stand-up', body: 'Starts in 5 minutes.', critical: false, actions: ['Join'] },
  { app: 'Backup', summary: 'Backup failed', body: 'The backup disk is full.', critical: true, actions: ['Details'] },
  { app: 'Downloads', summary: 'Download finished', body: 'report.pdf', critical: false, actions: ['Show'] },
  { app: 'Updates', summary: 'Updates ready', body: '12 packages. Restart needed.', critical: false, actions: ['Restart', 'Later'] },
  { app: 'Calendar', summary: 'Dentist', body: 'Tomorrow at 09:30.', critical: false, actions: [] },
];

const MIN = 60000;
const now = Date.now();
let nextId = 1;
const mk = (s: Sample, ago: number, seen: boolean): Note => ({ ...s, id: nextId++, t: now - ago * MIN, seen });

let notes: Note[] = [
  mk(SAMPLES[2], 42, false),
  mk(SAMPLES[0], 3, false),
  mk({ ...SAMPLES[0], summary: 'Ken Ito', body: 'Lunch on Thursday?' }, 18, false),
  mk(SAMPLES[1], 25, true),
  mk(SAMPLES[1], 31, true),
  mk(SAMPLES[4], 95, true),
];

const ageLabel = (n: Note): string => {
  const m = Math.floor((Date.now() - n.t) / MIN);
  if (m < 1) return 'now';
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h`;
};

interface Entry { note: Note; count: number }
interface Group { app: string; count: number; t: number; preview: Note; criticals: Entry[]; entries: Entry[] }

function fold(list: Entry[], n: Note): void {
  const last = list[list.length - 1];
  if (last && last.note.summary === n.summary && last.note.body === n.body) last.count++;
  else list.push({ note: n, count: 1 });
}

/** Group by app, newest first. The same rules as Notifs.qml. */
function groups(): Group[] {
  const map = new Map<string, Note[]>();
  [...notes].sort((a, b) => b.t - a.t).forEach((n) => {
    if (!map.has(n.app)) map.set(n.app, []);
    map.get(n.app)!.push(n);
  });
  return [...map.entries()]
    .map(([app, items]) => {
      const criticals: Entry[] = [];
      const entries: Entry[] = [];
      items.forEach((n) => fold(n.critical ? criticals : entries, n));
      return { app, count: items.length, t: items[0].t, preview: items.find((n) => !n.critical) ?? items[0], criticals, entries };
    })
    .sort((a, b) => b.t - a.t);
}

const SVG_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const SVG_CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';

export interface NotifsApi {
  /** Call when the inbox opens. After a short pause, all notifications count as seen. */
  onInbox(): void;
  /** Send the next example notification. It returns the note for the toast, or null when nothing should pop up. */
  send(): void;
  unread(): number;
}

export function initNotifs(ctx: {
  relayout: () => void;
  /** Show a toast. The pill calls back through `renderToast`. */
  toast: () => void;
  isOpen: (name: string) => boolean;
  closeToast: () => void;
}): NotifsApi & { renderToast: () => void } {
  const list = document.getElementById('n-list')!;
  const newEl = document.getElementById('n-new')!;
  const newTxt = document.getElementById('n-new-t')!;
  const clearBtn = document.getElementById('n-clear') as HTMLButtonElement;
  const dndBtn = document.getElementById('n-dnd') as HTMLButtonElement;
  const empty = document.getElementById('n-empty')!;
  const badges = Array.from(document.querySelectorAll<HTMLElement>('[data-badge="inbox"]'));
  const toastBody = document.getElementById('t-body')!;

  const expanded = new Set<string>(['Mail']);
  let dnd = false;
  let sampleIx = 0;
  let toastNote: Note | null = null;
  let toastTimer = 0;
  let seenTimer = 0;

  const unread = (): number => notes.filter((n) => !n.seen).length;

  function diamond(critical: boolean): string {
    return `<i class="n-dia${critical ? ' crit' : ''}" aria-hidden="true"></i>`;
  }

  function entryRow(e: Entry): HTMLElement {
    const li = document.createElement('li');
    li.className = 'n-entry';
    const text = [e.note.summary, e.note.body].filter(Boolean).join(' · ');
    li.innerHTML = `${e.note.critical ? '<i class="n-ember" aria-hidden="true"></i>' : ''}<span class="n-text"></span>${e.count > 1 ? `<span class="n-cnt">×${e.count}</span>` : ''}<span class="n-age">${ageLabel(e.note)}</span><button type="button" class="n-x" aria-label="Dismiss">${SVG_X}</button>`;
    li.querySelector('.n-text')!.textContent = text;
    li.querySelector('.n-x')!.addEventListener('click', () => {
      const ids = new Set<number>();
      notes.forEach((n) => { if (n.app === e.note.app && n.summary === e.note.summary && n.body === e.note.body && n.critical === e.note.critical) ids.add(n.id); });
      notes = notes.filter((n) => !ids.has(n.id));
      render();
    });
    return li;
  }

  function render(): void {
    const gs = groups();
    const u = unread();
    list.innerHTML = '';
    gs.forEach((g) => {
      const open = expanded.has(g.app);
      const anyNew = notes.some((n) => n.app === g.app && !n.seen);
      const li = document.createElement('li');
      li.className = 'n-group' + (open ? ' open' : '');
      const head = document.createElement('div');
      head.className = 'n-head';
      head.tabIndex = 0;
      head.setAttribute('role', 'button');
      head.setAttribute('aria-expanded', String(open));
      head.innerHTML = `<span class="n-tile">${diamond(false)}${anyNew ? '<b class="n-dot"></b>' : ''}</span><b class="n-app"></b><span class="n-n">· ${g.count}</span><span class="n-prev"></span><span class="n-chev">${SVG_CHEV}</span><button type="button" class="n-x" aria-label="Dismiss all from this app">${SVG_X}</button>`;
      head.querySelector('.n-app')!.textContent = g.app;
      head.querySelector('.n-prev')!.textContent = [g.preview.summary, g.preview.body].filter(Boolean).join(' · ');
      const toggle = (): void => {
        if (expanded.has(g.app)) expanded.delete(g.app); else expanded.add(g.app);
        render();
      };
      head.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('.n-x')) return;
        toggle();
      });
      head.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
      });
      head.querySelector('.n-x')!.addEventListener('click', () => {
        notes = notes.filter((n) => n.app !== g.app);
        render();
      });
      li.append(head);
      if (open) {
        const ul = document.createElement('ul');
        ul.className = 'n-entries';
        [...g.criticals, ...g.entries].forEach((e) => ul.append(entryRow(e)));
        li.append(ul);
      }
      list.append(li);
    });

    empty.hidden = gs.length > 0;
    list.hidden = gs.length === 0;
    clearBtn.hidden = gs.length === 0;
    newEl.hidden = u === 0;
    newTxt.textContent = `${u} NEW`;
    badges.forEach((b) => { b.textContent = String(u); b.hidden = u === 0; });
    ctx.relayout();
  }

  clearBtn.addEventListener('click', () => { notes = []; render(); });
  dndBtn.addEventListener('click', () => {
    dnd = !dnd;
    dndBtn.setAttribute('aria-pressed', String(dnd));
    dndBtn.title = dnd ? 'Do not disturb: on' : 'Do not disturb';
  });

  function renderToast(): void {
    const n = toastNote;
    if (!n) return;
    toastBody.innerHTML = `
      <span class="n-tile big">${diamond(n.critical)}</span>
      <div class="t-col">
        <p class="t-app"></p>
        <p class="t-sum">${n.critical ? '<i class="n-ember" aria-hidden="true"></i>' : ''}<span></span></p>
        <p class="t-text"></p>
        ${n.actions.length ? '<div class="t-acts"></div>' : ''}
      </div>`;
    toastBody.querySelector('.t-app')!.textContent = n.app;
    toastBody.querySelector('.t-sum span')!.textContent = n.summary;
    toastBody.querySelector('.t-text')!.textContent = n.body;
    const acts = toastBody.querySelector('.t-acts');
    n.actions.forEach((a, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'act' + (i === 0 ? ' first' : '');
      b.textContent = a;
      b.addEventListener('click', (e) => { e.stopPropagation(); end(); });
      acts!.append(b);
    });
    ctx.relayout();
  }

  function end(): void {
    window.clearTimeout(toastTimer);
    toastNote = null;
    ctx.closeToast();
  }

  toastBody.addEventListener('click', end);

  function send(): void {
    const s = SAMPLES[sampleIx++ % SAMPLES.length];
    const n: Note = { ...s, id: nextId++, t: Date.now(), seen: false };
    notes.push(n);
    if (ctx.isOpen('inbox')) {
      // The inbox is open: it updates in place. The notification counts as seen after the usual pause.
      render();
      onInbox();
      return;
    }
    render();
    if (dnd) return; // Silenced. It waits in the inbox.
    toastNote = n;
    ctx.toast();
    renderToast();
    window.clearTimeout(toastTimer);
    if (!n.critical) toastTimer = window.setTimeout(end, 4500);
  }

  function onInbox(): void {
    window.clearTimeout(seenTimer);
    seenTimer = window.setTimeout(() => {
      notes.forEach((n) => { n.seen = true; });
      render();
    }, 1400);
  }

  render();

  return { onInbox, send, unread, renderToast };
}
