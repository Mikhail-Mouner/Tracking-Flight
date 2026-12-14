import { differenceInMinutes, isValid, parseISO } from 'date-fns';
import type { Locale } from 'date-fns';
import { ar as arLocale } from 'date-fns/locale';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import { getI18nLanguage, monthName, t } from '@/lib/i18n';
import type { Flight, FlightProgress } from '@/types/flight';

function zoneLocale(): Locale | undefined {
  return getI18nLanguage() === 'ar' ? arLocale : undefined;
}

export function toDate(value: string | Date | number | null | undefined): Date | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return isValid(value) ? value : null;
  if (typeof value === 'number') {
    const date = new Date(value);
    return isValid(date) ? date : null;
  }
  const parsed = parseISO(value);
  return isValid(parsed) ? parsed : null;
}

export function isSupportedTimeZone(timeZone: string): boolean {
  if (!timeZone) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function formatInZone(
  value: string | Date | number | null | undefined,
  timeZone: string,
  pattern: string,
  fallback = '—',
): string {
  const date = toDate(value);
  if (!date) return fallback;
  try {
    return formatInTimeZone(date, timeZone, pattern, { locale: zoneLocale() });
  } catch {
    return fallback;
  }
}

export function formatTime(value: string | Date, timeZone: string): string {
  return formatInZone(value, timeZone, 'HH:mm');
}

export function formatClock(value: string | Date, timeZone: string): string {
  return formatInZone(value, timeZone, 'HH:mm:ss');
}

export function formatDateShort(value: string | Date, timeZone: string): string {
  return formatInZone(value, timeZone, 'EEE d MMM');
}

export function formatDateLong(value: string | Date, timeZone: string): string {
  return formatInZone(value, timeZone, 'EEE d MMM yyyy');
}

export function formatDateNumeric(value: string | Date, timeZone: string): string {
  return formatInZone(value, timeZone, 'yyyy-MM-dd');
}

export function zoneDateKey(value: string | Date, timeZone: string): string {
  return formatInZone(value, timeZone, 'yyyy-MM-dd', '');
}

export function todayInZone(timeZone: string): string {
  return zoneDateKey(new Date(), timeZone);
}

export function getZoneOffsetMinutes(value: string | Date, timeZone: string): number {
  const label = formatInZone(value, timeZone, 'xxx', '+00:00');
  const sign = label.startsWith('-') ? -1 : 1;
  const [hours, minutes] = label.slice(1).split(':').map(Number);
  return sign * ((hours || 0) * 60 + (minutes || 0));
}

export function formatOffsetLabel(offsetMinutes: number): string {
  const sign = offsetMinutes < 0 ? '-' : '+';
  const abs = Math.abs(offsetMinutes);
  const hours = Math.floor(abs / 60);
  const minutes = abs % 60;
  return minutes ? `UTC${sign}${hours}:${String(minutes).padStart(2, '0')}` : `UTC${sign}${hours}`;
}

interface AbbreviationOverride {
  standardOffset: number;
  standard: string;
  daylightOffset?: number;
  daylight?: string;
}

const ABBREVIATIONS: Record<string, AbbreviationOverride> = {
  'Asia/Dubai': { standardOffset: 240, standard: 'GST' },
  'Europe/London': { standardOffset: 0, standard: 'GMT', daylightOffset: 60, daylight: 'BST' },
  'Europe/Dublin': { standardOffset: 0, standard: 'GMT', daylightOffset: 60, daylight: 'IST' },
  'Europe/Lisbon': { standardOffset: 0, standard: 'WET', daylightOffset: 60, daylight: 'WEST' },
  'Europe/Paris': { standardOffset: 60, standard: 'CET', daylightOffset: 120, daylight: 'CEST' },
  'Europe/Berlin': { standardOffset: 60, standard: 'CET', daylightOffset: 120, daylight: 'CEST' },
  'Europe/Madrid': { standardOffset: 60, standard: 'CET', daylightOffset: 120, daylight: 'CEST' },
  'Europe/Rome': { standardOffset: 60, standard: 'CET', daylightOffset: 120, daylight: 'CEST' },
  'Europe/Amsterdam': { standardOffset: 60, standard: 'CET', daylightOffset: 120, daylight: 'CEST' },
  'Europe/Brussels': { standardOffset: 60, standard: 'CET', daylightOffset: 120, daylight: 'CEST' },
  'Europe/Vienna': { standardOffset: 60, standard: 'CET', daylightOffset: 120, daylight: 'CEST' },
  'Europe/Zurich': { standardOffset: 60, standard: 'CET', daylightOffset: 120, daylight: 'CEST' },
  'Europe/Prague': { standardOffset: 60, standard: 'CET', daylightOffset: 120, daylight: 'CEST' },
  'Europe/Warsaw': { standardOffset: 60, standard: 'CET', daylightOffset: 120, daylight: 'CEST' },
  'Europe/Budapest': { standardOffset: 60, standard: 'CET', daylightOffset: 120, daylight: 'CEST' },
  'Europe/Stockholm': { standardOffset: 60, standard: 'CET', daylightOffset: 120, daylight: 'CEST' },
  'Europe/Oslo': { standardOffset: 60, standard: 'CET', daylightOffset: 120, daylight: 'CEST' },
  'Europe/Copenhagen': { standardOffset: 60, standard: 'CET', daylightOffset: 120, daylight: 'CEST' },
  'Europe/Athens': { standardOffset: 120, standard: 'EET', daylightOffset: 180, daylight: 'EEST' },
  'Europe/Helsinki': { standardOffset: 120, standard: 'EET', daylightOffset: 180, daylight: 'EEST' },
  'Europe/Istanbul': { standardOffset: 180, standard: 'TRT' },
  'Europe/Moscow': { standardOffset: 180, standard: 'MSK' },
  'America/New_York': { standardOffset: -300, standard: 'EST', daylightOffset: -240, daylight: 'EDT' },
  'America/Toronto': { standardOffset: -300, standard: 'EST', daylightOffset: -240, daylight: 'EDT' },
  'America/Chicago': { standardOffset: -360, standard: 'CST', daylightOffset: -300, daylight: 'CDT' },
  'America/Mexico_City': { standardOffset: -360, standard: 'CST' },
  'America/Denver': { standardOffset: -420, standard: 'MST', daylightOffset: -360, daylight: 'MDT' },
  'America/Los_Angeles': { standardOffset: -480, standard: 'PST', daylightOffset: -420, daylight: 'PDT' },
  'America/Vancouver': { standardOffset: -480, standard: 'PST', daylightOffset: -420, daylight: 'PDT' },
  'America/Sao_Paulo': { standardOffset: -180, standard: 'BRT' },
  'America/Argentina/Buenos_Aires': { standardOffset: -180, standard: 'ART' },
  'Asia/Kolkata': { standardOffset: 330, standard: 'IST' },
  'Asia/Colombo': { standardOffset: 330, standard: 'IST' },
  'Asia/Karachi': { standardOffset: 300, standard: 'PKT' },
  'Asia/Dhaka': { standardOffset: 360, standard: 'BST' },
  'Asia/Kathmandu': { standardOffset: 345, standard: 'NPT' },
  'Asia/Singapore': { standardOffset: 480, standard: 'SGT' },
  'Asia/Kuala_Lumpur': { standardOffset: 480, standard: 'MYT' },
  'Asia/Bangkok': { standardOffset: 420, standard: 'ICT' },
  'Asia/Ho_Chi_Minh': { standardOffset: 420, standard: 'ICT' },
  'Asia/Hong_Kong': { standardOffset: 480, standard: 'HKT' },
  'Asia/Shanghai': { standardOffset: 480, standard: 'CST' },
  'Asia/Tokyo': { standardOffset: 540, standard: 'JST' },
  'Asia/Seoul': { standardOffset: 540, standard: 'KST' },
  'Asia/Manila': { standardOffset: 480, standard: 'PHT' },
  'Asia/Jakarta': { standardOffset: 420, standard: 'WIB' },
  'Asia/Makassar': { standardOffset: 480, standard: 'WITA' },
  'Asia/Sakhalin': { standardOffset: 660, standard: 'SAKT' },
  'Asia/Almaty': { standardOffset: 300, standard: 'ALMT' },
  'Asia/Tashkent': { standardOffset: 300, standard: 'UZT' },
  'Asia/Riyadh': { standardOffset: 180, standard: 'AST' },
  'Asia/Kuwait': { standardOffset: 180, standard: 'AST' },
  'Asia/Bahrain': { standardOffset: 180, standard: 'AST' },
  'Asia/Qatar': { standardOffset: 180, standard: 'AST' },
  'Asia/Baghdad': { standardOffset: 180, standard: 'AST' },
  'Asia/Amman': { standardOffset: 180, standard: 'AST' },
  'Asia/Beirut': { standardOffset: 120, standard: 'EET', daylightOffset: 180, daylight: 'EEST' },
  'Asia/Jerusalem': { standardOffset: 120, standard: 'IST', daylightOffset: 180, daylight: 'IDT' },
  'Asia/Tehran': { standardOffset: 210, standard: 'IRST' },
  'Asia/Muscat': { standardOffset: 240, standard: 'GST' },
  'Asia/Tbilisi': { standardOffset: 240, standard: 'GET' },
  'Asia/Baku': { standardOffset: 240, standard: 'AZT' },
  'Asia/Yerevan': { standardOffset: 240, standard: 'AMT' },
  'Australia/Sydney': { standardOffset: 600, standard: 'AEST', daylightOffset: 660, daylight: 'AEDT' },
  'Australia/Melbourne': { standardOffset: 600, standard: 'AEST', daylightOffset: 660, daylight: 'AEDT' },
  'Australia/Brisbane': { standardOffset: 600, standard: 'AEST' },
  'Australia/Perth': { standardOffset: 480, standard: 'AWST' },
  'Australia/Adelaide': { standardOffset: 570, standard: 'ACST', daylightOffset: 630, daylight: 'ACDT' },
  'Pacific/Auckland': { standardOffset: 720, standard: 'NZST', daylightOffset: 780, daylight: 'NZDT' },
  'Africa/Johannesburg': { standardOffset: 120, standard: 'SAST' },
  'Africa/Nairobi': { standardOffset: 180, standard: 'EAT' },
  'Africa/Addis_Ababa': { standardOffset: 180, standard: 'EAT' },
  'Africa/Cairo': { standardOffset: 120, standard: 'EET', daylightOffset: 180, daylight: 'EEST' },
  'Africa/Casablanca': { standardOffset: 60, standard: 'WEST' },
  'Africa/Algiers': { standardOffset: 60, standard: 'CET' },
  'Africa/Tunis': { standardOffset: 60, standard: 'CET' },
  'Africa/Lagos': { standardOffset: 60, standard: 'WAT' },
  'Africa/Accra': { standardOffset: 0, standard: 'GMT' },
  'Africa/Harare': { standardOffset: 120, standard: 'CAT' },
  'Indian/Mauritius': { standardOffset: 240, standard: 'MUT' },
  'Indian/Mahe': { standardOffset: 240, standard: 'SCT' },
  'Indian/Maldives': { standardOffset: 300, standard: 'MVT' },
};

function intlAbbreviation(value: string | Date, timeZone: string): string {
  const date = toDate(value);
  if (!date) return '';
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'short',
    }).formatToParts(date);
    return parts.find((part) => part.type === 'timeZoneName')?.value ?? '';
  } catch {
    return '';
  }
}

