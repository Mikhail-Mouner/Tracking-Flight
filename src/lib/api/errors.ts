import type { ApiError, ApiErrorCode } from '@/types/api';

export class FlightApiError extends Error {
  code: ApiErrorCode;
  status?: number;

  constructor(code: ApiErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'FlightApiError';
    this.code = code;
    this.status = status;
  }
}

export function isAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === 'AbortError') ||
    (error instanceof Error && error.name === 'AbortError')
  );
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof FlightApiError) {
    return { code: error.code, message: error.message, status: error.status };
  }
  if (error instanceof TypeError) {
    return {
      code: 'NETWORK',
      message:
        'Could not reach the flight data service. Check your connection, or keep using demo data.',
    };
  }
  if (error instanceof Error) {
    return { code: 'UNKNOWN', message: error.message };
  }
  return { code: 'UNKNOWN', message: 'Something went wrong while looking up this flight.' };
}

export function noticeForCode(code: ApiErrorCode | undefined): string {
  switch (code) {
    case 'MISSING_KEY':
      return 'Add a RapidAPI key in Settings to use live AeroDataBox data. Showing demo data.';
    case 'INVALID_KEY':
      return 'The RapidAPI key was rejected. Check it in Settings. Showing demo data.';
    case 'RATE_LIMITED':
      return 'Live data is rate limited right now. Showing demo data — try again shortly.';
    case 'QUOTA':
      return 'The free API quota is exhausted for now. Showing demo data.';
    case 'NOT_FOUND':
      return 'This flight was not found in the live window, so demo data is shown instead.';
    case 'NETWORK':
      return 'Live data could not be reached (network or CORS). Showing demo data.';
    case 'SERVER':
      return 'The flight data service had a problem. Showing demo data.';
    case 'INVALID_NUMBER':
      return 'That flight number could not be read. Use a format like EK203.';
    default:
      return 'Showing demo data because live updates are unavailable.';
  }
}
