import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Globe2, Search } from 'lucide-react';
import { AIRPORTS } from '@/lib/airports';
import { useI18n } from '@/hooks/useI18n';
import {
  deviceTimeZone,
  formatOffsetLabel,
  getZoneOffsetMinutes,
  isSupportedTimeZone,
  zoneAbbreviation,
} from '@/lib/datetime';
import { cn } from '@/lib/cn';

interface ZoneOption {
  value: string;
  label: string;
  offset: string;
  abbreviation: string;
  search: string;
}

let cachedOptions: ZoneOption[] | null = null;

export function timeZoneOptions(): ZoneOption[] {
  if (cachedOptions) return cachedOptions;

  const zones = new Set<string>(['UTC', deviceTimeZone()]);
  for (const airport of AIRPORTS) zones.add(airport.timeZone);

  const supportedValuesOf = (
    Intl as unknown as { supportedValuesOf?: (key: string) => string[] }
  ).supportedValuesOf;
  if (typeof supportedValuesOf === 'function') {
    try {
      for (const zone of supportedValuesOf('timeZone')) zones.add(zone);
    } catch {
      /* ignore unsupported */
    }
  }

  const now = new Date();
  cachedOptions = Array.from(zones)
    .filter((zone) => isSupportedTimeZone(zone))
    .map((zone) => {
      const label = zone.split('/').pop()?.replaceAll('_', ' ') ?? zone;
      const offset = formatOffsetLabel(getZoneOffsetMinutes(now, zone));
      return {
        value: zone,
        label,
        offset,
        abbreviation: zoneAbbreviation(now, zone),
        search: `${label} ${zone} ${offset}`.toLowerCase(),
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label));

  return cachedOptions;
}

export function timeZoneLabel(zone: string): string {
  return zone.split('/').pop()?.replaceAll('_', ' ') ?? zone;
}

export function TimeZoneCombobox({
  value,
  onChange,
  id,
  className,
}: {
  value: string;
  onChange: (zone: string) => void;
  id?: string;
  className?: string;
}) {
  const { t } = useI18n();
  const generatedId = useId();
  const listId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const options = useMemo(() => timeZoneOptions(), []);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return options;
    return options.filter((option) => option.search.includes(needle));
  }, [options, query]);

  const selected = options.find((option) => option.value === value);
  const now = new Date();

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);

    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapperRef} className={cn('relative', className)}>
      <button
        id={id ?? generatedId}
        type="button"
        onClick={() => {
          if (!open) setQuery('');
          setOpen(!open);
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        className="flex h-12 w-full items-center gap-3 rounded-xl border border-sand-300 bg-white/80 px-3.5 text-start shadow-sm transition hover:border-slate-400 focus:border-ek-red focus:outline-none focus:ring-2 focus:ring-ek-red/20 dark:border-slate-700 dark:bg-white/5 dark:hover:border-slate-500 dark:focus:border-ek-gold dark:focus:ring-ek-gold/20"
      >
        <Globe2 className="h-4 w-4 shrink-0 text-slate-400" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">
            {selected?.label ?? timeZoneLabel(value)}
          </span>
          <span className="block truncate text-[10px] text-slate-500 dark:text-slate-400">
            {value} · {formatOffsetLabel(getZoneOffsetMinutes(now, value))} ·{' '}
            {zoneAbbreviation(now, value)}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-slate-400 transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>

      {open ? (
        <div className="absolute z-[60] mt-2 w-full overflow-hidden rounded-xl border border-sand-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-ink-900">
          <div className="border-b border-sand-200 p-2 dark:border-white/10">
            <div className="relative">
              <Search className="pointer-events-none absolute start-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('ui.searchZone')}
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-autocomplete="list"
                className="h-9 w-full rounded-lg border border-sand-200 bg-sand-50 ps-8 pe-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-ek-red focus:outline-none dark:border-slate-700 dark:bg-white/5 dark:text-white dark:focus:border-ek-gold"
              />
            </div>
          </div>
          <ul id={listId} role="listbox" className="max-h-64 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                {t('ui.noZoneMatch', { query })}
              </li>
            ) : (
              filtered.map((option) => {
                const isActive = option.value === value;
                return (
                  <li key={option.value} role="option" aria-selected={isActive}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(option.value);
                        setOpen(false);
                      }}
                      className={cn(
                        'flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start transition',
                        isActive
                          ? 'bg-ek-red/10 text-ek-red dark:bg-ek-gold/10 dark:text-ek-gold'
                          : 'text-slate-700 hover:bg-sand-100 dark:text-slate-200 dark:hover:bg-white/5',
                      )}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold">
                          {option.label}
                        </span>
                        <span className="block truncate text-[10px] text-slate-400">
                          {option.value}
                        </span>
                      </span>
                      <span className="shrink-0 text-[10px] font-medium text-slate-400">
                        {option.abbreviation} · {option.offset}
                      </span>
                      {isActive ? <Check className="h-3.5 w-3.5 shrink-0" /> : null}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
          <div className="border-t border-sand-200 px-3 py-2 text-[10px] text-slate-400 dark:border-white/10">
            {t('ui.zonesCount', { count: filtered.length })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
