import type { LucideIcon } from 'lucide-react';
import {
  History,
  LayoutDashboard,
  PlaneTakeoff,
  Settings,
  Users,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  end?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, end: true },
  { to: '/track', label: 'Track a flight', shortLabel: 'Track', icon: PlaneTakeoff },
  { to: '/history', label: 'Flight history', shortLabel: 'History', icon: History },
  { to: '/crew-view', label: 'Crew view', shortLabel: 'Crew', icon: Users },
  { to: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

export function navTitleForPath(pathname: string): string {
  const match = NAV_ITEMS.find((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to),
  );
  return match?.label ?? 'Flight Deck';
}
