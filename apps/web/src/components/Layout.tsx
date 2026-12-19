import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router';

import { Icon, type IconName } from './icons';

const TABS: { to: string; icon: IconName; label: 'home' | 'story' | 'photos' | 'settings' }[] = [
  { to: '/', icon: 'home', label: 'home' },
  { to: '/story', icon: 'story', label: 'story' },
  { to: '/photos', icon: 'photos', label: 'photos' },
  { to: '/settings', icon: 'settings', label: 'settings' },
];

/** The signed-in screens: content above a soft tab bar with a highlighted active tab. */
export function Layout() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <main className="flex-1 px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-28">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-white/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
        <ul className="mx-auto flex max-w-xl justify-around px-2 py-2">
          {TABS.map((tab) => (
            <li key={tab.to}>
              <NavLink
                to={tab.to}
                end={tab.to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 rounded-2xl px-4 py-1.5 text-xs font-semibold transition-colors ${
                    isActive ? 'bg-tint text-accent' : 'text-muted'
                  }`
                }
              >
                <Icon name={tab.icon} />
                {t(`web.nav.${tab.label}`)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