export function zoneAbbreviation(value: string | Date, timeZone: string): string {
  const date = toDate(value);
  if (!date) return '';
  const offset = getZoneOffsetMinutes(date, timeZone);
  const override = ABBREVIATIONS[timeZone];

  if (override) {
    if (offset === override.standardOffset) return override.standard;
    if (
      override.daylightOffset !== undefined &&
      offset === override.daylightOffset &&
      override.daylight
    ) {
      return override.daylight;
    }
  }

  const intl = intlAbbreviation(date, timeZone);
  if (intl && !/^(GMT|UTC)([+-]\d+)?$/.test(intl)) return intl;
  return formatOffsetLabel(offset);
}

function dateKeyToUtcMs(dateKey: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) return null;
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/**
 * Number of calendar days that `zoneA`'s date is ahead of `zoneB`'s date
 * for the same instant. Returns 0 when dates match.
 */
export function dayOffsetBetweenZones(
  value: string | Date,
  zoneA: string,
  zoneB: string,
): number {
  const a = dateKeyToUtcMs(zoneDateKey(value, zoneA));
  const b = dateKeyToUtcMs(zoneDateKey(value, zoneB));
  if (a === null || b === null) return 0;
  return Math.round((a - b) / 86_400_000);
}

export function formatDayOffset(offset: number): string {
  if (offset === 0) return '';
  const suffix = t('unit.dayShort');
  return offset > 0 ? `+${offset}${suffix}` : `${offset}${suffix}`;
}

