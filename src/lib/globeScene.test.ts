import { describe, expect, it } from 'vitest';
import { buildGlobeArcs, buildGlobeMarkers, globePalette } from '@/lib/globeScene';

const DXB: [number, number] = [25.2528, 55.3644];
const JFK: [number, number] = [40.6413, -73.7781];

describe('globeScene', () => {
  it('builds theme-specific palettes', () => {
    const light = globePalette(false);
    const dark = globePalette(true);
    expect(light.dark).toBe(0);
    expect(dark.dark).toBe(1);
    expect(dark.baseColor).not.toEqual(light.baseColor);
  });

  it('returns no markers or arcs without a route', () => {
    const palette = globePalette(false);
    expect(buildGlobeMarkers(undefined, JFK, 0.5, palette)).toEqual([]);
    expect(buildGlobeArcs(DXB, undefined, 0.5, palette)).toEqual([]);
  });

  it('places departure, arrival, and plane markers', () => {
    const palette = globePalette(false);
    const markers = buildGlobeMarkers(DXB, JFK, 0.5, palette);
    expect(markers).toHaveLength(3);
    expect(markers[0].location).toEqual(DXB);
    expect(markers[0].color).toEqual(palette.departureColor);
    expect(markers[1].location).toEqual(JFK);
    expect(markers[1].color).toEqual(palette.arrivalColor);
    expect(markers[2].color).toEqual(palette.planeColor);
    expect(markers[2].location).not.toEqual(DXB);
    expect(markers[2].location).not.toEqual(JFK);
  });

  it('puts the plane on the departure and arrival at the extremes', () => {
    const palette = globePalette(true);
    const start = buildGlobeMarkers(DXB, JFK, 0, palette)[2];
    const end = buildGlobeMarkers(DXB, JFK, 1, palette)[2];
    expect(start.location).toEqual(DXB);
    expect(end.location).toEqual(JFK);
  });

  it('draws a base route plus the flown portion', () => {
    const palette = globePalette(false);
    const arcs = buildGlobeArcs(DXB, JFK, 0.42, palette);
    expect(arcs).toHaveLength(2);
    expect(arcs[0].progress).toBe(1);
    expect(arcs[0].color).toEqual(palette.routeColor);
    expect(arcs[1].progress).toEqual([0, 0.42]);
    expect(arcs[1].color).toEqual(palette.flownColor);
  });

  it('clamps the flown arc to a visible minimum', () => {
    const palette = globePalette(false);
    const [flown] = buildGlobeArcs(DXB, JFK, 0, palette).slice(1);
    expect(flown.progress).toEqual([0, 0.0001]);
  });
});
