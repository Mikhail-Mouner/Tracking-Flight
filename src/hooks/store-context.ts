import { createContext } from 'react';
import type { Flight, TrackedFlight } from '@/types/flight';
import type { ImportPreview, Settings } from '@/types/settings';
import type { StorageState } from '@/types/storage';

export interface StorageActions {
  retryCloud: () => Promise<void>;
  flushStorage: () => Promise<void>;
}

export interface StoreContextValue extends StorageActions {
  settings: Settings;
  flights: TrackedFlight[];
  activeFlight: TrackedFlight | null;
  activeFlightId: string | null;
  resolvedTheme: 'light' | 'dark';
  storage: StorageState;
  updateSettings: (patch: Partial<Settings>) => void;
  saveFlight: (flight: Flight) => void;
  saveFlights: (flights: Flight[], options?: { keepActive?: boolean }) => void;
  deleteFlight: (id: string) => void;
  setActiveFlight: (id: string) => void;
  updateNote: (id: string, note: string) => void;
  clearFlights: () => void;
  loadDemoData: () => void;
  importData: (
    preview: ImportPreview,
    mode: 'merge' | 'replace',
    restoreSettings: boolean,
  ) => void;
}

export const StoreContext = createContext<StoreContextValue | null>(null);
