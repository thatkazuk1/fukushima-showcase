# fukushima-showcase

The public site of [Fukushima](https://github.com/thatkazuk1/fukushima), a desktop shell for Hyprland.
It is planned for `https://fukushima.kazuki.uk`.

The site has two jobs:

1. It shows Fukushima with an interactive demo. The demo recreates the interface in HTML, CSS and TypeScript. It runs as a scroll story with 20 chapters.
2. It hosts the privacy policy that Google needs to check the Google Calendar access of the app.

The demo is not the app. All data in it is example data. The site has no tracker, no cookie and no third-party script.

## Quick start

```bash
npm install
npm run dev
```

The dev server runs at `http://localhost:4321`.

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server. |
| `npm run build` | Build the static site into `dist/`. |
| `npm run preview` | Serve the built site. |
| `npm run check` | Check the types in `.astro` and `.ts` files. |

The `Makefile` wraps these commands and adds a few more. Run `make` to list the targets.

Node 20.3 or newer is required. Astro 5 is the newest major version that supports Node 20.

Known limit: `npm run check` needs Node 20.19 or newer (or Node 22). It fails on Node 20.12 with `ERR_REQUIRE_ESM`. `npm run build` works on Node 20.12.

## Pages

| URL | File | Content |
|---|---|---|
| `/` | `src/pages/index.astro` | The scroll story and the demo. |
| `/google-data/` | `src/pages/google-data.astro` | The Google data that the app reads, and the permission table. |
| `/privacy/` | `src/pages/privacy.astro` | The Privacy Policy. The text is in `src/content/privacy.mdx`. |
| `/credits/` | `src/pages/credits.astro` | The author and the source of each wallpaper. |

Facts that more than one page uses (the permission list, the contact address, the dates) are in `src/data/fukushima.ts`.

## Assets

- **Wallpapers:** ten public-domain works from Wikimedia Commons, in `public/wallpapers/`. The credits page lists them.
- **Fonts:** Bricolage Grotesque (titles), Hanken Grotesk (body) and Commit Mono (labels) for the page text. The demo pill uses Inter, and the kanji uses Zen Kaku Gothic New. All fonts come from `@fontsource` packages and load from this site.

## More

Engineering rules (setup, layout, privacy, style, checks and git) are in [CONTRIBUTING.md](CONTRIBUTING.md).
