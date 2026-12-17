# Contributing

This file is the one source for engineering rules of `fukushima-showcase`.

## Setup

1. Install Node 20.3 or newer.
2. Run `npm install`.
3. Run `npm run dev`.

## Layout

| Path | Holds |
|---|---|
| `src/pages/` | One file for each URL (home, Google data, Privacy Policy, credits). |
| `src/layouts/` | Page shells. |
| `src/components/` | Components. `Pill.astro` is the live demo. |
| `src/content/` | Long text, in MDX (the privacy policy). |
| `src/data/` | Facts that more than one page uses. |
| `src/lib/` | Code without markup: one script for each demo surface, the scroll story (`story.ts`) and the theme engine (`theme.ts`). |
| `src/styles/` | Global CSS and the theme tokens. |
| `public/` | Files that the site serves as they are. The wallpapers are in `public/wallpapers/`. |

## Privacy rules for the site

These rules protect the Google review. Do not break them.

1. Add no tracker, no analytics, no cookie and no third-party script.
2. Serve fonts and all other files from this site. Do not load them from another host.
3. Store nothing in the browser (no `localStorage`, no cookie). The demo keeps its state in memory only.
4. The home page must be static. It must not redirect to another URL.
5. Never claim that Google approved or verified the app.
6. Use example data in the demo. Never use real data of a person (calendar events, app lists, usage figures, names of networks or devices).
7. Mark each claim that you cannot check with a `TODO` marker (`<mark class="todo">`). Remove all markers before the site goes live.
8. Put no screenshot of the app on a public page. The demo is live and interactive.
9. Use only public-domain or freely licensed pictures. Add the author and the source of each one to the credits page.
10. In MDX, write a link that has a value from `src/data/fukushima.ts` as an `<a href={...}>` tag. The Markdown link form does not fill in the value.

## The demo

1. The demo recreates the Fukushima interface. It is not the app. Keep the label "Interactive demo" visible.
2. Take colours and sizes from the Fukushima source (`config/Theme.qml` and `modules/surfaces/`). Do not guess.
3. Sizes in `Pill.astro` use `calc(N * var(--u))`. N is a logical pixel of the app.
4. Each surface must work with the keyboard and must respect `prefers-reduced-motion`. In reduced motion, keep short fades and remove movement.
5. Check each surface against the running app. Do not build a surface from the QML source alone.
6. Use the motion tokens in `Pill.astro` (`--ease-out`, `--ease-in-out`, `--dur-morph`). Do not type a new easing curve.
7. Put every `:hover` rule inside the `@media (hover: hover) and (pointer: fine)` block. Keyboard focus styles stay outside it.
8. The scroll story writes its values on the elements that use them. Do not set CSS variables on a parent element for each scroll frame.

## Style

1. Write text in ASD-STE100 (Simplified Technical English): short sentences, active voice, no idioms.
2. Use TypeScript in scripts. Keep functions small.
3. Use one word for one thing.
4. Use the font variables `--font-display`, `--font-body` and `--font-label` for page text. The demo pill keeps `--font` (Inter).

## Checks

Run these before a pull request:

```bash
npm run check
npm run build
```

`make verify` runs the build and a scan of `src/` and `public/` for storage, trackers and calls to other hosts. `make dev-stop` stops the dev server. The `dispatch-*` targets wrap the private `.dispatch/run` script. Run `make` to list all targets.

## Git

1. Never push to `master` (or `main`). Use a branch and a pull request.
2. Write commit messages in the imperative: `feat(demo): add the launcher surface`.
3. Do not commit `.claude/`, `CLAUDE.md` or `node_modules/`.
