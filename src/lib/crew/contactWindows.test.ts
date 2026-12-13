import { describe, expect, it } from 'vitest';
import {
  buildContactWindows,
  contactWindowState,
} from '@/lib/crew/contactWindows';
import { buildRotations } from '@/lib/crew/rotations';
import { NOW, emiratesLeg, rotationPair, tracked } from '@/test/fixtures';

describe('buildContactWindows', () => {
  it('opens a layover window after settling in and closes before report', () => {
    const { outbound, inbound, returnDeparture } = rotationPair();
    const rotations = buildRotations([outbound, inbound], NOW);
    const windows = buildContactWindows([outbound, inbound], rotations, NOW);
    const layover = windows.find((window) => window.kind === 'layover');

    expect(layover).toBeDefined();
    expect(layover?.stationCity).toBe('New York');
    expect(layover?.timeZone).toBe('America/New_York');
    expect(layover?.startUtc).toBe('2026-03-10T09:30:00.000Z');
    expect(layover?.endUtc).toBe(
      new Date(new Date(returnDeparture).getTime() - 180 * 60_000).toISOString(),
    );
    expect(contactWindowState(layover!, NOW)).toBe('open');
  });

  it('creates an upcoming pre-flight window two hours before departure', () => {
    const departure = new Date(new Date(NOW).getTime() + 24 * 3_600_000).toISOString();
    const arrival = new Date(
      new Date(departure).getTime() + 835 * 60_000,
    ).toISOString();
    const flight = tracked(
      emiratesLeg({
        number: 'EK201',
        departureUtc: departure,
        arrivalUtc: arrival,
      }),
    );

    const windows = buildContactWindows([flight], [], NOW);
    const preflight = windows.find((window) => window.kind === 'preflight');

    expect(preflight).toBeDefined();
    expect(preflight?.startUtc).toBe(
      new Date(new Date(departure).getTime() - 120 * 60_000).toISOString(),
    );
    expect(preflight?.endUtc).toBe(
      new Date(new Date(departure).getTime() - 30 * 60_000).toISOString(),
    );
    expect(contactWindowState(preflight!, NOW)).toBe('upcoming');
  });

  it('omits post-landing windows that have already closed', () => {
    const landing = new Date(new Date(NOW).getTime() - 5 * 3_600_000).toISOString();
    const departure = new Date(
      new Date(landing).getTime() - 835 * 60_000,
    ).toISOString();
    const flight = tracked(
      emiratesLeg({
        number: 'EK201',
        departureUtc: departure,
        arrivalUtc: landing,
        status: 'landed',
      }),
    );

    const windows = buildContactWindows([flight], [], NOW);
    expect(
      windows.some((window) => window.kind === 'postflight'),
    ).toBe(false);
  });

  it('skips cancelled flights', () => {
    const { outbound } = rotationPair();
    const cancelled = { ...outbound, status: 'cancelled' as const };
    expect(buildContactWindows([cancelled], [], NOW)).toHaveLength(0);
  });
});
