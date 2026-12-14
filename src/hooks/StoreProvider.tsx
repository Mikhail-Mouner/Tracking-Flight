import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { AppData } from '@/types/settings';
import type { Flight, TrackedFlight } from '@/types/flight';
import type { StorageState } from '@/types/storage';
import {
  clearAppData,
  createDefaultData,
  parseAppData,
  readLanguagePreference,
  readStoredAppData,
  saveAppData,
  writeLanguagePreference,
  writeThemePreference,
} from '@/lib/storage';
import { readStorageConfig, writeStorageConfig } from '@/lib/storageConfig';
import { isSupportedTimeZone } from '@/lib/datetime';
import { setI18nLanguage, dirFor, DEFAULT_LANGUAGE, t } from '@/lib/i18n';
import { createDemoFlights } from '@/lib/mock/demo';
import {
  fileErrorMessage,
  isFileSystemAccessSupported,
  isMissingFileError,
  queryFilePermission,
  readDataFile,
  requestFilePermission,
  writeDataFile,
} from '@/lib/fileSystemAccess';
import {
  deleteFileHandle,
  getFileHandle,
  putFileHandle,
} from '@/lib/fileHandleStore';
import { FilePersistence } from '@/lib/filePersistence';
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

function defaultBootData(): AppData {
  const data = createDefaultData();
  const language = readLanguagePreference();
  return language
    ? { ...data, settings: { ...data.settings, language } }
    : data;
}