export function formatDuration(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes)) return '—';
  const sign = totalMinutes < 0 ? '-' : '';
  const abs = Math.abs(Math.round(totalMinutes));
  const hours = Math.floor(abs / 60);
  const minutes = abs % 60;
  const minuteUnit = t('unit.minuteShort');
  if (hours === 0) return `${sign}${minutes}${minuteUnit}`;
  return `${sign}${hours}${t('unit.hourShort')} ${String(minutes).padStart(2, '0')}${minuteUnit}`;
}

export function splitDuration(totalMinutes: number): { hours: number; minutes: number } {
  const abs = Math.max(0, Math.round(totalMinutes));
  return { hours: Math.floor(abs / 60), minutes: abs % 60 };
}

export function minutesBetween(start: string | Date, end: string | Date): number {
  const a = toDate(start);
  const b = toDate(end);
  if (!a || !b) return 0;
  return differenceInMinutes(b, a);
}

export function addMinutes(value: string | Date, minutes: number): string {
  const date = toDate(value);
  if (!date) return new Date().toISOString();
  return new Date(date.getTime() + minutes * 60_000).toISOString();
}

export function routeLabel(flight: Flight): string {
  return `${flight.departure.airport.iata} → ${flight.arrival.airport.iata}`;
}

export function effectiveDeparture(flight: Flight): string {
  return flight.departure.times.actualUtc
    ?? flight.departure.times.estimatedUtc
    ?? flight.departure.times.scheduledUtc;
}

