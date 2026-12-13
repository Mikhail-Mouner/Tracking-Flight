import type { Rotation } from '@/types/crew';
import type { TrackedFlight } from '@/types/flight';
import {
  effectiveArrival,
  effectiveDeparture,
  minutesBetween,
  toDate,
} from '@/lib/datetime';

const MAX_LAYOVER_MINUTES = 48 * 60;
const MIN_TURNAROUND_MINUTES = -30;

const PHASE_RANK = { active: 0, upcoming: 1, complete: 2 } as const;

/**
 * Pairs outbound legs with a following return leg at the same station.
 * A rotation is only considered when the return departs within 48 hours of
 * the outbound landing.
 */
export function buildRotations(
  flights: TrackedFlight[],
  now: Date = new Date(),
): Rotation[] {
  const usable = flights.filter(
    (flight) =>
      flight.status !== 'cancelled' &&
      flight.departure.airport.iata !== flight.arrival.airport.iata,
  );
  const used = new Set<string>();
  const rotations: Rotation[] = [];

  const outbounds = [...usable].sort(
    (a, b) =>
      new Date(effectiveDeparture(a)).getTime() -
      new Date(effectiveDeparture(b)).getTime(),
  );

  for (const outbound of outbounds) {
    if (used.has(outbound.id)) continue;
    const landed = toDate(effectiveArrival(outbound));
    if (!landed) continue;

    let best: { flight: TrackedFlight; gap: number } | null = null;

    for (const inbound of usable) {
      if (inbound.id === outbound.id || used.has(inbound.id)) continue;
      if (inbound.departure.airport.iata !== outbound.arrival.airport.iata) continue;
      if (inbound.arrival.airport.iata !== outbound.departure.airport.iata) continue;

      const departs = toDate(effectiveDeparture(inbound));
      if (!departs) continue;

      const gap = minutesBetween(landed.toISOString(), departs.toISOString());
      if (gap < MIN_TURNAROUND_MINUTES || gap > MAX_LAYOVER_MINUTES) continue;
      if (!best || gap < best.gap) best = { flight: inbound, gap };
    }

    if (!best) continue;

    used.add(outbound.id);
    used.add(best.flight.id);

    const layoverStart = effectiveArrival(outbound);
    const layoverEnd = effectiveDeparture(best.flight);
    const startMs = new Date(layoverStart).getTime();
    const endMs = new Date(layoverEnd).getTime();
    const total = Math.max(0, endMs - startMs);
    const elapsed = now.getTime() - startMs;

    const progress = total > 0
      ? Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)))
      : now.getTime() >= endMs
        ? 100
        : 0;

    const phase =
      now.getTime() < startMs ? 'upcoming' : now.getTime() > endMs ? 'complete' : 'active';

    rotations.push({
      key: `${outbound.id}__${best.flight.id}`,
      outbound,
      inbound: best.flight,
      station: outbound.arrival.airport,
      layoverStart,
      layoverEnd,
      layoverMinutes: Math.max(0, Math.round(minutesBetween(layoverStart, layoverEnd))),
      progress,
      phase,
    });
  }

  return rotations.sort((a, b) => {
    const rank = PHASE_RANK[a.phase] - PHASE_RANK[b.phase];
    if (rank !== 0) return rank;
    return new Date(a.layoverEnd).getTime() - new Date(b.layoverEnd).getTime();
  });
}
