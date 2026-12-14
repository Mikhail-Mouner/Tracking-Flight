# EK Flight Deck — Flight Tracker

A family flight tracker for Emirates cabin crew: live flight status, monthly
flight hours, dual time zones, layover contact windows, and a shareable crew
view. Built with React, TypeScript, and Vite.

**Live app:** https://mikhail-mouner.github.io/Tracking-Flight/

## Features

- **Dashboard** — at-a-glance view of the active rotation, next flight, dual
  time zones (home and base), progress, and monthly hours.
- **Rotating route globe** — the active flight drawn on an interactive dotted
  Earth with departure/arrival markers, a great-circle arc, and a plane that
  advances with real progress. Drag (or use arrow keys) to spin it; it
  auto-rotates and pauses on hover, with reduced-motion support.
- **Track a flight** — look up a flight by number and date, with live or
  deterministic demo data.
- **Flight history** — review logged flights and monthly totals.
- **Crew view** — contact windows and layover details to share with family.
- **Settings** — name, base/time zone preferences, language, demo mode, API key,
  storage location, and JSON export/import of your data.
- **Bilingual (English / العربية)** — switch language from the top bar or
  Settings; the full UI, toasts, and library messages are translated, and the
  layout flips to right-to-left (RTL) for Arabic.
- **Motion** — page transitions, staggered card entrances, an animated
  traveling plane on route lines, and count-up stats, all respecting the
  user's reduced-motion preference.
- Data is stored in the browser (`localStorage`) by default, or auto-saved to a
  JSON file you choose in Settings (Chrome/Edge desktop). Nothing is sent to a
  server except optional live lookups.

## Tech stack

- React 19 + React Router 7
- TypeScript 5
- Vite 8
- Tailwind CSS 4
- date-fns / date-fns-tz
- motion (animations) + Noto Sans Arabic (Arabic typography)
- cobe (interactive WebGL globe)
- Vitest + Testing Library
- AeroDataBox (RapidAPI) for optional live flight data

## Getting started

Requires Node.js 20+ and npm.

```bash
npm install
npm run dev
```

The dev server respects the configured base path, so open
http://localhost:5173/Tracking-Flight/.

## Storage: browser or file

The default store is the browser's `localStorage`, which works on every browser
and keeps a single copy on this device.

On Chromium desktop (Chrome/Edge) you can switch **Settings → Where your data is
saved** to a JSON file you control:

- The app reads and writes the file automatically after every change, with a
  short debounce.
- The file handle is remembered in IndexedDB. Browsers may ask you to reconnect
  and re-grant permission after a restart; a banner appears when that is needed.
- Copy keeps the browser copy as a backup. Move clears the browser copy and turns
  off the safety mirror, so the file becomes the only copy. The app never
  deletes a file; switching back to browser storage leaves it on disk.
- The data file includes your API key if you added one. Keep it private.
- If a file is deleted, renamed, or permission is revoked, the app falls back to
  the browser copy and offers to reconnect, choose another file, or continue
  with browser storage.
- File mode is disabled in browsers without the File System Access API
  (for example Safari or Firefox).

Existing JSON export/import remains available for manual backups.

## Live data vs demo mode

Demo mode is enabled by default and uses deterministic mock data, so the app
works fully offline. To use live flight data, provide an
[AeroDataBox](https://rapidapi.com/aedbx-aedbx/api/aerodatabox) RapidAPI key in
either place:

- In the app under **Settings → AeroDataBox RapidAPI key**, or
- At build/dev time via an env variable:

```bash
# .env
VITE_AERODATABOX_KEY=your_rapidapi_key
```

Live requests are cached and rate-limited client-side.

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build to `dist/` (also generates `404.html`) |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript compiler |
| `npm run test` | Run Vitest in watch mode |
| `npm run test:run` | Run the test suite once |
| `npm run test:coverage` | Run tests with coverage |
| `npm run deploy` | Build and publish `dist/` to the `gh-pages` branch |

## Deployment

The app is deployed to GitHub Pages from the `gh-pages` branch (see the
`deploy` script). `vite.config.ts` sets `base: '/Tracking-Flight/'`, and the
build copies `index.html` to `404.html` so client-side routes resolve on
refresh.

```bash
npm run deploy
```

## Project structure

```
src/
  components/   UI, layout, and flight-specific components
  hooks/        Store, data fetching, and utility hooks
  lib/          API client, datetime, summary, storage/file persistence, export/import, mock data
  pages/        Route pages (Dashboard, Track, History, Crew, Settings)
  types/        Shared TypeScript types
  test/         Test setup
```

## License

Private project. All rights reserved.
