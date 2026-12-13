import type { FlightStatusKey } from '@/types/flight';

export interface StatusMeta {
  label: string;
  badge: string;
  dot: string;
  accent: string;
}

export const STATUS_META: Record<FlightStatusKey, StatusMeta> = {
  scheduled: {
    label: 'Scheduled',
    badge: 'bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800/80 dark:text-slate-200 dark:ring-slate-700',
    dot: 'bg-slate-400',
    accent: 'text-slate-600 dark:text-slate-300',
  },
  boarding: {
    label: 'Boarding',
    badge: 'bg-sky-100 text-sky-700 ring-sky-200 dark:bg-sky-900/40 dark:text-sky-200 dark:ring-sky-800',
    dot: 'bg-sky-500',
    accent: 'text-sky-600 dark:text-sky-300',
  },
  delayed: {
    label: 'Delayed',
    badge: 'bg-amber-100 text-amber-800 ring-amber-200 dark:bg-amber-900/40 dark:text-amber-200 dark:ring-amber-800',
    dot: 'bg-amber-500',
    accent: 'text-amber-600 dark:text-amber-300',
  },
  enroute: {
    label: 'En Route',
    badge: 'bg-indigo-100 text-indigo-700 ring-indigo-200 dark:bg-indigo-900/40 dark:text-indigo-200 dark:ring-indigo-800',
    dot: 'bg-indigo-500',
    accent: 'text-indigo-600 dark:text-indigo-300',
  },
  landing: {
    label: 'Landing Soon',
    badge: 'bg-cyan-100 text-cyan-700 ring-cyan-200 dark:bg-cyan-900/40 dark:text-cyan-200 dark:ring-cyan-800',
    dot: 'bg-cyan-500',
    accent: 'text-cyan-600 dark:text-cyan-300',
  },
  landed: {
    label: 'Landed',
    badge: 'bg-emerald-100 text-emerald-700 ring-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-200 dark:ring-emerald-800',
    dot: 'bg-emerald-500',
    accent: 'text-emerald-600 dark:text-emerald-300',
  },
  cancelled: {
    label: 'Cancelled',
    badge: 'bg-rose-100 text-rose-700 ring-rose-200 dark:bg-rose-900/40 dark:text-rose-200 dark:ring-rose-800',
    dot: 'bg-rose-500',
    accent: 'text-rose-600 dark:text-rose-300',
  },
  diverted: {
    label: 'Diverted',
    badge: 'bg-orange-100 text-orange-800 ring-orange-200 dark:bg-orange-900/40 dark:text-orange-200 dark:ring-orange-800',
    dot: 'bg-orange-500',
    accent: 'text-orange-600 dark:text-orange-300',
  },
  unknown: {
    label: 'Unknown',
    badge: 'bg-stone-100 text-stone-700 ring-stone-200 dark:bg-stone-800/80 dark:text-stone-200 dark:ring-stone-700',
    dot: 'bg-stone-400',
    accent: 'text-stone-600 dark:text-stone-300',
  },
};

export function statusMeta(status: FlightStatusKey): StatusMeta {
  return STATUS_META[status] ?? STATUS_META.unknown;
}

export function statusFromProgressLabel(label: string): StatusMeta {
  switch (label) {
    case 'Landed':
      return STATUS_META.landed;
    case 'En Route':
      return STATUS_META.enroute;
    case 'Landing Soon':
      return STATUS_META.landing;
    case 'Delayed':
      return STATUS_META.delayed;
    case 'Boarding':
      return STATUS_META.boarding;
    case 'Cancelled':
      return STATUS_META.cancelled;
    case 'Diverted':
      return STATUS_META.diverted;
    default:
      return STATUS_META.scheduled;
  }
}
