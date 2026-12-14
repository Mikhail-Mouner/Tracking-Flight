import { useContext } from 'react';
import { StoreContext } from '@/hooks/store-context';
import type { StoreContextValue } from '@/hooks/store-context';

export function useStore(): StoreContextValue {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return context;
}

export function useSettings() {
  const { settings, resolvedTheme, updateSettings } = useStore();
  return { settings, resolvedTheme, updateSettings };
}

export function useStorage() {
  const {
    storage,
    connectStorageHandle,
    reconnectStorageFile,
    disconnectStorageFile,
    flushStorage,
  } = useStore();

  return {
    storage,
    connectStorageHandle,
    reconnectStorageFile,
    disconnectStorageFile,
    flushStorage,
  };
}

export function useFlights() {
  const {
    flights,
    activeFlight,
    activeFlightId,
    saveFlight,
    saveFlights,
    deleteFlight,
    setActiveFlight,
    updateNote,
    clearFlights,
    loadDemoData,
    importData,
  } = useStore();

  return {
    flights,
    activeFlight,
    activeFlightId,
    saveFlight,
    saveFlights,
    deleteFlight,
    setActiveFlight,
    updateNote,
    clearFlights,
    loadDemoData,
    importData,
  };
}
