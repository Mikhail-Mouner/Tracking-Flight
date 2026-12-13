import type { Flight } from '@/types/flight';
import { formatDateShort, formatTime, zoneAbbreviation } from '@/lib/datetime';
import { cn } from '@/lib/cn';

export function TimesBreakdown({
  flight,
  className,
}: {
  flight: Flight;
  className?: string;
}) {
  const rows = [
    { key: 'departure', label: 'Departure', endpoint: flight.departure },
    { key: 'arrival', label: 'Arrival', endpoint: flight.arrival },
  ];

  return (
    <div
      className={cn(
        'overflow-x-auto rounded-xl border border-sand-200 dark:border-white/5',
        className,
      )}
    >
      <table className="w-full min-w-[30rem] border-collapse text-left text-sm">
        <caption className="sr-only">
          Scheduled, estimated, and actual times for {flight.number}
        </caption>
        <thead>
          <tr className="bg-sand-50/80 text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:bg-white/[0.04] dark:text-slate-400">
            <th scope="col" className="px-3 py-2.5 font-semibold">
              Point
            </th>
            <th scope="col" className="px-3 py-2.5 font-semibold">
              Scheduled
            </th>
            <th scope="col" className="px-3 py-2.5 font-semibold">
              Estimated
            </th>
            <th scope="col" className="px-3 py-2.5 font-semibold">
              Actual
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-sand-200 dark:divide-white/5">
          {rows.map((row) => {
            const zone = row.endpoint.airport.timeZone;
            const times = row.endpoint.times;
            return (
              <tr key={row.key}>
                <th scope="row" className="px-3 py-3 font-normal">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {row.label}
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                    {row.endpoint.airport.iata} ·{' '}
                    {formatDateShort(times.scheduledUtc, zone)}
                  </p>
                </th>
                <td className="px-3 py-3">
                  <span className="tnum font-semibold text-slate-900 dark:text-white">
                    {formatTime(times.scheduledUtc, zone)}
                  </span>
                  <span className="ml-1 text-[10px] text-slate-400">
                    {zoneAbbreviation(times.scheduledUtc, zone)}
                  </span>
                </td>
                <td className="px-3 py-3">
                  {times.estimatedUtc ? (
                    <>
                      <span className="tnum font-semibold text-slate-900 dark:text-white">
                        {formatTime(times.estimatedUtc, zone)}
                      </span>
                      <span className="ml-1 text-[10px] text-slate-400">
                        {zoneAbbreviation(times.estimatedUtc, zone)}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </td>
                <td className="px-3 py-3">
                  {times.actualUtc ? (
                    <>
                      <span className="tnum font-semibold text-slate-900 dark:text-white">
                        {formatTime(times.actualUtc, zone)}
                      </span>
                      <span className="ml-1 text-[10px] text-slate-400">
                        {zoneAbbreviation(times.actualUtc, zone)}
                      </span>
                    </>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
