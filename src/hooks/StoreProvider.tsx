import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type {
  AppData,
  LocalPreferences,
  SharedAppData,
} from '@/types/settings';
import type { Flight, TrackedFlight } from '@/types/flight';
import type { StorageState } from '@/types/storage';
import {
  clearAppData,
  createDefaultData,
  mergeSharedData,
  parseAppData,
  parseSharedData,
  readLocalPreferences,
  readStoredAppData,
  toSharedData,
  writeLocalPreferences,
  writeLanguagePreference,
  writeThemePreference,
} from '@/lib/storage';
import { isSupportedTimeZone } from '@/lib/datetime';
import { setI18nLanguage, dirFor, DEFAULT_LANGUAGE, t } from '@/lib/i18n';
import { createDemoFlights } from '@/lib/mock/demo';
import {
  cloudErrorMessage,
  ensureAnonymousUser,
  loadLegacyUserData,
  loadSharedData,
  seedSharedData,
  subscribeSharedData,
} from '@/lib/cloudStorage';
import type { CloudSnapshot } from '@/lib/cloudStorage';
import { CloudPersistence } from '@/lib/cloudPersistence';
import { StoreContext } from '@/hooks/store-context';
import type { StoreContextValue } from '@/hooks/store-context';
import { StorageGate } from '@/components/layout/StorageGate';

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

function seedIfNeeded(data: AppData): AppData {
  if (
    data.settings.demoMode === false ||
    data.flights.length > 0 ||
    data.seededDemo
  ) {
    return data;
  }
  const demo = createDemoFlights();
  return {
    ...data,
    flights: sortFlights(demo.flights),
    activeFlightId: demo.activeFlightId,
    seededDemo: true,
    updatedAt: new Date().toISOString(),
  };
}

function timeOf(value: string | undefined): number {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : 0;
}

function defaultBootData(preferences = readLocalPreferences()): AppData {
  const data = createDefaultData();
  return {
    ...data,
    settings: { ...data.settings, ...preferences },
  };
}

