# Enhancement Plan — Motion, Icons & Bilingual (EN/AR)

Decisions locked in:

- **Animations:** `motion` library (framer-motion successor, imported from `motion/react`)
- **Translation:** Full app — pages, toasts, and library/API messages
- **Arabic typography:** `@fontsource-variable/noto-sans-arabic`
- **Default language:** English (`en`)

## Current state

- The full `en`/`ar` dictionary in `src/lib/i18n.ts` was recovered from a
  dangling git blob after the working tree was reset to `HEAD`.
- Language is persisted in settings with `'en'` as default (`src/lib/storage.ts`),
  validated in `src/lib/validation.ts`, and synced to
  `document.documentElement.lang`/`dir` by `StoreProvider`.
- `useI18n()` hook added; `motion` + Noto Sans Arabic installed; `MotionConfig`
  and Arabic font wired in `main.tsx`/`index.css`/`index.html`.
- Language switcher UI, page/component/lib translation, UI `aria-label`s, RTL
  polish, and motion/animations are done. Phase 5 automated verification and
  docs are complete; a manual en/ar × light/dark browser pass is the only
  remaining human check.

---

## Phase 0 — Foundations & dependencies ✅

- Install `motion` and `@fontsource-variable/noto-sans-arabic`.
- `main.tsx`: import the Arabic font; wrap app in `<MotionConfig reducedMotion="user">`.
- `index.css`: add `--font-arabic` to `@theme`, apply under `:root[lang="ar"] body`,
  and add motion tokens (glow, float, pulse-ring).
- Add `useI18n()` hook returning `{ t, language, dir }` from `settings.language` so
  React consumers re-render reliably on switch.
- `index.html`: early inline script to apply saved `dir`/`lang` before paint
  (like the existing theme script).
- Verify baseline: `npm run typecheck && npm run lint && npm run test:run`.

## Phase 1 — Language switch core ✅

- Add a **Language** card to `SettingsPage` with an EN/العربية segmented control
  (`LANGUAGES`, `updateSettings({ language })`; `set.language.*` keys exist).
- Add a one-tap EN/ع toggle in `Topbar` beside `ThemeToggle`.
- Keep `StoreProvider` `documentElement.lang`/`dir` sync.
- Add tests for language persistence and `dir="rtl"`.

## Phase 2 — Full translation coverage ✅

- `TrackPage`, `HistoryPage`, `CrewViewPage`, `SettingsPage`, and finish
  `DashboardPage` — replace hardcoded strings/toasts with existing
  `track.*` / `hist.*` / `crew.*` / `set.*` / `dash.*` keys.
- Re-apply translation to flight components (`FlightHero`, `FlightProgress`,
  `DualTimeCard`, `TelemetryGrid`, `TimesBreakdown`, `StatusBadge`,
  `SourceBadge`, `DayOffsetBadge`, `RouteLine`) and layout pieces
  (`Sidebar`, `Topbar`, `MobileNav`, `Logo`, `HomeClock`, `ThemeToggle`).
- Translate date/duration helpers in `src/lib/datetime.ts`, crew lib modules
  (`alerts`, `contactWindows`, `copySummary`, `rotations`).
- Translate shared `aria-label`s: `Dialog`, `Drawer`, `Toast`, `Select`,
  `TimeZoneCombobox`, `Switch`.
- Translate `lib/api` notices/errors (`noticeForCode`, `INVALID_NUMBER`, date
  validation) — add keys; update `src/lib/api/index.test.ts`.
- Audit for any remaining English literals under `src`.

## Phase 3 — RTL polish ✅

- Replace physical utilities with logical ones (`start/end`, `ms/me`, `ps/pe`,
  `text-start/end`, `border-s/e`).
- Fix `Input` icon/suffix, `Select` chevron, `Switch` thumb, `Drawer` slide side,
  `HistoryPage` grid direction/`text-left`, `TimeZoneCombobox` padding.

## Phase 4 — Motion, icons & delight (with `motion`) ✅

