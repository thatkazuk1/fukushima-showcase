# Contributing

This file is the one source for engineering rules of `fukushima-showcase`.

## Setup

1. Install Node 20.3 or newer.
2. Run `npm install`.
3. Run `npm run dev`.

## Layout

| Path | Holds |
|---|---|
| `src/pages/` | One file for each URL. |
| `src/layouts/` | Page shells. |
| `src/components/` | Components. `Pill.astro` is the live demo. |
| `src/content/` | Long text, in MDX (the privacy policy). |
| `src/data/` | Facts that more than one page uses. |
| `src/lib/` | Code without markup (the theme engine). |
| `src/styles/` | Global CSS and the theme tokens. |
| `public/` | Files that the site serves as they are. |

## Privacy rules for the site

These rules protect the Google review. Do not break them.

1. Add no tracker, no analytics, no cookie and no third-party script.
2. Serve fonts and all other files from this site. Do not load them from another host.
3. Store nothing in the browser (no `localStorage`, no cookie). The demo keeps its state in memory only.
4. The home page must be static. It must not redirect to another URL.
5. Never claim that Google approved or verified the app.
6. Use example data in the demo. Never use real data of a person (calendar events, app lists, usage figures, names of networks or devices).
7. Mark each claim that you cannot check with a `TODO` marker (`<mark class="todo">`). Remove all markers before the site goes live.

## The demo

1. The demo recreates the Fukushima interface. It is not the app. Keep the label "Interactive demo" visible.
2. Take colours and sizes from the Fukushima source (`config/Theme.qml` and `modules/surfaces/`). Do not guess.
3. Sizes in `Pill.astro` use `calc(N * var(--u))`. N is a logical pixel of the app.
4. Each surface must work with the keyboard and must respect `prefers-reduced-motion`.

## Style

1. Write text in ASD-STE100 (Simplified Technical English): short sentences, active voice, no idioms.
2. Use TypeScript in scripts. Keep functions small.
3. Use one word for one thing.

## Checks

Run these before a pull request:

```bash
npm run check
npm run build
```

## Git

1. Never push to `master` (or `main`). Use a branch and a pull request.
2. Write commit messages in the imperative: `feat(demo): add the launcher surface`.
3. Do not commit `.claude/`, `CLAUDE.md` or `node_modules/`.