function newerLegacy(local: AppData | null, remote: AppData | null): AppData | null {
  if (!local) return remote;
  if (!remote) return local;
  return timeOf(remote.updatedAt) > timeOf(local.updatedAt) ? remote : local;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<LocalPreferences>(() =>
    readLocalPreferences(),
  );
  const preferencesRef = useRef(preferences);
  const [data, setData] = useState<AppData>(() => defaultBootData());
  const [storage, setStorage] = useState<StorageState>({
    mode: 'cloud',
    status: 'connecting',
  });
  const [storageReady, setStorageReady] = useState(false);

  const dataRef = useRef(data);
  const hydratedRef = useRef(false);
  const suppressNextSaveRef = useRef(false);
  const lastSavedUpdatedAtRef = useRef<string | null>(null);
  const persistenceRef = useRef<CloudPersistence | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const connectingRef = useRef(false);
  const missingInitRef = useRef(false);
  const mountedRef = useRef(true);

  setI18nLanguage(data.settings.language ?? DEFAULT_LANGUAGE);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    preferencesRef.current = preferences;
  }, [preferences]);

  const getPersistence = useCallback(() => {
    if (!persistenceRef.current) {
      persistenceRef.current = new CloudPersistence({
        onEvent: (event) => {
          if (event.state === 'saving') return;
          if (event.state === 'saved') {
            lastSavedUpdatedAtRef.current = event.updatedAt;
            setStorage((prev) => ({
              ...prev,
              status: 'connected',
              lastSyncedAt: new Date().toISOString(),
              error: undefined,
            }));
            return;
          }
          setStorage((prev) => ({
            ...prev,
            status: 'error',
            error: event.error,
          }));
        },
      });
    }
    return persistenceRef.current;
  }, []);

  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(() =>
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark')
      ? 'dark'
      : 'light',
  );

  const applyRemote = useCallback((remote: SharedAppData, uid: string) => {
    const merged = mergeSharedData(remote, preferencesRef.current);
    suppressNextSaveRef.current = true;
    lastSavedUpdatedAtRef.current = remote.updatedAt;
    hydratedRef.current = true;
    setData(merged);
    setStorageReady(true);
    setStorage({
      mode: 'cloud',
      status: 'connected',
      uid,
      lastSyncedAt: remote.updatedAt,
    });
  }, []);

  const initializeSharedDoc = useCallback(
    async (uid: string) => {
      let remoteLegacy: AppData | null;
      try {
        const raw = await loadLegacyUserData(uid);
        remoteLegacy = raw === null ? null : parseAppData(raw);
      } catch {
        remoteLegacy = null;
      }

      const legacy = newerLegacy(readStoredAppData(), remoteLegacy);
      const base = legacy ?? dataRef.current;
      const nextPreferences: LocalPreferences = {
        language: legacy?.settings.language ?? preferencesRef.current.language,
        theme: legacy?.settings.theme ?? preferencesRef.current.theme,
        includeKeyInExport:
          legacy?.settings.includeKeyInExport ??
          preferencesRef.current.includeKeyInExport,
      };
      preferencesRef.current = nextPreferences;
      setPreferences(nextPreferences);
      writeLocalPreferences(nextPreferences);

      const next = seedIfNeeded({
        ...base,
        settings: { ...base.settings, ...nextPreferences },
      });
      const shared = toSharedData(next);

      try {
        const created = await seedSharedData(shared);
        clearAppData();
        if (created) {
          applyRemote(shared, uid);
          return;
        }

        const existing = await loadSharedData();
        if (!existing) throw new Error(t('set.cloud.err.generic'));
        applyRemote(parseSharedData(existing), uid);
      } catch (error) {
        missingInitRef.current = false;
        hydratedRef.current = true;
        setData(next);
        setStorageReady(true);
        setStorage({
          mode: 'cloud',
          status: 'error',
          uid,
          error: cloudErrorMessage(error),
        });
      }
    },
    [applyRemote],
  );

  const handleSnapshot = useCallback(
    async (uid: string, snapshot: CloudSnapshot) => {
      if (!mountedRef.current) return;

      if (snapshot.data === null) {
        if (missingInitRef.current) return;
        missingInitRef.current = true;
        await initializeSharedDoc(uid);
        return;
      }

      let remote: SharedAppData;
      try {
        remote = parseSharedData(snapshot.data);
      } catch (error) {
        hydratedRef.current = true;
        setStorageReady(true);
        setStorage({
          mode: 'cloud',
          status: 'error',
          uid,
          error: cloudErrorMessage(error),
        });
        return;
      }

      const firstSnapshot = !hydratedRef.current;
      if (
        firstSnapshot ||
        timeOf(remote.updatedAt) > timeOf(dataRef.current.updatedAt)
      ) {
        applyRemote(remote, uid);
        return;
      }

      setStorage((prev) => ({
        ...prev,
        mode: 'cloud',
        status: 'connected',
        uid,
        error: undefined,
      }));
      if (dataRef.current.updatedAt !== lastSavedUpdatedAtRef.current) {
        getPersistence().save(toSharedData(dataRef.current));
      }
    },
    [applyRemote, getPersistence, initializeSharedDoc],
  );

  const connect = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    if (connectingRef.current) return { ok: true };
    connectingRef.current = true;
    setStorage((prev) => ({
      ...prev,
      mode: 'cloud',
      status: 'connecting',
      error: undefined,
    }));

    try {
      const user = await ensureAnonymousUser();
      if (!mountedRef.current) return { ok: true };

      missingInitRef.current = false;
      const persistence = getPersistence();
      persistence.attach();
      unsubscribeRef.current?.();
      unsubscribeRef.current = subscribeSharedData(
        (snapshot) => {
          void handleSnapshot(user.uid, snapshot);
        },
        (error) => {
          if (!mountedRef.current) return;
          setStorage({
            mode: 'cloud',
            status: 'error',
            uid: user.uid,
            error: cloudErrorMessage(error),
          });
          setStorageReady(hydratedRef.current);
        },
      );

      if (
        hydratedRef.current &&
        dataRef.current.updatedAt !== lastSavedUpdatedAtRef.current
      ) {
        persistence.save(toSharedData(dataRef.current));
      }
      return { ok: true };
    } catch (error) {
      const message = cloudErrorMessage(error);
      if (mountedRef.current) {
        setStorage({
          mode: 'cloud',
          status: 'error',
          error: message,
        });
      }
      return { ok: false, error: message };
    } finally {
      connectingRef.current = false;
    }
  }, [getPersistence, handleSnapshot]);

  useEffect(() => {
    mountedRef.current = true;
    void connect();
    return () => {
      mountedRef.current = false;
      unsubscribeRef.current?.();
      unsubscribeRef.current = null;
      persistenceRef.current?.detach();
    };
  }, [connect]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    if (suppressNextSaveRef.current) {
      suppressNextSaveRef.current = false;
      return;
    }
    if (data.updatedAt === lastSavedUpdatedAtRef.current) return;
    const persistence = getPersistence();
    if (persistence.isAttached()) persistence.save(toSharedData(data));
  }, [data, getPersistence]);

  useEffect(() => {
    const flush = () => {
      void persistenceRef.current?.flush();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
      void persistenceRef.current?.flush();
    };
  }, []);

  useEffect(() => {
    const language = data.settings.language ?? DEFAULT_LANGUAGE;
    setI18nLanguage(language);
    writeLanguagePreference(language);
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

  const retryCloud = useCallback<StoreContextValue['retryCloud']>(async () => {
    const result = await connect();
    if (!result.ok) {
      throw new Error(result.error ?? t('set.cloud.err.generic'));
    }
  }, [connect]);

  const flushStorage = useCallback<StoreContextValue['flushStorage']>(async () => {
    await getPersistence().flush();
  }, [getPersistence]);

  const updateSettings = useCallback(
    (patch: Parameters<StoreContextValue['updateSettings']>[0]) => {
      let effective = patch;
      if (patch.homeTimeZone && !isSupportedTimeZone(patch.homeTimeZone)) {
        const { homeTimeZone: _ignored, ...rest } = patch;
        void _ignored;
        effective = rest;
      }

      const localPatch: Partial<LocalPreferences> = {};
      if (effective.language) localPatch.language = effective.language;
      if (effective.theme) localPatch.theme = effective.theme;
      if (typeof effective.includeKeyInExport === 'boolean') {
        localPatch.includeKeyInExport = effective.includeKeyInExport;
      }
      const hasLocal = Object.keys(localPatch).length > 0;
      const {
        language: _language,
        theme: _theme,
        includeKeyInExport: _includeKeyInExport,
        ...sharedPatch
      } = effective;
      void _language;
      void _theme;
      void _includeKeyInExport;
      const hasShared = Object.keys(sharedPatch).length > 0;

      if (hasLocal) {
        const nextPreferences = {
          ...preferencesRef.current,
          ...localPatch,
        };
        preferencesRef.current = nextPreferences;
        setPreferences(nextPreferences);
        writeLocalPreferences(localPatch);
      }

      setData((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...effective, version: 1 },
        ...(hasShared ? { updatedAt: new Date().toISOString() } : {}),
      }));
    },
    [],
  );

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
    let importedPreferences: LocalPreferences | null = null;
    if (restoreSettings && preview.settings) {
      importedPreferences = {
        language: preview.settings.language,
        theme: preview.settings.theme,
        includeKeyInExport: preview.settings.includeKeyInExport,
      };
      preferencesRef.current = importedPreferences;
      setPreferences(importedPreferences);
      writeLocalPreferences(importedPreferences);
    }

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
            ? {
                ...preview.settings,
                ...(importedPreferences ?? {}),
                version: 1,
              }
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
    storage,
    updateSettings,
    saveFlight,
    saveFlights,
    deleteFlight,
    setActiveFlight,
    updateNote,
    clearFlights,
    loadDemoData,
    importData,
    retryCloud,
    flushStorage,
  };

  return (
    <StoreContext.Provider value={value}>
      {storageReady ? children : <StorageGate />}
    </StoreContext.Provider>
  );
}