export function effectiveArrival(flight: Flight): string {
  return flight.arrival.times.actualUtc
    ?? flight.arrival.times.estimatedUtc
    ?? flight.arrival.times.scheduledUtc;
}

export function flightDurationMinutes(flight: Flight): number {
  const computed = minutesBetween(effectiveDeparture(flight), effectiveArrival(flight));
  return computed > 0 ? computed : flight.durationMinutes;
}

export function flightDelayMinutes(flight: Flight): number {
  const departureDelay = minutesBetween(
    flight.departure.times.scheduledUtc,
    flight.departure.times.actualUtc ?? flight.departure.times.estimatedUtc ?? flight.departure.times.scheduledUtc,
  );
  const arrivalDelay = minutesBetween(
    flight.arrival.times.scheduledUtc,
    flight.arrival.times.actualUtc ?? flight.arrival.times.estimatedUtc ?? flight.arrival.times.scheduledUtc,
  );
  return Math.max(0, departureDelay, arrivalDelay);
}

export function flightProgress(flight: Flight, now: Date = new Date()): FlightProgress {
  const departedAt = effectiveDeparture(flight);
  const arrivesAt = effectiveArrival(flight);
  const dep = toDate(departedAt);
  const arr = toDate(arrivesAt);
  const isDelayed = flightDelayMinutes(flight) >= 15;

  if (!dep || !arr) {
    return {
      phase: 'pre',
      percent: 0,
      remainingMinutes: flight.durationMinutes,
      departedAt,
      arrivesAt,
      isDelayed,
      label: 'Scheduled',
    };
  }

  if (flight.status === 'cancelled') {
    return {
      phase: 'pre',
      percent: 0,
      remainingMinutes: 0,
      departedAt,
      arrivesAt,
      isDelayed: false,
      label: 'Cancelled',
    };
  }

  if (now < dep) {
    const label = flight.status === 'delayed' || isDelayed
      ? 'Delayed'
      : flight.status === 'boarding'
        ? 'Boarding'
        : 'Scheduled';
    return {
      phase: 'pre',
      percent: 0,
      remainingMinutes: Math.max(0, differenceInMinutes(dep, now)),
      departedAt,
      arrivesAt,
      isDelayed,
      label,
    };
  }

  if (now >= arr) {
    const label = flight.status === 'diverted' ? 'Diverted' : 'Landed';
    return {
      phase: 'post',
      percent: 100,
      remainingMinutes: 0,
      departedAt,
      arrivesAt,
      isDelayed,
      label,
    };
  }

  const total = Math.max(1, differenceInMinutes(arr, dep));
  const elapsed = Math.max(0, differenceInMinutes(now, dep));
  const remainingMinutes = Math.max(0, differenceInMinutes(arr, now));
  const percent = Math.min(100, Math.max(0, Math.round((elapsed / total) * 100)));
  const label = flight.status === 'diverted'
    ? 'Diverted'
    : remainingMinutes <= 45
      ? 'Landing Soon'
      : 'En Route';

  return {
    phase: 'air',
    percent,
    remainingMinutes,
    departedAt,
    arrivesAt,
    isDelayed,
    label,
  };
}

