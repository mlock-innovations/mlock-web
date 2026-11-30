'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { isTabActive } from '@/lib/shell-visibility';
import { cn } from '@/lib/utils';
import { NAV_ITEMS } from './nav-config';
import { NavTabIcon } from './NavTabIcon';

// The tab bar at the bottom of the phone screen: white, a thin line on top, filled green icon for the
// current tab and grey outline icons for the rest. It sits in the page flow (not floating over it), and
// leaves room for the phone's home-indicator area.
export function BottomTabBar() {
  const { t } = useTranslation();
  const pathname = usePathname();

  return (
    <nav
      data-testid="bottom-tab-bar"
      className="shrink-0 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="flex h-16">
        {NAV_ITEMS.map((item) => {
          const active = isTabActive(pathname, item.activePrefixes);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className="flex flex-1 flex-col items-center justify-center gap-[3px]"
            >
              <NavTabIcon item={item} active={active} size={24} className={active ? 'text-green-500' : 'text-slate-400'} />
              <span className={cn('text-[11px] font-semibold', active ? 'text-green-500' : 'text-slate-400')}>
                {t(`tabs.${item.labelKey}`)}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
