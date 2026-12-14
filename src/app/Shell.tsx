import { BankIcon, BookOpenIcon, ChartBarIcon, GearIcon, HouseIcon, PencilSimpleLineIcon, type Icon } from '@phosphor-icons/react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useLocation } from 'react-router';

const tabs = [
  { to: '/', key: 'start', Icon: HouseIcon },
  { to: '/practice', key: 'practice', Icon: PencilSimpleLineIcon },
  { to: '/lid', key: 'lid', Icon: BankIcon },
  { to: '/progress', key: 'progress', Icon: ChartBarIcon },
] as const;

const extras = [
  { to: '/guide', key: 'guide', Icon: BookOpenIcon },
  { to: '/settings', key: 'settings', Icon: GearIcon },
] as const;

function SideLink({ to, label, Icon }: { to: string; label: string; Icon: Icon }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `flex min-h-11 items-center gap-3 press rounded-lg px-3 py-2 ${isActive ? 'bg-accent font-semibold text-on-accent' : 'hover:bg-line'}`
      }
    >
      <Icon size={22} aria-hidden className="shrink-0" />
      {label}
    </NavLink>
  );
}

export function Shell() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="lg:grid lg:grid-cols-[15.5rem_1fr]">
      <aside className="sticky top-0 hidden h-dvh flex-col justify-between border-r border-line p-4 lg:flex">
        <div>
          <p className="mb-6 px-3 pt-2 text-lg font-bold" lang="de">{t('app')}</p>
          <nav aria-label={t('nav.label')} className="grid gap-1">
            {tabs.map(({ to, key, Icon }) => <SideLink key={to} to={to} label={t(`nav.${key}`)} Icon={Icon} />)}
          </nav>
        </div>
        <nav aria-label={`${t('nav.guide')}, ${t('nav.settings')}`} className="grid gap-1">
          {extras.map(({ to, key, Icon }) => <SideLink key={to} to={to} label={t(`nav.${key}`)} Icon={Icon} />)}
        </nav>
      </aside>

      <div className="min-w-0">
        <header className="flex items-center justify-between px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] lg:hidden">
          <p className="font-bold" lang="de">{t('app')}</p>
          <nav aria-label={`${t('nav.guide')}, ${t('nav.settings')}`} className="-mr-2 flex">
            {extras.map(({ to, key, Icon }) => (
              <NavLink key={to} to={to} aria-label={t(`nav.${key}`)} title={t(`nav.${key}`)} className="inline-flex size-11 items-center justify-center press rounded-lg hover:bg-line aria-[current=page]:bg-accent aria-[current=page]:text-on-accent">
                <Icon size={24} aria-hidden />
              </NavLink>
            ))}
          </nav>
        </header>
        <main className="px-4 pt-6 pb-32 sm:px-8 lg:px-12 lg:pt-16 lg:pb-16">
          <Outlet />
        </main>
      </div>

      <nav aria-label={t('nav.label')} className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {tabs.map(({ to, key, Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className="group flex min-h-16 flex-col items-center justify-center gap-0.5 px-1 text-xs text-muted aria-[current=page]:font-semibold aria-[current=page]:text-ink -outline-offset-4!">
            <span className="rounded-full px-4 py-0.5 press group-active:scale-[0.97] group-aria-[current=page]:bg-accent group-aria-[current=page]:text-on-accent">
              <Icon size={24} aria-hidden />
            </span>
            {key === 'lid' ? <><span aria-hidden>{t('nav.lidShort')}</span><span className="sr-only">{t('nav.lid')}</span></> : t(`nav.${key}`)}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