function initialStorageState(boot: {
  config: ReturnType<typeof readStorageConfig>;
  supported: boolean;
}): StorageState {
  if (boot.config.mode === 'local') {
    return {
      mode: 'local',
      status: 'local',
      mirror: true,
      ...(boot.config.fileName ? { fileName: boot.config.fileName } : {}),
    };
  }
  return {
    mode: 'file',
    status: boot.supported ? 'loading' : 'unsupported',
    mirror: boot.config.mirror,
    ...(boot.config.fileName ? { fileName: boot.config.fileName } : {}),
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [boot] = useState(() => ({
    config: readStorageConfig(),
    stored: readStoredAppData(),
    supported: isFileSystemAccessSupported(),
  }));

  const [data, setData] = useState<AppData>(() =>
    boot.config.mode === 'local'
      ? seedIfNeeded(boot.stored ?? createDefaultData())
      : boot.stored ?? defaultBootData(),
  );

  const [storage, setStorage] = useState<StorageState>(() =>
    initialStorageState(boot),
  );

  const [storageReady, setStorageReady] = useState(
    boot.config.mode === 'local' || boot.stored !== null,
  );

  setI18nLanguage(data.settings.language ?? DEFAULT_LANGUAGE);

  const dataRef = useRef(data);
  const hydratedRef = useRef(boot.config.mode === 'local');
  const suppressNextSaveRef = useRef(false);
  const persistenceRef = useRef<FilePersistence | null>(null);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const getPersistence = useCallback(() => {
    if (!persistenceRef.current) {
      persistenceRef.current = new FilePersistence({
        onEvent: (event) => {
          if (event.state === 'saving') return;
          if (event.state === 'saved') {
            setStorage((prev) =>
              prev.mode === 'file'
                ? { ...prev, status: 'connected', error: undefined }
                : prev,
            );
            return;
          }
          setStorage((prev) =>
            prev.mode === 'file'
              ? {
                  ...prev,
                  status: event.missing ? 'missing' : 'error',
                  error: event.error,
                }
              : prev,
          );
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

  useEffect(() => {
    if (boot.config.mode !== 'file') return;
    let cancelled = false;

    const hydrate = async () => {
      if (!boot.supported) {
        if (!cancelled) {
          setStorage((prev) => ({
            ...prev,
            status: 'unsupported',
            fileName: boot.config.fileName,
          }));
        }
        hydratedRef.current = true;
        return;
      }

      const handle = await getFileHandle();
      if (cancelled) return;
      if (!handle) {
        setStorage((prev) => ({ ...prev, status: 'missing' }));
        hydratedRef.current = true;
        return;
      }

      const permission = await queryFilePermission(handle);
      if (cancelled) return;
      if (permission !== 'granted') {
        setStorage((prev) => ({
          ...prev,
          status: permission === 'denied' ? 'error' : 'needs-permission',
          fileName: handle.name,
          error:
            permission === 'denied'
              ? t('set.storage.err.permission')
              : undefined,
        }));
        hydratedRef.current = true;
        return;
      }

      const persistence = getPersistence();
      persistence.attach(handle, { mirror: boot.config.mirror });

      try {
        const raw = await readDataFile(handle);
        if (cancelled) return;
        const fileData = seedIfNeeded(parseAppData(raw));
        const mirrorData = boot.stored;
        const editedSinceLoad =
          mirrorData !== null &&
          dataRef.current.updatedAt !== mirrorData.updatedAt;
        const useMirror = Boolean(
          mirrorData &&
            (editedSinceLoad ||
              timeOf(mirrorData.updatedAt) > timeOf(fileData.updatedAt) ||
              (fileData.flights.length === 0 && mirrorData.flights.length > 0)),
        );
        let next = useMirror && mirrorData ? mirrorData : fileData;
        if (editedSinceLoad) next = dataRef.current;

        if (useMirror || next !== fileData) {
          await writeDataFile(handle, next);
        }
        if (boot.config.mirror) saveAppData(next);

        suppressNextSaveRef.current = true;
        setData(next);
        setStorage((prev) => ({
          ...prev,
          mode: 'file',
          status: 'connected',
          fileName: handle.name,
          mirror: boot.config.mirror,
          error: undefined,
        }));
        setStorageReady(true);
      } catch (error) {
        if (cancelled) return;
        setStorage((prev) => ({
          ...prev,
          status: isMissingFileError(error) ? 'missing' : 'error',
          fileName: handle.name,
          error: fileErrorMessage(error),
        }));
      } finally {
        if (!cancelled) hydratedRef.current = true;
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [boot, getPersistence]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    if (suppressNextSaveRef.current) {
      suppressNextSaveRef.current = false;
      return;
    }
    if (storage.mode === 'local') {
      saveAppData(data);
      return;
    }
    const persistence = getPersistence();
    if (persistence.isAttached()) {
      persistence.save(data);
      return;
    }
    if (storage.mirror) saveAppData(data);
  }, [data, storage.mode, storage.mirror, getPersistence]);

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

  const connectStorageHandle = useCallback<StoreContextValue['connectStorageHandle']>(
    async (handle, options) => {
      if (!isFileSystemAccessSupported()) {
        throw new Error(t('set.storage.err.unsupported'));
      }
      const permission = await requestFilePermission(handle);
      if (permission !== 'granted') {
        throw new Error(t('set.storage.err.permission'));
      }

      const persistence = getPersistence();
      await persistence.flush();

      let nextData =
        options.source === 'file'
          ? dataRef.current
          : seedIfNeeded(dataRef.current);
      if (options.source === 'file') {
        const raw = await readDataFile(handle);
        const parsed = parseAppData(raw);
        nextData = seedIfNeeded(parsed);
        if (nextData !== parsed) {
          await writeDataFile(handle, nextData);
        }
      } else {
        await writeDataFile(handle, nextData);
      }

      const savedHandle = await putFileHandle(handle);
      const mirror = options.action === 'copy' || options.source === 'file';
      const savedConfig = writeStorageConfig({
        mode: 'file',
        fileName: handle.name,
        mirror,
      });
      if (!savedHandle || !savedConfig) {
        throw new Error(t('set.storage.err.saveFailed'));
      }

      persistence.attach(handle, { mirror });
      if (options.action === 'move' && options.source === 'current') {
        clearAppData();
      }
      if (mirror) saveAppData(nextData);

      suppressNextSaveRef.current = true;
      setData(nextData);
      hydratedRef.current = true;
      setStorage({
        mode: 'file',
        status: 'connected',
        fileName: handle.name,
        mirror,
      });
      setStorageReady(true);
    },
    [getPersistence],
  );

  const reconnectStorageFile = useCallback<StoreContextValue['reconnectStorageFile']>(
    async () => {
      if (!isFileSystemAccessSupported()) {
        setStorage((prev) => ({ ...prev, status: 'unsupported' }));
        throw new Error(t('set.storage.err.unsupported'));
      }

      const handle = await getFileHandle();
      if (!handle) {
        setStorage((prev) => ({ ...prev, status: 'missing' }));
        throw new Error(t('set.storage.err.missing'));
      }

      const permission = await requestFilePermission(handle);
      if (permission !== 'granted') {
        setStorage((prev) => ({
          ...prev,
          status: permission === 'denied' ? 'error' : 'needs-permission',
          error: t('set.storage.err.permission'),
        }));
        throw new Error(t('set.storage.err.permission'));
      }

      const config = readStorageConfig();
      let fileData: AppData;
      try {
        fileData = seedIfNeeded(parseAppData(await readDataFile(handle)));
      } catch (error) {
        setStorage((prev) => ({
          ...prev,
          status: isMissingFileError(error) ? 'missing' : 'error',
          fileName: handle.name,
          error: fileErrorMessage(error),
        }));
        throw error;
      }

      const current = dataRef.current;
      const fileEmpty =
        fileData.flights.length === 0 && current.flights.length > 0;
      const currentIsNewer =
        timeOf(current.updatedAt) > timeOf(fileData.updatedAt);
      let next = fileData;
      let direction: 'load' | 'write' = 'load';
      if (currentIsNewer || fileEmpty) {
        next = current;
        direction = 'write';
        await writeDataFile(handle, next);
      }

      const mirror = config.mirror !== false;
      writeStorageConfig({ mode: 'file', fileName: handle.name, mirror });
      const persistence = getPersistence();
      persistence.attach(handle, { mirror });
      if (mirror) saveAppData(next);

      suppressNextSaveRef.current = true;
      setData(next);
      hydratedRef.current = true;
      setStorage({
        mode: 'file',
        status: 'connected',
        fileName: handle.name,
        mirror,
      });
      setStorageReady(true);
      return direction;
    },
    [getPersistence],
  );

  const disconnectStorageFile = useCallback<StoreContextValue['disconnectStorageFile']>(
    async (action) => {
      const persistence = getPersistence();
      await persistence.flush();

      const config = readStorageConfig();
      const current = seedIfNeeded(dataRef.current);
      const saved = saveAppData(current);
      if (!saved) {
        throw new Error(t('set.storage.err.writeFailed'));
      }
      if (current !== dataRef.current) {
        dataRef.current = current;
        setData(current);
      }

      const fileName = action === 'copy' ? config.fileName : undefined;
      const savedConfig = writeStorageConfig({
        mode: 'local',
        mirror: true,
        ...(fileName ? { fileName } : {}),
      });
      if (!savedConfig) {
        throw new Error(t('set.storage.err.saveFailed'));
      }

      if (action === 'move') {
        await deleteFileHandle();
      }
      persistence.detach();
      hydratedRef.current = true;
      setStorage({
        mode: 'local',
        status: 'local',
        mirror: true,
        ...(fileName ? { fileName } : {}),
      });
      setStorageReady(true);
    },
    [getPersistence],
  );

  const flushStorage = useCallback<StoreContextValue['flushStorage']>(async () => {
    await getPersistence().flush();
  }, [getPersistence]);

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
    connectStorageHandle,
    reconnectStorageFile,
    disconnectStorageFile,
    flushStorage,
  };

  return (
    <StoreContext.Provider value={value}>
      {storageReady ? children : <StorageGate />}
    </StoreContext.Provider>
  );
}
