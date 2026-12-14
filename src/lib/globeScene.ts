import type { Arc, Marker } from 'cobe';
import { greatCirclePoint } from '@/lib/geo';
import type { LatLon } from '@/lib/geo';

type RGB = [number, number, number];

export interface GlobePalette {
  baseColor: RGB;
  glowColor: RGB;
  markerColor: RGB;
  arcColor: RGB;
  routeColor: RGB;
  flownColor: RGB;
  departureColor: RGB;
  arrivalColor: RGB;
  planeColor: RGB;
  dark: number;
  mapBrightness: number;
  diffuse: number;
}

export function globePalette(dark: boolean): GlobePalette {
  if (dark) {
    return {
      baseColor: [0.16, 0.2, 0.3],
      glowColor: [0.79, 0.63, 0.29],
      markerColor: [0.85, 0.68, 0.32],
      arcColor: [0.85, 0.68, 0.32],
      routeColor: [0.32, 0.38, 0.48],
      flownColor: [0.85, 0.68, 0.32],
      departureColor: [0.2, 0.8, 0.6],
      arrivalColor: [0.85, 0.68, 0.32],
      planeColor: [0.97, 0.98, 1],
      dark: 1,
      mapBrightness: 5,
      diffuse: 1.1,
    };
  }
  return {
    baseColor: [0.68, 0.65, 0.59],
    glowColor: [0.95, 0.92, 0.85],
    markerColor: [0.78, 0.06, 0.18],
    arcColor: [0.78, 0.06, 0.18],
    routeColor: [0.76, 0.73, 0.68],
    flownColor: [0.78, 0.06, 0.18],
    departureColor: [0.06, 0.62, 0.44],
    arrivalColor: [0.79, 0.63, 0.29],
    planeColor: [0.78, 0.06, 0.18],
    dark: 0,
    mapBrightness: 6.5,
    diffuse: 1.2,
  };
}

export function buildGlobeMarkers(
  departure: LatLon | undefined,
  arrival: LatLon | undefined,
  fraction: number,
  palette: GlobePalette,
): Marker[] {
  if (!departure || !arrival) return [];
  return [
    { location: departure, size: 0.04, color: palette.departureColor },
    { location: arrival, size: 0.04, color: palette.arrivalColor },
    {
      location: greatCirclePoint(departure, arrival, fraction),
      size: 0.055,
      color: palette.planeColor,
    },
  ];
}

export function buildGlobeArcs(
  departure: LatLon | undefined,
  arrival: LatLon | undefined,
  fraction: number,
  palette: GlobePalette,
): Arc[] {
  if (!departure || !arrival) return [];
  const flown = Math.max(0.0001, Math.min(1, fraction));
  return [
    { from: departure, to: arrival, color: palette.routeColor, progress: 1 },
    { from: departure, to: arrival, color: palette.flownColor, progress: [0, flown] },
  ];
}
