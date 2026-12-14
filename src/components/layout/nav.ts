import type { LucideIcon } from 'lucide-react';
import {
  History,
  LayoutDashboard,
  PlaneTakeoff,
  Settings,
  Users,
} from 'lucide-react';
import { t } from '@/lib/i18n';

export interface NavItem {
  to: string;
  labelKey: string;
  shortLabelKey: string;
  icon: LucideIcon;
  end?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', labelKey: 'nav.dashboard', shortLabelKey: 'nav.dashboardShort', icon: LayoutDashboard, end: true },
  { to: '/track', labelKey: 'nav.track', shortLabelKey: 'nav.trackShort', icon: PlaneTakeoff },
  { to: '/history', labelKey: 'nav.history', shortLabelKey: 'nav.historyShort', icon: History },
  { to: '/crew-view', labelKey: 'nav.crew', shortLabelKey: 'nav.crewShort', icon: Users },
  { to: '/settings', labelKey: 'nav.settings', shortLabelKey: 'nav.settingsShort', icon: Settings },
];

export function navLabel(item: NavItem): string {
  return t(item.labelKey);
}

export function navShortLabel(item: NavItem): string {
  return t(item.shortLabelKey);
}

export function navTitleForPath(pathname: string): string {
  const match = NAV_ITEMS.find((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to),
  );
  return match ? t(match.labelKey) : t('shell.ekFlightDeck');
}
