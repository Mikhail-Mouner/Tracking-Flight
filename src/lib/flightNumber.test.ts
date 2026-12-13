import { describe, expect, it } from 'vitest';
import { coerceFlightNumber, normalizeFlightNumber } from '@/lib/flightNumber';

describe('normalizeFlightNumber', () => {
  it('accepts Emirates numbers in common formats', () => {
    for (const input of ['EK203', 'ek203', 'ek 203', '203', 'EK0203', ' ek-203 ']) {
      expect(normalizeFlightNumber(input)).toEqual({
        ok: true,
        value: 'EK203',
        digits: '203',
      });
    }
  });

  it('rejects empty input', () => {
    const result = normalizeFlightNumber('   ');
    expect(result.ok).toBe(false);
  });

  it('rejects other airlines', () => {
    const result = normalizeFlightNumber('BA203');
    expect(result).toEqual({
      ok: false,
      error: 'Only Emirates (EK) flights are supported. Try EK203 or simply 203.',
    });
  });

  it('rejects invalid formats', () => {
    expect(normalizeFlightNumber('EK20A').ok).toBe(false);
    expect(normalizeFlightNumber('EK0').ok).toBe(false);
    expect(normalizeFlightNumber('EK12345').ok).toBe(false);
  });

  it('coerces loosely for display', () => {
    expect(coerceFlightNumber('203')).toBe('EK203');
    expect(coerceFlightNumber('ba 203')).toBe('BA 203');
  });
});
