import type { Flight } from '@/types/flight';
import { CACHE_KEY } from '@/lib/storage';

interface CacheEntry {
  flight: Flight;
  cachedAt: number;
}

type CacheMap = Record<string, CacheEntry>;

const ACTIVE_TTL = 3 * 60_000;
const SETTLED_TTL = 30 * 60_000;

function cacheKey(number: string, date: string): string {
  return `${number}-${date}`;
}

function readCache(): CacheMap {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as CacheMap;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeCache(cache: CacheMap): void {
  try {
    const now = Date.now();
    const trimmed = Object.fromEntries(
      Object.entries(cache).filter(([, entry]) => now - entry.cachedAt < SETTLED_TTL),
    );
    localStorage.setItem(CACHE_KEY, JSON.stringify(trimmed));
  } catch {
    /* ignore quota/storage errors */
  }
}

export function getCachedFlight(number: string, date: string): Flight | null {
  const entry = readCache()[cacheKey(number, date)];
  if (!entry) return null;
  const settled = ['landed', 'cancelled', 'diverted'].includes(entry.flight.status);
  const ttl = settled ? SETTLED_TTL : ACTIVE_TTL;
  if (Date.now() - entry.cachedAt > ttl) return null;
  return entry.flight;
}

export function cacheFlight(number: string, date: string, flight: Flight): void {
  const cache = readCache();
  cache[cacheKey(number, date)] = { flight, cachedAt: Date.now() };
  writeCache(cache);
}

export function clearFlightCache(): void {
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    /* ignore */
  }
}
