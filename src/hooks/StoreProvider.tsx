import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { AppData } from '@/types/settings';
import type { Flight, TrackedFlight } from '@/types/flight';
import {
  loadAppData,
  saveAppData,
  writeThemePreference,
} from '@/lib/storage';
import { isSupportedTimeZone } from '@/lib/datetime';
import { setI18nLanguage, dirFor, DEFAULT_LANGUAGE } from '@/lib/i18n';
import { createDemoFlights } from '@/lib/mock/demo';
import { StoreContext } from '@/hooks/store-context';
import type { StoreContextValue } from '@/hooks/store-context';

function sortFlights(flights: TrackedFlight[]): TrackedFlight[] {
  return [...flights].sort(
    (a, b) =>
      new Date(a.departure.times.scheduledUtc).getTime() -
      new Date(b.departure.times.scheduledUtc).getTime(),
  );
}

function toTracked(flight: Flight, existing?: TrackedFlight): TrackedFlight {
  return {
    ...flight,
    savedAt: existing?.savedAt ?? new Date().toISOString(),
    ...(existing?.note ? { note: existing.note } : {}),
  };
}

function initialData(): AppData {
  const loaded = loadAppData();
  if (
    loaded.settings.demoMode === false ||
    loaded.flights.length > 0 ||
    loaded.seededDemo
  ) {
    return loaded;
  }
  const demo = createDemoFlights();
  return {
    ...loaded,
    flights: sortFlights(demo.flights),
    activeFlightId: demo.activeFlightId,
    seededDemo: true,
    updatedAt: new Date().toISOString(),
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(initialData);

  setI18nLanguage(data.settings.language ?? DEFAULT_LANGUAGE);

  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() =>
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark')
      ? 'dark'
      : 'light',
  );

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  useEffect(() => {
    const language = data.settings.language ?? DEFAULT_LANGUAGE;
    setI18nLanguage(language);
    document.documentElement.lang = language;
    document.documentElement.dir = dirFor(language);
  }, [data.settings.language]);

  useEffect(() => {
    const preference = data.settings.theme;
    writeThemePreference(preference);
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      const dark = preference === 'dark' || (preference === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', dark);
      setResolvedTheme(dark ? 'dark' : 'light');
      const meta = document.querySelector('meta[name="theme-color"]');
      meta?.setAttribute('content', dark ? '#0b1120' : '#f6f4ef');
    };

    apply();
    if (preference === 'system') {
      media.addEventListener('change', apply);
      return () => media.removeEventListener('change', apply);
    }
    return undefined;
  }, [data.settings.theme]);

  const updateSettings = useCallback((patch: Parameters<StoreContextValue['updateSettings']>[0]) => {
    setData((prev) => {
      if (patch.homeTimeZone && !isSupportedTimeZone(patch.homeTimeZone)) return prev;
      return {
        ...prev,
        settings: { ...prev.settings, ...patch, version: 1 },
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const saveFlight = useCallback((flight: Flight) => {
    setData((prev) => {
      const existing = prev.flights.find((item) => item.id === flight.id);
      const tracked = toTracked(flight, existing);
      const flights = existing
        ? prev.flights.map((item) => (item.id === flight.id ? tracked : item))
        : [...prev.flights, tracked];
      return {
        ...prev,
        flights: sortFlights(flights),
        activeFlightId: flight.id,
        seededDemo: true,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const saveFlights = useCallback(
    (incoming: Flight[], options?: { keepActive?: boolean }) => {
      if (!incoming.length) return;
      setData((prev) => {
        const map = new Map(prev.flights.map((flight) => [flight.id, flight]));
        for (const flight of incoming) {
          map.set(flight.id, toTracked(flight, map.get(flight.id)));
        }
        const flights = sortFlights(Array.from(map.values()));
        const keepActive =
          options?.keepActive !== false &&
          prev.activeFlightId !== null &&
          flights.some((flight) => flight.id === prev.activeFlightId);
        return {
          ...prev,
          flights,
          activeFlightId: keepActive
            ? prev.activeFlightId
            : prev.activeFlightId ?? flights[0]?.id ?? null,
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [],
  );

  const deleteFlight = useCallback((id: string) => {
    setData((prev) => {
      const flights = prev.flights.filter((flight) => flight.id !== id);
      return {
        ...prev,
        flights,
        activeFlightId:
          prev.activeFlightId === id ? flights[0]?.id ?? null : prev.activeFlightId,
        seededDemo: true,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const setActiveFlight = useCallback((id: string) => {
    setData((prev) =>
      prev.flights.some((flight) => flight.id === id)
        ? { ...prev, activeFlightId: id, updatedAt: new Date().toISOString() }
        : prev,
    );
  }, []);

  const updateNote = useCallback((id: string, note: string) => {
    setData((prev) => ({
      ...prev,
      flights: prev.flights.map((flight) =>
        flight.id === id
          ? { ...flight, ...(note.trim() ? { note: note.trim() } : { note: undefined }) }
          : flight,
      ),
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const clearFlights = useCallback(() => {
    setData((prev) => ({
      ...prev,
      flights: [],
      activeFlightId: null,
      seededDemo: true,
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const loadDemoData = useCallback(() => {
    const demo = createDemoFlights();
    setData((prev) => {
      const map = new Map(prev.flights.map((flight) => [flight.id, flight]));
      for (const flight of demo.flights) {
        map.set(flight.id, flight);
      }
      return {
        ...prev,
        flights: sortFlights(Array.from(map.values())),
        activeFlightId: demo.activeFlightId,
        seededDemo: true,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const importData = useCallback<StoreContextValue['importData']>((preview, mode, restoreSettings) => {
    setData((prev) => {
      let flights: TrackedFlight[];
      if (mode === 'replace') {
        flights = preview.flights;
      } else {
        const map = new Map(prev.flights.map((flight) => [flight.id, flight]));
        for (const flight of preview.flights) {
          const existing = map.get(flight.id);
          if (!existing || new Date(flight.savedAt).getTime() >= new Date(existing.savedAt).getTime()) {
            map.set(flight.id, { ...flight, note: flight.note ?? existing?.note });
          }
        }
        flights = Array.from(map.values());
      }

      const invalidActive =
        prev.activeFlightId !== null &&
        !flights.some((flight) => flight.id === prev.activeFlightId);

      const activeFlightId =
        (preview.activeFlightId && flights.some((flight) => flight.id === preview.activeFlightId)
          ? preview.activeFlightId
          : null) ??
        (invalidActive ? null : prev.activeFlightId) ??
        flights[0]?.id ??
        null;

      return {
        ...prev,
        settings:
          restoreSettings && preview.settings
            ? { ...preview.settings, version: 1 }
            : prev.settings,
        flights: sortFlights(flights),
        activeFlightId,
        seededDemo: true,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const activeFlight = useMemo(
    () => data.flights.find((flight) => flight.id === data.activeFlightId) ?? null,
    [data.flights, data.activeFlightId],
  );

  const value: StoreContextValue = {
    settings: data.settings,
    flights: data.flights,
    activeFlight,
    activeFlightId: data.activeFlightId,
    resolvedTheme,
    updateSettings,
    saveFlight,
    saveFlights,
    deleteFlight,
    setActiveFlight,
    updateNote,
    clearFlights,
    loadDemoData,
    importData,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
