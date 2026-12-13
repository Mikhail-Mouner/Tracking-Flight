import { describe, expect, it } from 'vitest';
import { buildRotations } from '@/lib/crew/rotations';
import { effectiveDeparture } from '@/lib/datetime';
import { NOW, emiratesLeg, rotationPair, tracked } from '@/test/fixtures';

describe('buildRotations', () => {
  it('pairs an outbound with its return and reports layover state', () => {
    const { outbound, inbound, returnDeparture } = rotationPair();
    const [rotation] = buildRotations([outbound, inbound], NOW);

    expect(rotation).toBeDefined();
    expect(rotation.outbound.number).toBe('EK201');
    expect(rotation.inbound.number).toBe('EK202');
    expect(rotation.station.iata).toBe('JFK');
    expect(rotation.layoverStart).toBe('2026-03-10T08:00:00Z');
    expect(rotation.layoverEnd).toBe(returnDeparture);
    expect(rotation.layoverMinutes).toBe(1200);
    expect(rotation.phase).toBe('active');
    expect(rotation.progress).toBe(10);
  });

  it('ignores returns that fall outside the 48-hour layover window', () => {
    const { outbound, inbound } = rotationPair(49);
    expect(buildRotations([outbound, inbound], NOW)).toHaveLength(0);
  });

  it('does not pair cancelled flights', () => {
    const { outbound, inbound } = rotationPair();
    const cancelled = { ...outbound, status: 'cancelled' as const };
    expect(buildRotations([cancelled, inbound], NOW)).toHaveLength(0);
  });

  it('sorts active rotations before upcoming ones', () => {
    const first = rotationPair(20);
    const laterDeparture = new Date(
      new Date(effectiveDeparture(first.outbound)).getTime() + 5 * 24 * 3_600_000,
    ).toISOString();
    const laterArrival = new Date(
      new Date(laterDeparture).getTime() + 835 * 60_000,
    ).toISOString();
    const laterOutbound = tracked(
      emiratesLeg({
        number: 'EK201',
        departureUtc: laterDeparture,
        arrivalUtc: laterArrival,
        status: 'scheduled',
      }),
    );
    const laterReturnDeparture = new Date(
      new Date(laterArrival).getTime() + 20 * 3_600_000,
    ).toISOString();
    const laterInbound = tracked(
      emiratesLeg({
        number: 'EK202',
        departureUtc: laterReturnDeparture,
        arrivalUtc: new Date(
          new Date(laterReturnDeparture).getTime() + 770 * 60_000,
        ).toISOString(),
        status: 'scheduled',
      }),
    );

    const rotations = buildRotations(
      [first.outbound, first.inbound, laterOutbound, laterInbound],
      NOW,
    );

    expect(rotations.map((rotation) => rotation.phase)).toEqual([
      'active',
      'upcoming',
    ]);
  });
});
