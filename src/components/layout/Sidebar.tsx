import { NavLink, Link } from 'react-router-dom';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { NAV_ITEMS } from '@/components/layout/nav';
import { Logo } from '@/components/layout/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { useFlights, useSettings } from '@/hooks/useStore';
import { useNow } from '@/hooks/useNow';
import { flightProgress, routeLabel } from '@/lib/datetime';
import { cn } from '@/lib/cn';

function ActiveFlightCard() {
  const { activeFlight } = useFlights();
  const now = useNow(60_000);
  if (!activeFlight) return null;

  const progress = flightProgress(activeFlight, now);
  const tone =
    progress.phase === 'post'
      ? 'bg-emerald-500'
      : progress.label === 'Delayed'
        ? 'bg-amber-500'
        : 'bg-gradient-to-r from-ek-red to-ek-gold';

  return (
    <Link
      to="/track"
      className="group block rounded-xl border border-sand-200 bg-white/80 p-3 transition hover:border-ek-red/40 hover:shadow-md dark:border-white/10 dark:bg-white/[0.04] dark:hover:border-ek-gold/40"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
          On the board
        </span>
        <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-ek-red dark:group-hover:text-ek-gold" />
      </div>
      <div className="mt-1.5 flex items-baseline gap-2">
        <span className="text-sm font-extrabold text-slate-900 dark:text-white">
          {activeFlight.number}
        </span>
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          {routeLabel(activeFlight)}
        </span>
      </div>
      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
        <span>{progress.label}</span>
        <span className="tnum">{progress.percent}%</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sand-200 dark:bg-white/10">
        <div
          className={cn('h-full rounded-full transition-all', tone)}
          style={{ width: `${progress.percent}%` }}
        />
      </div>
    </Link>
  );
}

export function Sidebar() {
  const { settings } = useSettings();

  return (
    <aside className="fixed inset-y-0 left-0 z-50 hidden w-64 flex-col border-r border-sand-200/80 bg-white/70 px-4 py-5 backdrop-blur-xl dark:border-white/5 dark:bg-ink-900/60 lg:flex">
      <Link to="/" aria-label="Flight Deck home">
        <Logo />
      </Link>

      <nav className="mt-7 space-y-1" aria-label="Primary">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
                isActive
                  ? 'bg-ek-red/10 text-ek-red dark:bg-ek-gold/10 dark:text-ek-gold'
                  : 'text-slate-600 hover:bg-sand-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/5 dark:hover:text-white',
              )
            }
          >
            <item.icon className="h-4.5 w-4.5" />
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto space-y-3 pt-5">
        <ActiveFlightCard />

        <div className="flex items-center justify-between rounded-xl border border-sand-200 bg-sand-50/70 px-3 py-2.5 dark:border-white/5 dark:bg-white/[0.03]">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            Appearance
          </span>
          <ThemeToggle />
        </div>

        <div className="flex items-start gap-2 rounded-xl bg-ek-gold/10 p-3 text-[11px] leading-relaxed text-[#7a5f1c] dark:bg-ek-gold/10 dark:text-ek-gold-soft">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <p>
            {settings.demoMode
              ? 'Demo mode is on. Add an API key in Settings for live AeroDataBox data.'
              : 'Live lookups use AeroDataBox. Demo fallback keeps things working.'}
          </p>
        </div>
      </div>
    </aside>
  );
}
