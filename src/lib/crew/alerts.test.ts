import { describe, expect, it } from 'vitest';
import {
  buildOperationalAlerts,
  diffFlightAlerts,
} from '@/lib/crew/alerts';
import { NOW, emiratesLeg, tracked } from '@/test/fixtures';

function delayedFlight() {
  return tracked(
    emiratesLeg({
      number: 'EK201',
      departureUtc: '2026-03-10T12:00:00Z',
      arrivalUtc: '2026-03-10T20:20:00Z',
      departureEstimated: '2026-03-10T12:45:00Z',
      arrivalEstimated: '2026-03-10T21:05:00Z',
      departureGate: 'B12',
      arrivalGate: 'C4',
      status: 'delayed',
    }),
  );
}

describe('buildOperationalAlerts', () => {
  it('surfaces delays and imminent departures', () => {
    const alerts = buildOperationalAlerts([delayedFlight()], [], [], NOW);
    const kinds = alerts.map((alert) => alert.kind);

    expect(kinds).toContain('delay');
    expect(kinds).toContain('departure');
    expect(alerts[0].level).toBe('warning');
    expect(alerts.some((alert) => alert.title.includes('45 minutes late'))).toBe(true);
    expect(alerts.some((alert) => alert.detail.includes('DXB'))).toBe(true);
  });

  it('treats cancellations as critical', () => {
    const flight = tracked(
      emiratesLeg({
        number: 'EK201',
        departureUtc: '2026-03-10T12:00:00Z',
        arrivalUtc: '2026-03-10T20:20:00Z',
        status: 'cancelled',
      }),
    );
    const alerts = buildOperationalAlerts([flight], [], [], NOW);

    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toMatchObject({
      kind: 'cancelled',
      level: 'critical',
    });
  });

  it('flags an open family call window', () => {
    const window = {
      id: 'layover-test',
      kind: 'layover' as const,
      title: 'Layover call · New York',
      detail: 'Settled in.',
      startUtc: '2026-03-10T09:00:00Z',
      endUtc: '2026-03-10T12:00:00Z',
      timeZone: 'America/New_York',
      stationCity: 'New York',
      flightNumber: 'EK201/EK202',
    };

    const alerts = buildOperationalAlerts([], [], [window], NOW);
    expect(alerts.some((alert) => alert.kind === 'contact')).toBe(true);
  });
});

describe('diffFlightAlerts', () => {
  it('detects gate changes', () => {
    const before = delayedFlight();
    const after = {
      ...before,
      departure: { ...before.departure, gate: 'C4' },
    };

    const alerts = diffFlightAlerts([before], [after], NOW);
    const gate = alerts.find((alert) => alert.kind === 'gate');

    expect(gate).toBeDefined();
    expect(gate?.title).toContain('departure gate');
    expect(gate?.detail).toContain('B12 → C4');
  });

  it('detects status and time shifts', () => {
    const before = delayedFlight();
    const after = {
      ...before,
      status: 'boarding' as const,
      departure: {
        ...before.departure,
        times: {
          ...before.departure.times,
          estimatedUtc: '2026-03-10T13:30:00Z',
        },
      },
    };

    const alerts = diffFlightAlerts([before], [after], NOW);
    expect(alerts.some((alert) => alert.kind === 'status')).toBe(true);
    expect(alerts.some((alert) => alert.kind === 'time')).toBe(true);
  });

  it('returns nothing when nothing changed', () => {
    const before = delayedFlight();
    expect(diffFlightAlerts([before], [{ ...before }], NOW)).toHaveLength(0);
  });
});
