# Rotating Earth with the current trip on the Dashboard

Decisions locked in: **Cobe dotted globe**, **full-width card below the stats**,
**focus flight only with drag + auto-rotate**.

## 1. Dependency & coordinate data

- `npm install cobe` (~6 KB, zero deps, native `arcs` + `markers`; ships
  TypeScript types).
- No airport coordinates exist today. Add `src/lib/airportCoordinates.ts`:
  - `AIRPORT_COORDS: Record<string, [lat, lon]>` covering every IATA in
    `src/lib/airports.ts` (~130).
  - Generate once from a public dataset (OurAirports / `mwgg/Airports`) filtered
    to our IATA list, so values are accurate; keep it a plain static map (no
    runtime fetch).
- Add a test asserting every `AIRPORTS` entry has coordinates.

## 2. Geo helpers — `src/lib/geo.ts`

- `type LatLon = [number, number]`
- `airportLatLon(airport)` → coordinate lookup by IATA (works for live flights
  too, since `mapAirport` preserves IATA).
- `greatCirclePoint(from, to, t)` → slerp position for the traveling plane
  (handles t=0/1, near-antipodal).
- `orientationForRoute(from, to)` → `{ phi, theta }` placing the route midpoint
  toward the viewer, using Cobe's yaw/tilt convention (derived, will be visually
  verified).
- Unit tests for endpoints, midpoint, and orientation.

## 3. Globe component — `src/components/flight/FlightGlobe.tsx`

- Renders a `Card` with:
  - Header: localized title/description; rotation toggle (Pause/Play) + live
    progress %.
  - Responsive canvas (height ~300–420 px) sized via `ResizeObserver`, DPR
    capped at 2.
  - Overlay chips: flight number, `DXB → LHR`, drag hint, and a small legend
    (departure / in-flight / arrival).
- Cobe setup (note: npm `cobe@2.2` has **no `onRender`**, so we drive our own
  `requestAnimationFrame` loop calling `globe.update(...)`):
  - Two arcs: full route (dim) + flown portion (`progress [0, flownFraction]`,
    bright) from `flightProgress().percent`.
  - Markers: departure (emerald), arrival (gold), moving plane marker at
    `greatCirclePoint(..., flownFraction)`.
  - Smoothly eases the flown fraction toward the live target; recomputes on
    `useNow(30_000)`.
  - Theme-aware palette from `useSettings().resolvedTheme` (sand/red in light,
    ink/gold in dark).
  - Drag rotation: pointer events update `phi`/`theta` (tilt clamped), with
    light inertia; auto-rotate pauses while dragging/hovering, resumes after
    idle unless paused.
  - `useReducedMotion()`: start paused, snap progress; drag still works.
  - Keyboard rotation via arrow keys on the focusable canvas; `role="img"` +
    descriptive `aria-label`.
  - Graceful fallback: if WebGL is unavailable (jsdom/unsupported browsers),
    render a static CSS glow sphere + route line and skip the rAF loop (keeps
    tests clean).
- Cleanup: `cancelAnimationFrame`, `globe.destroy()`, disconnect
  `ResizeObserver`, remove listeners.

## 4. Dashboard integration — `src/pages/DashboardPage.tsx`

- Render `<FlightGlobe flight={focusFlight} />` full-width immediately after the
  stats card (before the empty-state / "Flight in focus" section).
- Works with the existing `focusFlight = activeFlight ?? upcoming ?? recent[0]`;
  when null, show the calm rotating Earth centered on DXB/home with a short
  hint.

## 5. i18n — `src/lib/i18n.ts`

Add EN + AR keys (reusing `dash.departure/*` where sensible):
`globe.title`, `globe.desc`, `globe.progress`, `globe.dragHint`, `globe.pause`,
`globe.play`, `globe.legend.departure`, `globe.legend.inFlight`,
`globe.legend.arrival`, `globe.aria`, `globe.noRoute`.

## 6. Tests

- `src/lib/geo.test.ts` — coordinate completeness, slerp endpoints/midpoint,
  orientation.
- `src/components/flight/FlightGlobe.test.tsx` — mock `cobe` to assert it
  receives dep/arr markers + arcs; assert title, route, progress, toggle
  behavior; no WebGL needed.
- Update `src/App.test.tsx` — dashboard shows the globe heading.
- Full suite: `npm run typecheck && npm run lint && npm run test:run`.

## 7. Docs

- README: add "Rotating route globe" feature bullet + `cobe` in tech stack.
- PLAN.md: record the feature (and coordinate data/WebGL fallback notes).

## Notes / risks

- Cobe is WebGL-only; the fallback + jsdom guard prevent blank screens and test
  noise.
- Coordinate data is static and offline; unknown IATA (shouldn't occur since
  flights resolve through `AIRPORTS`) → hide route, show globe + `globe.noRoute`.
- Extra bundle cost is small (~6 KB gzip) with no three.js.
