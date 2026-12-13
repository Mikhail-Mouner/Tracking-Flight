export type FlightStatusKey =
  | 'scheduled'
  | 'boarding'
  | 'delayed'
  | 'enroute'
  | 'landing'
  | 'landed'
  | 'cancelled'
  | 'diverted'
  | 'unknown';

export interface Airport {
  iata: string;
  icao?: string;
  name: string;
  city: string;
  countryCode: string;
  timeZone: string;
  terminal?: string;
}

export interface TimeSet {
  scheduledUtc: string;
  estimatedUtc?: string;
  actualUtc?: string;
}

export interface FlightEndpoint {
  airport: Airport;
  terminal?: string;
  gate?: string;
  baggageBelt?: string;
  checkInDesk?: string;
  times: TimeSet;
}

export interface AircraftInfo {
  model?: string;
  reg?: string;
  iataType?: string;
}

export type FlightSource = 'live' | 'mock';

export interface Flight {
  id: string;
  number: string;
  dateLocal: string;
  status: FlightStatusKey;
  statusRaw?: string;
  departure: FlightEndpoint;
  arrival: FlightEndpoint;
  durationMinutes: number;
  scheduledDurationMinutes: number;
  aircraft?: AircraftInfo;
  distanceKm?: number;
  lastUpdatedUtc?: string;
  source: FlightSource;
  demo?: boolean;
  fallbackReason?: string;
  fetchedAt: string;
}

export interface TrackedFlight extends Flight {
  savedAt: string;
  note?: string;
}

export interface MonthlySummary {
  monthKey: string;
  label: string;
  flights: TrackedFlight[];
  totalMinutes: number;
  scheduledMinutes: number;
  flightCount: number;
  averageMinutes: number;
  longestMinutes: number;
}

export interface FlightProgress {
  phase: 'pre' | 'air' | 'post';
  percent: number;
  remainingMinutes: number;
  departedAt: string;
  arrivesAt: string;
  isDelayed: boolean;
  label: string;
}
