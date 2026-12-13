import type { ContactWindow, Rotation } from '@/types/crew';
import type { TrackedFlight } from '@/types/flight';
import {
  dayOffsetBetweenZones,
  effectiveArrival,
  effectiveDeparture,
  flightDelayMinutes,
  flightProgress,
  formatCountdown,
  formatDateLong,
  formatDateShort,
  formatDayOffset,
  formatDuration,
  formatTime,
  toDate,
  zoneAbbreviation,
} from '@/lib/datetime';

const MINUTE = 60_000;

export interface CrewSummaryInput {
  flights: TrackedFlight[];
  rotations: Rotation[];
  windows: ContactWindow[];
  homeTimeZone: string;
  activeFlightId?: string | null;
  now?: Date;
}

function homeTimeLabel(
  iso: string,
  homeTimeZone: string,
  localTimeZone: string,
): string {
  const offset = dayOffsetBetweenZones(iso, homeTimeZone, localTimeZone);
  return `${formatTime(iso, homeTimeZone)} home${offset ? ` ${formatDayOffset(offset)}` : ''}`;
}

export function buildCrewSummary({
  flights,
  rotations,
  windows,
  homeTimeZone,
  activeFlightId,
  now = new Date(),
}: CrewSummaryInput): string {
  const dated = flights
    .map((flight) => ({
      flight,
      departs: toDate(effectiveDeparture(flight)),
      lands: toDate(effectiveArrival(flight)),
    }))
    .filter(
      (entry): entry is { flight: TrackedFlight; departs: Date; lands: Date } =>
        Boolean(entry.departs && entry.lands),
    );

  if (dated.length === 0) {
    return 'No saved EK flights to share yet. Add a flight in EK Flight Deck.';
  }

  const nowMs = now.getTime();
  const active = dated.filter(
    (entry) =>
      entry.departs.getTime() <= nowMs &&
      entry.lands.getTime() >= nowMs &&
      entry.flight.status !== 'cancelled',
  );
  const upcoming = dated
    .filter((entry) => entry.departs.getTime() > nowMs)
    .sort((a, b) => a.departs.getTime() - b.departs.getTime());
  const recent = dated
    .filter((entry) => entry.lands.getTime() < nowMs)
    .sort((a, b) => b.lands.getTime() - a.lands.getTime());

  const focus =
    active.find((entry) => entry.flight.id === activeFlightId) ??
    active[0] ??
    upcoming[0] ??
    recent[0];

  if (!focus) {
    return 'No saved EK flights to share yet. Add a flight in EK Flight Deck.';
  }

  const flight = focus.flight;
  const depZone = flight.departure.airport.timeZone;
  const arrZone = flight.arrival.airport.timeZone;
  const departs = effectiveDeparture(flight);
  const lands = effectiveArrival(flight);
  const progress = flightProgress(flight, now);
  const delay = flightDelayMinutes(flight);

  const lines: string[] = [
    `EK flight update · ${formatDateLong(now, homeTimeZone)}`,
    '',
    `${flight.number} · ${flight.departure.airport.iata} → ${flight.arrival.airport.iata}`,
    `${flight.departure.airport.city} to ${flight.arrival.airport.city}`,
    '',
    `Departure: ${formatDateShort(departs, depZone)} · ${formatTime(
      departs,
      depZone,
    )} ${zoneAbbreviation(departs, depZone)} (${homeTimeLabel(departs, homeTimeZone, depZone)})`,
    `Arrival:   ${formatDateShort(lands, arrZone)} · ${formatTime(
      lands,
      arrZone,
    )} ${zoneAbbreviation(lands, arrZone)} (${homeTimeLabel(lands, homeTimeZone, arrZone)})`,
    '',
  ];

  let status = `Status: ${progress.label}`;
  if (progress.phase === 'air') {
    status += ` · ${progress.percent}% of the way · ${formatCountdown(
      progress.remainingMinutes * MINUTE,
    )} remaining`;
  } else if (progress.phase === 'pre' && progress.remainingMinutes > 0) {
    status += ` · departs in ${formatCountdown(progress.remainingMinutes * MINUTE)}`;
  }
  if (delay >= 15) status += ` · ${delay} min behind schedule`;
  lines.push(status);

  const nextWindow = [...windows]
    .filter((window) => new Date(window.endUtc).getTime() > nowMs)
    .sort(
      (a, b) => new Date(a.startUtc).getTime() - new Date(b.startUtc).getTime(),
    )[0];

  if (nextWindow) {
    const start = nextWindow.startUtc;
    const end = nextWindow.endUtc;
    const zone = nextWindow.timeZone;
    lines.push(
      '',
      `Next family call window: ${nextWindow.title}`,
      `${formatDateShort(start, zone)} · ${formatTime(start, zone)}–${formatTime(
        end,
        zone,
      )} ${zoneAbbreviation(start, zone)} (${formatTime(start, homeTimeZone)}–${formatTime(
        end,
        homeTimeZone,
      )} home)`,
    );
  }

  const rotation =
    rotations.find((candidate) => candidate.phase === 'active') ??
    rotations.find(
      (candidate) => new Date(candidate.layoverEnd).getTime() > nowMs,
    );

  if (rotation) {
    const zone = rotation.station.timeZone;
    lines.push(
      '',
      `Layover: ${rotation.station.city} (${rotation.station.iata}) · ${formatDuration(
        rotation.layoverMinutes,
      )}`,
      `Landing ${formatTime(rotation.layoverStart, zone)} → return ${formatTime(
        rotation.layoverEnd,
        zone,
      )} ${zoneAbbreviation(rotation.layoverStart, zone)}`,
    );
  }

  lines.push('', 'Shared from EK Flight Deck');
  return lines.join('\n');
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy copy */
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}
