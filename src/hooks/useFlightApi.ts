import { useCallback, useEffect, useRef, useState } from 'react';
import type { ApiError, LookupResult } from '@/types/api';
import { lookupFlight } from '@/lib/api';
import { isAbortError, toApiError } from '@/lib/api/errors';
import { normalizeFlightNumber } from '@/lib/flightNumber';
import { useSettings } from '@/hooks/useStore';

export interface FlightApiState {
  status: 'idle' | 'loading' | 'success' | 'error';
  result: LookupResult | null;
  error: ApiError | null;
}

const INITIAL: FlightApiState = { status: 'idle', result: null, error: null };

export function useFlightApi() {
  const { settings } = useSettings();
  const [state, setState] = useState<FlightApiState>(INITIAL);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setState(INITIAL);
  }, []);

  const lookup = useCallback(
    async (input: string, date: string): Promise<LookupResult | null> => {
      const normalized = normalizeFlightNumber(input);
      if (!normalized.ok) {
        setState({
          status: 'error',
          result: null,
          error: { code: 'INVALID_NUMBER', message: normalized.error },
        });
        return null;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setState({ status: 'loading', result: null, error: null });

      try {
        const result = await lookupFlight({
          number: normalized.value,
          date,
          demoMode: settings.demoMode,
          apiKey: settings.apiKey,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return null;
        setState({ status: 'success', result, error: null });
        return result;
      } catch (error) {
        if (isAbortError(error) || controller.signal.aborted) return null;
        const apiError = toApiError(error);
        setState({ status: 'error', result: null, error: apiError });
        return null;
      }
    },
    [settings.demoMode, settings.apiKey],
  );

  return { ...state, lookup, reset, isLoading: state.status === 'loading' };
}
