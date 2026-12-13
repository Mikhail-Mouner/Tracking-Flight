import type { Flight } from './flight';

export type ApiErrorCode =
  | 'INVALID_NUMBER'
  | 'MISSING_KEY'
  | 'INVALID_KEY'
  | 'RATE_LIMITED'
  | 'QUOTA'
  | 'NOT_FOUND'
  | 'NETWORK'
  | 'SERVER'
  | 'UNKNOWN';

export interface ApiError {
  code: ApiErrorCode;
  message: string;
  status?: number;
}

export interface LookupResult {
  flight: Flight;
  source: 'live' | 'mock';
  fallbackReason?: ApiErrorCode;
  notice?: string;
}

export interface LookupOptions {
  number: string;
  date: string;
  demoMode: boolean;
  apiKey?: string;
  signal?: AbortSignal;
}

export interface FlightProvider {
  name: string;
  getFlight(number: string, date: string, options: { signal?: AbortSignal }): Promise<Flight>;
}
