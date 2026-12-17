# fukushima-showcase

Scroll through the desktop shell. Try it. Nothing leaves your browser.

## Table of Contents

- [About the Project](#about-the-project)
- [Project Status](#project-status)
- [Features](#features)
- [Architecture](#architecture)
- [Known Limitations](#known-limitations)
- [Getting Started](#getting-started)
  - [Dependencies](#dependencies)
  - [Technology Stack](#technology-stack)
  - [Third-party Services](#third-party-services)
- [Installation & Development](#installation--development)
  - [Validation](#validation)
  - [Orchestrator](#orchestrator)
- [How to Get Help](#how-to-get-help)
- [Contributing](#contributing)
- [Authors](#authors)
  - [Repo Activity](#repo-activity)
- [License](#license)
- [Acknowledgements](#acknowledgements)

## About the Project

fukushima-showcase is the public site of [Fukushima](https://github.com/thatkazuk1/fukushima). Fukushima is a desktop shell for Hyprland on Linux. The site has two jobs.

1. It shows Fukushima with a live demo. A scroll story starts on a laptop that boots, shows a login screen and zooms into the desktop. The story then opens each surface of the shell: the launcher, the calendar, the wallpaper picker, the weather, the sound mixer, the Wi-Fi list and more.
2. It hosts the pages that Google needs to check the Google Calendar access of the app: the Privacy Policy and a short page about the Google data that the app reads.

The demo recreates the interface in HTML, CSS and TypeScript. It is not the app, and it shows no screenshot. All data in it is example data. The pages load no third-party script, set no cookie and use no browser storage.

GitHub Pages hosts the site at **<https://fukushima.kazuki.uk>**. See [Project Status](#project-status) for the state of the deployment.

## Project Status

This is a prototype. The site builds four pages, and the demo works in the desktop and mobile layouts that I tested.

A GitHub Actions workflow (`.github/workflows/pages.yml`) builds the site and publishes it to GitHub Pages on each push to `master`.

Open work:

- The DNS record for `fukushima.kazuki.uk` must point to GitHub Pages: a `CNAME` record from `fukushima` to `thatkazuk1.github.io`. Until then, GitHub serves the site only at its own address.
- The site lists the narrow Google permissions that are planned. The Fukushima app still requests `calendar.readonly`. Change the app before the Google review.
- Three demo surfaces (Display, Media and Clipboard) were not compared with a clean capture of the running app.

The remote is `thatkazuk1/fukushima-showcase` on GitHub. `master` is the default branch. Change it only through a pull request.

## Features

- A scroll story with 20 chapters. Each chapter opens one surface of the shell.
- A laptop frame with a boot screen, a login screen and a zoom into the desktop.
- 23 demo surfaces, including the calendar, launcher, wallpaper picker, weather, usage dashboard, notifications, workspaces, sound, media, recorder, battery, system monitor, Wi-Fi, Bluetooth, clipboard, power and the Appearance pages.
- Ten public-domain wallpapers. A theme engine takes its accent colours from the chosen wallpaper.
- Keyboard control, touch control and a reduced-motion mode for every surface.
- A Privacy Policy and a Google data page. Both read one list of permissions and one contact address from a single file.
- A credits page with the author and the source of each wallpaper.
- No tracker, no cookie, no browser storage and no font CDN. The scan in `make privacy` checks this.

## Architecture

fukushima-showcase is a static [Astro](https://astro.build) 5 site. The demo is plain TypeScript with no UI framework.

```text
src/
├── pages/        One file for each URL: home, Google data, Privacy Policy, credits.
├── layouts/      The page shell and the footer.
├── components/   Pill.astro (the demo: markup, CSS and the script that joins the surfaces) and ScopeTable.astro.
├── content/      The text of the Privacy Policy, in MDX.
├── data/         Facts that more than one page uses: permissions, contact address, dates.
├── lib/          One module for each surface, the scroll story and the theme engine.
└── styles/       Global CSS and theme tokens.
public/
├── wallpapers/   Ten wallpapers, each in a full size and a small size.
├── favicon.*     The shokunbi icon (ICO, SVG and the Apple touch icon).
└── CNAME         The host name for GitHub Pages.
.github/workflows/pages.yml   Builds the site and deploys it to GitHub Pages.
```

- `src/components/Pill.astro` sizes every part with `calc(N * var(--u))`, where N is a logical pixel of the app. A layout function scales the pill to fit the window.
- `src/lib/story.ts` maps the scroll position to a chapter. It drives the laptop, the wallpaper and the open surface.
- `src/lib/theme.ts` holds the wallpaper list and the theme engine, which uses `@material/material-color-utilities`.
- `src/data/fukushima.ts` is the one source for the permission list. The policy and the Google data page both read it.

Each surface script has an API that the pill calls. The surfaces talk to each other only through events on `document` (`fk:command`, `fk:wallpaper`, `fk:fit` and `fk:display`).

## Known Limitations

The site is a prototype and it shows only what the app does, not how well it runs.

- The demo is a recreation. A real Fukushima screen can differ from it in small ways.
- Display (the screen settings), Media and Clipboard were not built from a clean capture of the running app. Each has a `TODO` in its source file.
- The Main display options in the pill layout (Minimal, Classic and System) change only their own state. Nobody has checked what they look like in the app.
- The project has no automated tests. Validation is the build and the privacy scan.
- `npm run check` needs Node 20.19 or newer. It fails on Node 20.12.
- I tested mobile on a 375 px window for the main surfaces only. I did not test the wallpaper hold-to-delete action by hand.
- The demo pill keeps the Inter font. The rest of the page uses another set of fonts.

## Getting Started

### Dependencies

To run the site on your computer:

- **git** - to clone the repository.
- **Node.js 20.3 or newer** - the range in `package.json` is `^20.3.0 || >=22.0.0`. Astro 5 is the newest major version that supports Node 20.
- **npm** - it installs the packages.
- **make** - optional. The `Makefile` wraps the commands.

### Technology Stack

- **Astro 5 and MDX** - the pages and the Privacy Policy text.
- **TypeScript** - the demo, the scroll story and the theme engine.
- **Material Color Utilities** - the colour roles of the theme engine.
- **Fontsource** - self-hosted fonts: Bricolage Grotesque, Hanken Grotesk, Commit Mono, Inter and Zen Kaku Gothic New.
- **GNU Make** - local tasks.

### Third-party Services

The site calls no third-party service at runtime. These services are part of the plan:

- **GitHub** - the source of the Fukushima app, and the host of the site (GitHub Pages).
- **Wikimedia Commons** - the source of the wallpapers. I downloaded them once. The site serves its own copies.

## Installation & Development

```bash
git clone <this repository>
cd fukushima-showcase
make install        # npm install
make dev            # start the dev server on http://127.0.0.1:4321
```

Run `make` to list all targets. These are the main ones:

| Target | What it does |
|---|---|
| `make dev` | Start the dev server. |
| `make dev-stop` | Stop the process that listens on the dev port. |
| `make build` | Build the static site into `dist/`. |
| `make preview` | Build, then serve `dist/`. |
| `make clean` | Delete `dist/` and `.astro/`. |

Without `make`, use `npm install`, `npm run dev`, `npm run build` and `npm run preview`.

### Validation

Run the build and the privacy scan:

```bash
make verify
```

The scan searches `src/` and `public/` for browser storage, cookies, CDN fonts, outside scripts and network calls. It fails when it finds a match. On Node 20.19 or newer, run `make check` for the type check.

### Orchestrator

The `dispatch-*` targets wrap the private `.dispatch/run` script of the agent orchestrator. They need the `.dispatch/` folder, which git does not track.

```bash
make dispatch-lint
make dispatch-run PROMPT=<file> FILES=<a,b> [TIER=medium] [CONFIRM=1]
make dispatch-clean TASK=<id>
```

## How to Get Help

For a problem with the site, open an issue in [this repository](https://github.com/thatkazuk1/fukushima-showcase/issues). Write to [tech@kazuki.uk](mailto:tech@kazuki.uk) for questions about the site or about the Google data. For bugs in Fukushima itself, open an issue in the [Fukushima repository](https://github.com/thatkazuk1/fukushima/issues).

This is a small project with a single maintainer. There is no support channel or service-level agreement.

## Contributing

Pull requests are welcome after the repository gets a remote. See [`CONTRIBUTING.md`](CONTRIBUTING.md) for the setup, the privacy rules, the demo rules, the style and the git rules.

Keep these rules in mind:

- Never add a tracker, a cookie, browser storage or a third-party script.
- Use only example data in the demo.
- Check each surface against the running app.
- Mark each claim that you cannot check with a `TODO` marker.

**[Back to top](#table-of-contents)**

## Authors

**Desmond Edem** ([@thatkazuk1](https://github.com/thatkazuk1)) - project creator and sole maintainer.

### Repo Activity

The git history starts at one base commit. Each plan of the UI sprint has its own commit. Commit messages follow Conventional Commits.

## License

No open-source license is currently included. Copyright remains with the project author. The wallpapers are public-domain works. The credits page lists them.

## Acknowledgements

- **Emil Kowalski** - the `improve-animations` skill that audited the motion of the demo.
- **Wikimedia Commons and the artists** - the public-domain wallpapers.
- **Fontsource** - the packages that serve the fonts from this site.
