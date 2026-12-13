import type { MonthlySummary, TrackedFlight } from '@/types/flight';
import {
  flightDurationMinutes,
  monthKeyFromDate,
  monthLabel,
} from '@/lib/datetime';

export function monthKeyForFlight(flight: TrackedFlight): string {
  return monthKeyFromDate(
    flight.departure.times.scheduledUtc,
    flight.departure.airport.timeZone,
  );
}

export function flightsForMonth(
  flights: TrackedFlight[],
  monthKey: string,
): TrackedFlight[] {
  return flights.filter((flight) => monthKeyForFlight(flight) === monthKey);
}

export function buildSummaryForMonth(
  flights: TrackedFlight[],
  monthKey: string,
): MonthlySummary {
  const monthFlights = flightsForMonth(flights, monthKey).sort(
    (a, b) =>
      new Date(a.departure.times.scheduledUtc).getTime() -
      new Date(b.departure.times.scheduledUtc).getTime(),
  );

  const totalMinutes = monthFlights.reduce(
    (sum, flight) => sum + flightDurationMinutes(flight),
    0,
  );
  const scheduledMinutes = monthFlights.reduce(
    (sum, flight) => sum + flight.scheduledDurationMinutes,
    0,
  );
  const longestMinutes = monthFlights.reduce(
    (max, flight) => Math.max(max, flightDurationMinutes(flight)),
    0,
  );

  return {
    monthKey,
    label: monthLabel(monthKey),
    flights: monthFlights,
    totalMinutes,
    scheduledMinutes,
    flightCount: monthFlights.length,
    averageMinutes: monthFlights.length
      ? Math.round(totalMinutes / monthFlights.length)
      : 0,
    longestMinutes,
  };
}

export function buildMonthlySummary(
  flights: TrackedFlight[],
  now: Date,
  homeTimeZone: string,
): MonthlySummary {
  return buildSummaryForMonth(flights, monthKeyFromDate(now, homeTimeZone));
}

export function availableMonths(flights: TrackedFlight[]): string[] {
  return Array.from(new Set(flights.map(monthKeyForFlight))).sort((a, b) =>
    b.localeCompare(a),
  );
}
