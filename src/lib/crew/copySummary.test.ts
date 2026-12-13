import { describe, expect, it } from 'vitest';
import { buildCrewSummary } from '@/lib/crew/copySummary';
import { buildContactWindows } from '@/lib/crew/contactWindows';
import { buildRotations } from '@/lib/crew/rotations';
import { createDemoFlights } from '@/lib/mock/demo';

describe('buildCrewSummary', () => {
  it('builds a family-ready message from the demo rotation', () => {
    const now = new Date('2026-03-10T10:00:00Z');
    const demo = createDemoFlights(now);
    const rotations = buildRotations(demo.flights, now);
    const windows = buildContactWindows(demo.flights, rotations, now);

    const summary = buildCrewSummary({
      flights: demo.flights,
      rotations,
      windows,
      homeTimeZone: 'Asia/Dubai',
      activeFlightId: demo.activeFlightId,
      now,
    });

    expect(summary).toContain('EK flight update');
    expect(summary).toContain('EK201 · DXB → JFK');
    expect(summary).toContain('Departure:');
    expect(summary).toContain('Arrival:');
    expect(summary).toContain('Status:');
    expect(summary).toContain('Next family call window');
    expect(summary).toContain('Layover: New York (JFK)');
    expect(summary).toContain('Shared from EK Flight Deck');
  });

  it('handles an empty board gracefully', () => {
    const summary = buildCrewSummary({
      flights: [],
      rotations: [],
      windows: [],
      homeTimeZone: 'Asia/Dubai',
      now: new Date('2026-03-10T10:00:00Z'),
    });

    expect(summary).toContain('No saved EK flights');
  });
});
