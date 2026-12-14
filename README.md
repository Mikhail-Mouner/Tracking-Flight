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
  cloud sync status, and JSON export/import of your data.
- **Bilingual (English / العربية)** — switch language from the top bar or
  Settings; the full UI, toasts, and library messages are translated, and the
  layout flips to right-to-left (RTL) for Arabic.
- **Motion** — page transitions, staggered card entrances, an animated
  traveling plane on route lines, and count-up stats, all respecting the
  user's reduced-motion preference.
- Flights, notes, and settings sync automatically to Firebase Firestore under an
  anonymous account. JSON export/import remains available for manual backups.

## Tech stack

- React 19 + React Router 7
- TypeScript 5
- Vite 8
- Tailwind CSS 4
- date-fns / date-fns-tz
- motion (animations) + Noto Sans Arabic (Arabic typography)
- cobe (interactive WebGL globe)
- Vitest + Testing Library
- Firebase Authentication (anonymous) and Firestore
- AeroDataBox (RapidAPI) for optional live flight data

## Getting started

Requires Node.js 20+ and npm.

```bash
npm install
npm run dev
```

The dev server respects the configured base path, so open
http://localhost:5173/Tracking-Flight/.

## Cloud storage (Firebase)

All app data is saved to Google Cloud Firestore using an anonymous Firebase
account. There is no login screen: the first visit creates a permanent anonymous
account in this browser, and every change is written to a single Firestore
document at `users/{uid}` after a short debounce.

### 1. Create the Firebase project

1. Create a project in the [Firebase console](https://console.firebase.google.com/).
2. Under **Authentication → Sign-in method**, enable **Anonymous**.
3. Create a **Firestore Database** (production mode is fine).
4. Add a **Web app** and copy its config values.

### 2. Configure the environment

Create `.env` from `.env.example` and fill in the web app config:

```bash
VITE_FIREBASE_API_KEY=your-firebase-web-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
VITE_FIREBASE_APP_ID=your-firebase-app-id
```

`.env` is git-ignored. Set the same values in your deployment environment
(for example, GitHub Actions secrets) before building.

### 3. Deploy the security rules

The included `firestore.rules` only lets a signed-in user read and write their
own `users/{uid}` document. Deploy them with the Firebase CLI:

```bash
npm install -g firebase-tools
firebase login
firebase deploy --only firestore:rules --project your-project-id
```

### How cloud sync behaves

- Every change is debounced (about 500 ms) and then written to Firestore.
  Pending writes are flushed when the tab is hidden or closed.
- On load, the newest version wins: if the cloud document is newer it replaces
  the local state; otherwise the local state is saved to the cloud.
- Existing `localStorage` data from older versions is migrated once, then cleared.
- The UI shows a connecting gate on first load and a banner with a retry action
  if Firebase is unreachable or the rules reject the request.
- The anonymous account is tied to this browser. Clearing site data or using
  another device starts a new, empty account, so export a backup regularly.
- The Firestore document includes your AeroDataBox API key if you added one.
  Anyone with the account ID and access to the Firebase project can read it.
- Firestore documents are limited to 1 MiB. The app shows an error instead of
  writing an oversized document.

JSON export/import in Settings remains available for manual backups and moving
data between accounts.

### Troubleshooting

- **`auth/configuration-not-found`** — Firebase Authentication is not set up for
  the project behind these credentials. Open
  [Authentication](https://console.firebase.google.com/project/tracking-flight-c7f2f/authentication/providers)
  and click **Get started**, then enable the **Anonymous** provider. Also confirm
  all six `VITE_FIREBASE_*` values come from the same web app.
- **`auth/unauthorized-domain`** — add `localhost` (for development) and your
  deployed host under **Authentication → Settings → Authorized domains**.
- **Changes to `.env` are ignored** — Vite only reads env files at startup.
  Restart `npm run dev`, or rebuild for production.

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
  lib/          API client, datetime, summary, Firebase/cloud persistence, export/import, mock data
  pages/        Route pages (Dashboard, Track, History, Crew, Settings)
  types/        Shared TypeScript types
  test/         Test setup
```

## License

Private project. All rights reserved.
