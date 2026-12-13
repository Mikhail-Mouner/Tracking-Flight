import { describe, expect, it } from 'vitest';
import type { Flight } from '@/types/flight';
import {
  dayOffsetBetweenZones,
  effectiveArrival,
  effectiveDeparture,
  flightDelayMinutes,
  flightProgress,
  formatDuration,
  formatTime,
  zoneAbbreviation,
} from '@/lib/datetime';

function flightAt(): Flight {
  return {
    id: 'EK201-2026-03-10',
    number: 'EK201',
    dateLocal: '2026-03-10',
    status: 'enroute',
    departure: {
      airport: {
        iata: 'DXB',
        name: 'Dubai International',
        city: 'Dubai',
        countryCode: 'AE',
        timeZone: 'Asia/Dubai',
      },
      times: {
        scheduledUtc: '2026-03-10T04:00:00Z',
        actualUtc: '2026-03-10T04:25:00Z',
      },
    },
    arrival: {
      airport: {
        iata: 'JFK',
        name: 'John F. Kennedy International',
        city: 'New York',
        countryCode: 'US',
        timeZone: 'America/New_York',
      },
      times: {
        scheduledUtc: '2026-03-10T17:55:00Z',
        estimatedUtc: '2026-03-10T18:20:00Z',
      },
    },
    durationMinutes: 835,
    scheduledDurationMinutes: 835,
    source: 'mock',
    fetchedAt: '2026-03-10T00:00:00Z',
  };
}

describe('datetime helpers', () => {
  it('formats times in each airport zone', () => {
    expect(formatTime('2026-03-10T10:00:00Z', 'Asia/Dubai')).toBe('14:00');
    expect(formatTime('2026-03-10T10:00:00Z', 'America/New_York')).toBe('06:00');
  });

  it('detects calendar-day offsets between zones', () => {
    expect(
      dayOffsetBetweenZones('2026-03-10T22:30:00Z', 'Asia/Tokyo', 'UTC'),
    ).toBe(1);
    expect(
      dayOffsetBetweenZones('2026-03-10T10:00:00Z', 'Asia/Dubai', 'Europe/London'),
    ).toBe(0);
  });

  it('uses actual, then estimated, then scheduled times', () => {
    const flight = flightAt();
    expect(effectiveDeparture(flight)).toBe('2026-03-10T04:25:00Z');
    expect(effectiveArrival(flight)).toBe('2026-03-10T18:20:00Z');
  });

  it('calculates delays from scheduled times', () => {
    expect(flightDelayMinutes(flightAt())).toBe(25);
  });

  it('describes pre-flight, airborne, and completed progress', () => {
    const flight = flightAt();
    const pre = flightProgress(flight, new Date('2026-03-10T02:25:00Z'));
    expect(pre.phase).toBe('pre');
    expect(pre.remainingMinutes).toBe(120);

    const air = flightProgress(flight, new Date('2026-03-10T11:22:00Z'));
    expect(air.phase).toBe('air');
    expect(air.percent).toBe(50);
    expect(air.remainingMinutes).toBe(418);

    const done = flightProgress(flight, new Date('2026-03-10T20:00:00Z'));
    expect(done.phase).toBe('post');
    expect(done.percent).toBe(100);
  });

  it('formats durations', () => {
    expect(formatDuration(0)).toBe('0m');
    expect(formatDuration(75)).toBe('1h 15m');
    expect(formatDuration(-90)).toBe('-1h 30m');
  });

  it('prefers friendly time-zone abbreviations', () => {
    expect(zoneAbbreviation('2026-03-10T10:00:00Z', 'Asia/Dubai')).toBe('GST');
    expect(zoneAbbreviation('2026-03-10T10:00:00Z', 'America/New_York')).toBe('EDT');
  });
});
