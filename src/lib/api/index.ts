import type { LookupOptions, LookupResult } from '@/types/api';
import { isValid } from 'date-fns';
import { normalizeFlightNumber } from '@/lib/flightNumber';
import { isDateString, toDate } from '@/lib/datetime';
import {
  FlightApiError,
  isAbortError,
  noticeForCode,
  toApiError,
} from '@/lib/api/errors';
import { fetchAeroDataBoxFlight } from '@/lib/api/aerodatabox';
import { createMockFlight } from '@/lib/mock/generate';
import { getCachedFlight, cacheFlight } from '@/lib/api/cache';
import { hashString } from '@/lib/mock/random';

const envKey =
  typeof import.meta !== 'undefined'
    ? (import.meta.env?.VITE_AERODATABOX_KEY as string | undefined)
    : undefined;

const MIN_REQUEST_GAP = 1_100;
let lastLiveRequest = 0;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function mockWithLatency(number: string, date: string) {
  const delay = 260 + (hashString(`${number}:${date}`) % 340);
  await sleep(delay);
  return createMockFlight(number, date);
}

function isValidDate(date: string): boolean {
  if (!isDateString(date)) return false;
  const parsed = toDate(`${date}T12:00:00Z`);
  return Boolean(parsed && isValid(parsed));
}

export function resolveApiKey(apiKey?: string): string {
  return (apiKey?.trim() || envKey?.trim() || '').trim();
}

export async function lookupFlight(options: LookupOptions): Promise<LookupResult> {
  const normalized = normalizeFlightNumber(options.number);
  if (!normalized.ok) {
    throw new FlightApiError('INVALID_NUMBER', normalized.error);
  }
  if (!isValidDate(options.date)) {
    throw new FlightApiError('INVALID_NUMBER', 'Choose a valid flight date.');
  }

  const number = normalized.value;
  const date = options.date;
  const apiKey = resolveApiKey(options.apiKey);

  if (options.signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  if (options.demoMode || !apiKey) {
    const flight = await mockWithLatency(number, date);
    return {
      flight,
      source: 'mock',
      notice: options.demoMode
        ? 'Demo mode is on — showing realistic simulated data. Turn it off in Settings to use live data.'
        : noticeForCode('MISSING_KEY'),
    };
  }

  const cached = getCachedFlight(number, date);
  if (cached) {
    return { flight: cached, source: 'live' };
  }

  const wait = Math.max(0, MIN_REQUEST_GAP - (Date.now() - lastLiveRequest));
  if (wait > 0) await sleep(wait);
  lastLiveRequest = Date.now();

  try {
    const flight = await fetchAeroDataBoxFlight(
      number,
      date,
      apiKey,
      options.signal,
    );
    cacheFlight(number, date, flight);
    return { flight, source: 'live' };
  } catch (error) {
    if (isAbortError(error)) throw error;
    const apiError = toApiError(error);
    if (apiError.code === 'INVALID_NUMBER') {
      throw error;
    }

    const flight = await mockWithLatency(number, date);
    return {
      flight: { ...flight, fallbackReason: apiError.code },
      source: 'mock',
      fallbackReason: apiError.code,
      notice: noticeForCode(apiError.code),
    };
  }
}
