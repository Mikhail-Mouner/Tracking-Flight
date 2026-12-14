import type { ApiError, ApiErrorCode } from '@/types/api';
import { t } from '@/lib/i18n';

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
      message: t('api.err.network'),
    };
  }
  if (error instanceof Error) {
    return { code: 'UNKNOWN', message: error.message };
  }
  return { code: 'UNKNOWN', message: t('api.err.unknown') };
}

export function noticeForCode(code: ApiErrorCode | undefined): string {
  switch (code) {
    case 'MISSING_KEY':
      return t('api.notice.missingKey');
    case 'INVALID_KEY':
      return t('api.notice.invalidKey');
    case 'RATE_LIMITED':
      return t('api.notice.rateLimited');
    case 'QUOTA':
      return t('api.notice.quota');
    case 'NOT_FOUND':
      return t('api.notice.notFound');
    case 'NETWORK':
      return t('api.notice.network');
    case 'SERVER':
      return t('api.notice.server');
    case 'INVALID_NUMBER':
      return t('api.notice.invalidNumber');
    default:
      return t('api.notice.default');
  }
}
