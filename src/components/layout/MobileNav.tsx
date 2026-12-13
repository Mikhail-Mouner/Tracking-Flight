import { NavLink } from 'react-router-dom';
import { NAV_ITEMS } from '@/components/layout/nav';
import { cn } from '@/lib/cn';

export function MobileNav() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-sand-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/10 dark:bg-ink-900/95 lg:hidden"
      aria-label="Primary"
    >
      <div className="mx-auto grid max-w-md grid-cols-5">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold transition',
                isActive
                  ? 'text-ek-red dark:text-ek-gold'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white',
              )
            }
          >
            <item.icon className="h-5 w-5" />
            {item.shortLabel}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
