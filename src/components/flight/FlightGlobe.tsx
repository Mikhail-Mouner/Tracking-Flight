import { useEffect, useMemo, useRef, useState } from 'react';
import createGlobe from 'cobe';
import { Pause, Plane, Play } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import type { Flight } from '@/types/flight';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useI18n } from '@/hooks/useI18n';
import { useSettings } from '@/hooks/useStore';
import { useNow } from '@/hooks/useNow';
import { cn } from '@/lib/cn';
import { flightProgress, routeLabel } from '@/lib/datetime';
import { airportLatLon, orientationForRoute } from '@/lib/geo';
import { buildGlobeArcs, buildGlobeMarkers, globePalette } from '@/lib/globeScene';

const TILT_LIMIT = 1.15;
const IDLE_PHI = -0.6;
const IDLE_THETA = 0.2;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function LegendDot({ tone, label }: { tone: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-2 py-1 text-[10px] font-semibold text-slate-600 backdrop-blur dark:bg-ink-900/70 dark:text-slate-300">
      <span className={cn('h-1.5 w-1.5 rounded-full', tone)} />
      {label}
    </span>
  );
}

export function FlightGlobe({
  flight,
  className,
}: {
  flight: Flight | null;
  className?: string;
}) {
  const { t } = useI18n();
  const { resolvedTheme } = useSettings();
  const reduceMotion = useReducedMotion();
  const now = useNow(30_000);

  const departure = flight ? airportLatLon(flight.departure.airport) : undefined;
  const arrival = flight ? airportLatLon(flight.arrival.airport) : undefined;
  const hasRoute = Boolean(departure && arrival);
  const progress = flight ? flightProgress(flight, now).percent : 0;

  const palette = useMemo(() => globePalette(resolvedTheme === 'dark'), [resolvedTheme]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<ReturnType<typeof createGlobe> | null>(null);
  const displayRef = useRef(0);
  const paletteRef = useRef(palette);
  const progressRef = useRef(progress / 100);
  const reduceMotionRef = useRef(Boolean(reduceMotion));
  const pausedRef = useRef(Boolean(reduceMotion));
  const [paused, setPaused] = useState(() => Boolean(reduceMotion));
  const [webglReady] = useState(
    () =>
      typeof WebGLRenderingContext !== 'undefined' ||
      typeof WebGL2RenderingContext !== 'undefined',
  );

  useEffect(() => {
    paletteRef.current = palette;
    const globe = globeRef.current;
    if (!globe) return;
    globe.update({
      baseColor: palette.baseColor,
      markerColor: palette.markerColor,
      glowColor: palette.glowColor,
      dark: palette.dark,
      mapBrightness: palette.mapBrightness,
      diffuse: palette.diffuse,
      markers: buildGlobeMarkers(departure, arrival, displayRef.current, palette),
      arcs: buildGlobeArcs(departure, arrival, displayRef.current, palette),
    });
  }, [arrival, departure, palette]);

  useEffect(() => {
    progressRef.current = progress / 100;
  }, [progress]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    reduceMotionRef.current = Boolean(reduceMotion);
  }, [reduceMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage || !webglReady) return;

    const initial = departure && arrival
      ? orientationForRoute(departure, arrival)
      : { phi: IDLE_PHI, theta: IDLE_THETA };

    const state = {
      phi: initial.phi,
      theta: initial.theta,
      display: reduceMotionRef.current ? progressRef.current : 0,
      velocityPhi: 0,
      velocityTheta: 0,
      dragging: false,
      hovering: false,
      lastX: 0,
      lastY: 0,
      lastTime: 0,
    };

    const measure = () => {
      const rect = stage.getBoundingClientRect();
      return {
        width: Math.max(1, Math.round(rect.width)),
        height: Math.max(1, Math.round(rect.height)),
      };
    };

    const size = measure();
    const initialPalette = paletteRef.current;
    const globe = createGlobe(canvas, {
      devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2),
      width: size.width,
      height: size.height,
      phi: state.phi,
      theta: state.theta,
      mapSamples: 12000,
      mapBrightness: initialPalette.mapBrightness,
      baseColor: initialPalette.baseColor,
      markerColor: initialPalette.markerColor,
      glowColor: initialPalette.glowColor,
      dark: initialPalette.dark,
      diffuse: initialPalette.diffuse,
      opacity: 0.92,
      scale: 1,
      offset: [0, 0],
      markers: buildGlobeMarkers(departure, arrival, state.display, initialPalette),
      arcs: buildGlobeArcs(departure, arrival, state.display, initialPalette),
      markerElevation: 0.02,
      markerSurface: 1,
      arcWidth: 0.7,
      arcHeight: 0.32,
    });
    globeRef.current = globe;

    const wrapper = canvas.parentElement && canvas.parentElement !== stage
      ? canvas.parentElement
      : null;

    let frameId = 0;
    let disposed = false;
    let previous = performance.now();

    const frame = (time: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (time - previous) / 1000));
      previous = time;

      if (!state.dragging) {
        if (Math.abs(state.velocityPhi) > 0.0005) {
          state.phi += state.velocityPhi * dt;
          state.velocityPhi *= Math.exp(-5 * dt);
        } else {
          state.velocityPhi = 0;
        }
        if (Math.abs(state.velocityTheta) > 0.0005) {
          state.theta = clamp(
            state.theta + state.velocityTheta * dt,
            -TILT_LIMIT,
            TILT_LIMIT,
          );
          state.velocityTheta *= Math.exp(-5 * dt);
        } else {
          state.velocityTheta = 0;
        }
        if (!pausedRef.current && !state.hovering) {
          state.phi += 0.12 * dt;
        }
      }

      const target = progressRef.current;
      const gap = target - state.display;
      state.display = reduceMotionRef.current
        ? target
        : state.display + gap * Math.min(1, dt * 2.2);

      const autoSpinning = !pausedRef.current && !state.hovering;
      const moving =
        state.dragging ||
        autoSpinning ||
        Math.abs(state.velocityPhi) > 0.0005 ||
        Math.abs(state.velocityTheta) > 0.0005 ||
        Math.abs(target - state.display) > 0.0005;

      if (moving) {
        const activePalette = paletteRef.current;
        globe.update({
          phi: state.phi,
          theta: state.theta,
          markers: buildGlobeMarkers(departure, arrival, state.display, activePalette),
          arcs: buildGlobeArcs(departure, arrival, state.display, activePalette),
        });
        displayRef.current = state.display;
      }

      frameId = requestAnimationFrame(frame);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      state.dragging = true;
      state.velocityPhi = 0;
      state.velocityTheta = 0;
      state.lastX = event.clientX;
      state.lastY = event.clientY;
      state.lastTime = performance.now();
      canvas.setPointerCapture(event.pointerId);
      canvas.focus({ preventScroll: true });
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!state.dragging) return;
      const time = performance.now();
      const dt = Math.max(0.001, (time - state.lastTime) / 1000);
      const dPhi = (event.clientX - state.lastX) * 0.006;
      const dTheta = (event.clientY - state.lastY) * 0.006;
      state.phi += dPhi;
      state.theta = clamp(state.theta + dTheta, -TILT_LIMIT, TILT_LIMIT);
      state.velocityPhi = clamp(dPhi / dt, -8, 8);
      state.velocityTheta = clamp(dTheta / dt, -4, 4);
      state.lastX = event.clientX;
      state.lastY = event.clientY;
      state.lastTime = time;
    };

    const onPointerUp = (event: PointerEvent) => {
      if (!state.dragging) return;
      state.dragging = false;
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
    };

    const onPointerEnter = () => {
      state.hovering = true;
    };

    const onPointerLeave = () => {
      state.hovering = false;
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const step = 0.12;
      if (event.key === 'ArrowLeft') {
        state.phi -= step;
      } else if (event.key === 'ArrowRight') {
        state.phi += step;
      } else if (event.key === 'ArrowUp') {
        state.theta = clamp(state.theta - step, -TILT_LIMIT, TILT_LIMIT);
      } else if (event.key === 'ArrowDown') {
        state.theta = clamp(state.theta + step, -TILT_LIMIT, TILT_LIMIT);
      } else {
        return;
      }
      event.preventDefault();
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('pointerenter', onPointerEnter);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('keydown', onKeyDown);

    const observer = new ResizeObserver(() => {
      const next = measure();
      globe.update({ width: next.width, height: next.height });
    });
    observer.observe(stage);

    frameId = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      observer.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('pointerenter', onPointerEnter);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('keydown', onKeyDown);
      globe.destroy();
      globeRef.current = null;
      if (wrapper) {
        stage.insertBefore(canvas, wrapper);
        wrapper.remove();
      }
    };
  }, [arrival, departure, webglReady]);

  const canvasLabel = flight && hasRoute
    ? t('globe.aria', {
        number: flight.number,
        from: flight.departure.airport.iata,
        to: flight.arrival.airport.iata,
        percent: progress,
      })
    : t('globe.title');

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardHeader className="pb-1">
        <div>
          <CardTitle>{t('globe.title')}</CardTitle>
          <CardDescription>{t('globe.desc')}</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          {flight ? (
            <Badge variant="sky" dot="bg-sky-500 animate-pulse">
              {t('globe.progress', { percent: progress })}
            </Badge>
          ) : null}
          <button
            type="button"
            onClick={() => setPaused((value) => !value)}
            aria-label={paused ? t('globe.play') : t('globe.pause')}
            aria-pressed={!paused}
            title={paused ? t('globe.play') : t('globe.pause')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-sand-200 bg-white/80 text-slate-500 transition hover:text-ek-red focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ek-red dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:text-ek-gold"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
        </div>
      </CardHeader>
      <CardContent className="pt-3">
        <div
          ref={stageRef}
          className="relative h-[300px] overflow-hidden rounded-xl border border-sand-200/70 bg-sand-50/40 sm:h-[360px] lg:h-[420px] dark:border-white/10 dark:bg-white/[0.02]"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(201,162,74,0.16),transparent_62%)] dark:bg-[radial-gradient(circle_at_50%_45%,rgba(201,162,74,0.22),transparent_62%)]" />

          {!webglReady ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="relative h-[65%] w-[65%] max-w-[280px] rounded-full border border-dashed border-sand-300 bg-[radial-gradient(circle_at_35%_30%,rgba(255,255,255,0.9),rgba(238,231,216,0.55))] dark:border-white/15 dark:bg-[radial-gradient(circle_at_35%_30%,rgba(255,255,255,0.12),rgba(16,26,46,0.6))]">
                {hasRoute ? (
                  <span className="absolute start-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-ek-red/10 p-2 text-ek-red dark:bg-ek-gold/15 dark:text-ek-gold">
                    <Plane className="h-5 w-5 rotate-45 rtl:-rotate-45" />
                  </span>
                ) : null}
              </div>
            </div>
          ) : null}

          <canvas
            ref={canvasRef}
            role="img"
            aria-label={canvasLabel}
            tabIndex={0}
            className="relative z-10 h-full w-full cursor-grab touch-none select-none outline-none active:cursor-grabbing focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ek-red dark:focus-visible:outline-ek-gold"
          />

          {flight && hasRoute ? (
            <>
              <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-3">
                <div className="rounded-xl bg-white/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur dark:bg-ink-900/70 dark:text-slate-200">
                  <span className="font-extrabold text-slate-900 dark:text-white">
                    {flight.number}
                  </span>
                  <span className="mx-1.5 text-slate-400">·</span>
                  {routeLabel(flight)}
                </div>
                <span className="hidden rounded-full bg-white/75 px-2.5 py-1 text-[10px] font-semibold text-slate-500 backdrop-blur sm:inline-flex dark:bg-ink-900/70 dark:text-slate-400">
                  {t('globe.dragHint')}
                </span>
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-wrap items-center gap-1.5 p-3">
                <LegendDot
                  tone="bg-emerald-500"
                  label={t('globe.legend.departure')}
                />
                <LegendDot
                  tone="bg-ek-red dark:bg-white"
                  label={t('globe.legend.inFlight')}
                />
                <LegendDot tone="bg-ek-gold" label={t('globe.legend.arrival')} />
              </div>
            </>
          ) : (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-6">
              <p className="max-w-xs rounded-xl bg-white/80 px-3 py-2 text-center text-xs font-medium text-slate-500 backdrop-blur dark:bg-ink-900/70 dark:text-slate-400">
                {t('globe.noRoute')}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
