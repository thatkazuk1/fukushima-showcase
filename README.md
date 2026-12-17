# fukushima-showcase

The public site of [Fukushima](https://github.com/thatkazuk1/fukushima), a desktop shell for Hyprland.
It is planned for `https://fukushima.kazuki.uk`.

The site has two jobs:

1. It shows Fukushima with an interactive demo. The demo recreates the interface in HTML, CSS and TypeScript.
2. It hosts the privacy policy that Google needs to check the Google Calendar access of the app.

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

Node 20.3 or newer is required. Astro 5 is the newest major version that supports Node 20.

Known limit: `npm run check` needs Node 20.19 or newer (or Node 22). It fails on Node 20.12 with `ERR_REQUIRE_ESM`. `npm run build` works on Node 20.12.

## Pages

| URL | File |
|---|---|
| `/` | `src/pages/index.astro` |
| `/privacy/` | `src/pages/privacy.astro`, text in `src/content/privacy.mdx` |

Facts that more than one page uses (permission list, contact, dates) are in `src/data/fukushima.ts`.

## More

Engineering rules are in [CONTRIBUTING.md](CONTRIBUTING.md).
