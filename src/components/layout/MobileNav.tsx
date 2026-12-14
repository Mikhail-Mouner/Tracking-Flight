import { NavLink } from 'react-router-dom';
import { motion } from 'motion/react';
import { NAV_ITEMS, navShortLabel } from '@/components/layout/nav';
import { useI18n } from '@/hooks/useI18n';
import { cn } from '@/lib/cn';

export function MobileNav() {
  const { t } = useI18n();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-sand-200/80 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/10 dark:bg-ink-900/95 lg:hidden"
      aria-label={t('app.primaryNav')}
    >
      <div className="mx-auto grid max-w-md grid-cols-5">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'relative flex flex-col items-center gap-1 py-2.5 text-[10px] font-semibold transition',
                isActive
                  ? 'text-ek-red dark:text-ek-gold'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white',
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive ? (
                  <motion.span
                    layoutId="mobile-active"
                    className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-ek-red dark:bg-ek-gold"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                ) : null}
                <item.icon className="h-5 w-5" />
                {navShortLabel(item)}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