- Route transitions: `AnimatePresence` + keyed `motion.div` on `pathname` in `AppShell`. ✅
- Staggered card/stat entrances and list layout animations (`layout`, removal via
  `AnimatePresence`). ✅
- `layoutId` sliding active-nav indicator in `Sidebar`/`MobileNav`. ✅
- Traveling plane on `RouteLine`/`FlightProgress` (motion value → x/left %),
  pulsing live/en-route dot. ✅
- Count-up stat numbers (`useSpring`/`animate`), hover lift + icon micro-motion on
  cards/buttons. ✅
- Toast enter/exit, floating logo & empty-state icons. ✅
- All gated by `MotionConfig` / `useReducedMotion`. ✅

## Phase 5 — Verification & docs ✅

- `npm run typecheck`, `npm run lint`, `npm run test:run` all pass (56 tests). ✅
- Added `src/lib/i18n.test.ts` (language metadata, direction, translation,
  interpolation, fallback, months, progress labels) and
  `src/hooks/useI18n.test.tsx` (default en/ltr, ar/rtl switch + document sync,
  unsupported-language fallback). ✅
- README updated with language (EN/AR, RTL) and motion features. ✅
- Manual pass in en/ar × light/dark — human follow-up.

## Phase 6 — Interactive route globe ✅

- Added `cobe` and `src/lib/airportCoordinates.ts` (static coordinates for all
  130 bundled airports, generated from the mwgg/Airports dataset).
- Added `src/lib/geo.ts` (airport lookup, great-circle slerp, route
  orientation) and `src/lib/globeScene.ts` (theme palette, markers, arcs).
- Added `src/components/flight/FlightGlobe.tsx`: theme-aware dotted Earth,
  departure/arrival/plane markers, full + flown great-circle arcs, auto-rotate,
  drag/inertia rotation, arrow-key rotation, pause/play, reduced-motion
  support, and a CSS fallback when WebGL is unavailable.
- Dashboard renders the globe full-width under the stats card; EN/AR keys added.
- Tests: `geo.test.ts`, `globeScene.test.ts`, `FlightGlobe.test.tsx`, plus an
  App dashboard assertion.

## Phase 7 — Selectable storage: browser vs. JSON file ✅

- Added device-level storage config (`ekflight.storage.v1`), a localStorage
  safety mirror, and `ekflight.language` for early-paint language.
- Added File System Access support detection, pickers, read/write helper, and
  IndexedDB handle persistence with an in-memory fallback.
- Added debounced, serialized file writes with mirror-first saves and status
  events; flush on switch and page hide.
- StoreProvider now hydrates from the mirror, then the file; newer data wins,
  and file mode without a mirror shows a reconnect gate.
- Settings has a storage card: browser/file selector, create/open/change file,
  reconnect, status badges, Copy/Move dialogs, and existing-file load/replace.
  App-wide banner surfaces permission, missing-file, and write problems.
- EN/AR storage copy added; privacy/backup copy made storage-aware.
- Tests: storage config, `parseAppData`, File System Access helpers, handle
  store fallback, file persistence, settings storage card, gate integration,
  and i18n storage keys (109 tests total).

---

## Affected files (overview)

- Config/bootstrap: `package.json`, `index.html`, `src/main.tsx`, `src/index.css`
- i18n: `src/lib/i18n.ts`, new `src/hooks/useI18n.ts`, `src/hooks/StoreProvider.tsx`
- Pages: `src/pages/{Dashboard,Track,History,CrewView,Settings}Page.tsx`
- UI: `src/components/ui/{Dialog,Drawer,Toast,Select,Input,Switch,TimeZoneCombobox,EmptyState,Stat}.tsx`
- Layout: `src/components/layout/{AppShell,Topbar,Sidebar,MobileNav,Logo}.tsx`
- Flight: `src/components/flight/{RouteLine,FlightProgress,FlightHero,FlightGlobe}.tsx`
- Globe: `src/lib/{airportCoordinates,geo,globeScene}.ts`, tests
- Lib: `src/lib/api/{index,errors}.ts`, tests
