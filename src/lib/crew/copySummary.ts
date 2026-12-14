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
import { progressText, t } from '@/lib/i18n';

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
  return `${formatTime(iso, homeTimeZone)} ${t('cs.homeSuffix')}${offset ? ` ${formatDayOffset(offset)}` : ''}`;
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
    return t('cs.noFlights');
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
    return t('cs.noFlights');
  }

  const flight = focus.flight;
  const depZone = flight.departure.airport.timeZone;
  const arrZone = flight.arrival.airport.timeZone;
  const departs = effectiveDeparture(flight);
  const lands = effectiveArrival(flight);
  const progress = flightProgress(flight, now);
  const delay = flightDelayMinutes(flight);

  const lines: string[] = [
    t('cs.header', { date: formatDateLong(now, homeTimeZone) }),
    '',
    `${flight.number} · ${flight.departure.airport.iata} → ${flight.arrival.airport.iata}`,
    t('cs.to', { from: flight.departure.airport.city, to: flight.arrival.airport.city }),
    '',
    t('cs.departure', {
      date: formatDateShort(departs, depZone),
      time: formatTime(departs, depZone),
      zone: zoneAbbreviation(departs, depZone),
      home: homeTimeLabel(departs, homeTimeZone, depZone),
    }),
    t('cs.arrival', {
      date: formatDateShort(lands, arrZone),
      time: formatTime(lands, arrZone),
      zone: zoneAbbreviation(lands, arrZone),
      home: homeTimeLabel(lands, homeTimeZone, arrZone),
    }),
    '',
  ];

  let status = t('cs.status', { status: progressText(progress.label) });
  if (progress.phase === 'air') {
    status += t('cs.statusAir', {
      percent: progress.percent,
      time: formatCountdown(progress.remainingMinutes * MINUTE),
    });
  } else if (progress.phase === 'pre' && progress.remainingMinutes > 0) {
    status += t('cs.statusPre', { time: formatCountdown(progress.remainingMinutes * MINUTE) });
  }
  if (delay >= 15) status += t('cs.statusDelay', { minutes: delay });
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
      t('cs.nextWindow', { title: nextWindow.title }),
      t('cs.nextWindowLine', {
        date: formatDateShort(start, zone),
        start: formatTime(start, zone),
        end: formatTime(end, zone),
        zone: zoneAbbreviation(start, zone),
        homeStart: formatTime(start, homeTimeZone),
        homeEnd: formatTime(end, homeTimeZone),
      }),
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
      t('cs.layover', {
        city: rotation.station.city,
        iata: rotation.station.iata,
        dur: formatDuration(rotation.layoverMinutes),
      }),
      t('cs.layoverLine', {
        start: formatTime(rotation.layoverStart, zone),
        end: formatTime(rotation.layoverEnd, zone),
        zone: zoneAbbreviation(rotation.layoverStart, zone),
      }),
    );
  }

  lines.push('', t('cs.footer'));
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
