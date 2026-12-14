import { describe, expect, it } from 'vitest';
import { AIRPORTS } from '@/lib/airports';
import { AIRPORT_COORDS } from '@/lib/airportCoordinates';
import { airportLatLon, greatCirclePoint, orientationForRoute } from '@/lib/geo';

describe('airport coordinates', () => {
  it('has coordinates for every bundled airport', () => {
    const missing = AIRPORTS.filter((airport) => !AIRPORT_COORDS[airport.iata]);
    expect(missing.map((airport) => airport.iata)).toEqual([]);
  });

  it('looks up coordinates by airport IATA code', () => {
    const dxb = AIRPORTS.find((airport) => airport.iata === 'DXB');
    expect(dxb).toBeDefined();
    expect(airportLatLon(dxb!)).toEqual([25.2528, 55.3644]);
  });
});

describe('greatCirclePoint', () => {
  it('returns the endpoints at t=0 and t=1', () => {
    const from: [number, number] = [25.2528, 55.3644];
    const to: [number, number] = [51.4706, -0.4619];
    expect(greatCirclePoint(from, to, 0)).toEqual(from);
    expect(greatCirclePoint(from, to, 1)).toEqual(to);
  });

  it('finds the equator midpoint', () => {
    const point = greatCirclePoint([0, 0], [0, 90], 0.5);
    expect(point[0]).toBeCloseTo(0, 5);
    expect(point[1]).toBeCloseTo(45, 5);
  });

  it('clamps fractions outside 0..1', () => {
    expect(greatCirclePoint([0, 0], [0, 90], -1)).toEqual([0, 0]);
    expect(greatCirclePoint([0, 0], [0, 90], 2)).toEqual([0, 90]);
  });

  it('stays finite for nearly antipodal routes', () => {
    const point = greatCirclePoint([0, 0], [0, 180], 0.5);
    expect(Number.isFinite(point[0])).toBe(true);
    expect(Number.isFinite(point[1])).toBe(true);
  });
});

describe('orientationForRoute', () => {
  it('centers an equatorial route midpoint', () => {
    const { phi, theta } = orientationForRoute([0, 0], [0, 90]);
    expect(phi).toBeCloseTo(-Math.PI / 4 - Math.PI / 2, 5);
    expect(theta).toBeCloseTo(0, 5);
  });

  it('uses the midpoint latitude as tilt and stays within bounds', () => {
    const from: [number, number] = [25.2528, 55.3644];
    const to: [number, number] = [51.4706, -0.4619];
    const midpoint = greatCirclePoint(from, to, 0.5);
    const { phi, theta } = orientationForRoute(from, to);

    expect(Number.isFinite(phi)).toBe(true);
    expect(theta).toBeCloseTo((midpoint[0] * Math.PI) / 180, 5);
    expect(Math.abs(theta)).toBeLessThanOrEqual(1.25);
  });
});
