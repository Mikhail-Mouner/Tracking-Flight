const FLIGHT_PATTERN = /^(EK)?0*([1-9]\d{0,3})$/;

export type NormalizedFlight =
  | { ok: true; value: string; digits: string }
  | { ok: false; error: string };

/**
 * Accepts "EK203", "203", "ek 203", "EK0203" and normalizes to "EK203".
 */
export function normalizeFlightNumber(input: string): NormalizedFlight {
  const raw = input.trim();
  if (!raw) {
    return { ok: false, error: 'Enter an Emirates flight number, for example EK203.' };
  }

  const cleaned = raw.toUpperCase().replace(/[\s-]/g, '');
  const prefixed = cleaned.match(/^([A-Z]{2})(\d+)$/);

  if (prefixed && prefixed[1] !== 'EK') {
    return {
      ok: false,
      error: 'Only Emirates (EK) flights are supported. Try EK203 or simply 203.',
    };
  }

  const match = FLIGHT_PATTERN.exec(cleaned);
  if (!match) {
    return {
      ok: false,
      error: 'That does not look like an Emirates flight number. Try EK203 or 203.',
    };
  }

  const digits = match[2];
  return { ok: true, value: `EK${digits}`, digits };
}

export function isEmiratesFlight(value: string): boolean {
  return normalizeFlightNumber(value).ok;
}

/** Best-effort normalization used for display, never throws. */
export function coerceFlightNumber(input: string): string {
  const normalized = normalizeFlightNumber(input);
  return normalized.ok ? normalized.value : input.trim().toUpperCase();
}

export function flightDigits(value: string): string {
  return value.replace(/\D/g, '');
}
