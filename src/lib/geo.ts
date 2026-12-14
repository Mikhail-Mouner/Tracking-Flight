import type { Airport } from '@/types/flight';
import { AIRPORT_COORDS } from '@/lib/airportCoordinates';
import type { LatLon } from '@/lib/airportCoordinates';

export type { LatLon };

const DEG = Math.PI / 180;
const RAD = 180 / Math.PI;

export function airportLatLon(airport: Airport): LatLon | undefined {
  return AIRPORT_COORDS[airport.iata.toUpperCase()];
}

function toVector([lat, lon]: LatLon): [number, number, number] {
  const latRad = lat * DEG;
  const lonRad = lon * DEG;
  const cosLat = Math.cos(latRad);
  return [cosLat * Math.cos(lonRad), cosLat * Math.sin(lonRad), Math.sin(latRad)];
}

function toLatLon([x, y, z]: [number, number, number]): LatLon {
  return [Math.asin(Math.max(-1, Math.min(1, z))) * RAD, Math.atan2(y, x) * RAD];
}

/**
 * Point along the great circle between two coordinates at fraction `t`
 * (0 = from, 1 = to) using spherical linear interpolation.
 */
export function greatCirclePoint(from: LatLon, to: LatLon, t: number): LatLon {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped === 0) return from;
  if (clamped === 1) return to;

  const a = toVector(from);
  const b = toVector(to);
  const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const omega = Math.acos(dot);
  const sinOmega = Math.sin(omega);

  if (sinOmega < 1e-6) {
    return clamped < 0.5 ? from : to;
  }

  const scaleFrom = Math.sin((1 - clamped) * omega) / sinOmega;
  const scaleTo = Math.sin(clamped * omega) / sinOmega;
  return toLatLon([
    a[0] * scaleFrom + b[0] * scaleTo,
    a[1] * scaleFrom + b[1] * scaleTo,
    a[2] * scaleFrom + b[2] * scaleTo,
  ]);
}

function normalizeAngle(angle: number): number {
  const wrapped = ((angle + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  return Object.is(wrapped, -0) ? 0 : wrapped;
}

/**
 * Yaw/tilt that brings the midpoint of a route toward the viewer, using the
 * convention Cobe expects (`phi` yaw around Y, `theta` tilt around X).
 */
export function orientationForRoute(from: LatLon, to: LatLon): {
  phi: number;
  theta: number;
} {
  const [lat, lon] = greatCirclePoint(from, to, 0.5);
  return {
    phi: normalizeAngle(-Math.PI / 2 - lon * DEG),
    theta: Math.max(-1.25, Math.min(1.25, lat * DEG)),
  };
}
