import { describe, expect, it } from 'vitest';
import {
  availableMonths,
  buildMonthlySummary,
  buildSummaryForMonth,
  monthKeyForFlight,
} from '@/lib/summary';
import { createDemoFlights } from '@/lib/mock/demo';

const NOW = new Date('2026-03-10T10:00:00Z');

describe('monthly summary', () => {
  it('aggregates flights by departure month in the airport zone', () => {
    const demo = createDemoFlights(NOW);
    const monthKey = monthKeyForFlight(demo.flights[demo.flights.length - 1]);
    const summary = buildSummaryForMonth(demo.flights, monthKey);

    expect(summary.flightCount).toBeGreaterThan(0);
    expect(summary.totalMinutes).toBeGreaterThan(0);
    expect(summary.scheduledMinutes).toBeGreaterThan(0);
    expect(summary.averageMinutes).toBe(
      Math.round(summary.totalMinutes / summary.flightCount),
    );
    expect(summary.longestMinutes).toBeGreaterThanOrEqual(summary.averageMinutes);
  });

  it('uses the home time zone for the current month', () => {
    const demo = createDemoFlights(NOW);
    const summary = buildMonthlySummary(demo.flights, NOW, 'Asia/Dubai');

    expect(summary.monthKey).toBe('2026-03');
    expect(summary.label).toBe('March 2026');
  });

  it('lists available months newest first', () => {
    const demo = createDemoFlights(NOW);
    const months = availableMonths(demo.flights);
    expect(months.length).toBeGreaterThan(0);
    expect(months).toEqual([...months].sort((a, b) => b.localeCompare(a)));
  });
});