export function monthKeyFromDate(value: string | Date, timeZone: string): string {
  return formatInZone(value, timeZone, 'yyyy-MM');
}

export function monthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  if (!year || !month || month < 1 || month > 12) return monthKey;
  return `${monthName(month - 1)} ${year}`;
}

export function formatCountdown(ms: number, includeSeconds = false): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;

  const chunks: string[] = [];
  if (days > 0) chunks.push(`${days}${t('unit.dayShort')}`);
  if (hours > 0 || days > 0) chunks.push(`${hours}${t('unit.hourShort')}`);
  chunks.push(`${minutes}${t('unit.minuteShort')}`);
  if (includeSeconds) chunks.push(`${seconds}${t('unit.secondShort')}`);
  return chunks.join(' ');
}

export function relativeToNow(value: string | Date, now: Date = new Date()): string {
  const date = toDate(value);
  if (!date) return '—';
  const diffMinutes = differenceInMinutes(date, now);
  const abs = Math.abs(diffMinutes);
  if (abs < 1) return t('time.justNow');
  const label = formatDuration(abs);
  return diffMinutes >= 0 ? t('time.in', { value: label }) : t('time.ago', { value: label });
}

export function toUtcFromZoned(dateLocal: string, time: string, timeZone: string): string {
  const combined = `${dateLocal}T${time.length === 5 ? `${time}:00` : time}`;
  return fromZonedTime(combined, timeZone).toISOString();
}

export function isDateString(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && toDate(`${value}T00:00:00Z`) !== null;
}

export function formatDateKey(dateKey: string, pattern = 'EEE d MMM yyyy'): string {
  const date = toDate(`${dateKey}T12:00:00Z`);
  if (!date) return dateKey;
  return formatInTimeZone(date, 'UTC', pattern, { locale: zoneLocale() });
}
