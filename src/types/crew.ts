import type { Airport, TrackedFlight } from './flight';

export type CrewAlertLevel = 'info' | 'warning' | 'critical';

export type CrewAlertKind =
  | 'delay'
  | 'cancelled'
  | 'gate'
  | 'status'
  | 'time'
  | 'layover'
  | 'contact'
  | 'departure'
  | 'landing';

export interface CrewAlert {
  id: string;
  level: CrewAlertLevel;
  kind: CrewAlertKind;
  title: string;
  detail: string;
  createdAt: string;
  flightId?: string;
}

export type RotationPhase = 'upcoming' | 'active' | 'complete';

export interface Rotation {
  key: string;
  outbound: TrackedFlight;
  inbound: TrackedFlight;
  station: Airport;
  layoverStart: string;
  layoverEnd: string;
  layoverMinutes: number;
  progress: number;
  phase: RotationPhase;
}

export type ContactWindowKind = 'preflight' | 'layover' | 'postflight';
export type ContactWindowState = 'open' | 'upcoming' | 'closed';

export interface ContactWindow {
  id: string;
  kind: ContactWindowKind;
  title: string;
  detail: string;
  startUtc: string;
  endUtc: string;
  timeZone: string;
  stationCity: string;
  flightNumber: string;
  rotationKey?: string;
}
