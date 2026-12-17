import { BookOpenIcon, GearIcon } from '@phosphor-icons/react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink, Outlet, useLocation } from 'react-router';
import { wide } from '@/ui/Page';

const tabLook = 'flex min-h-11 flex-1 items-center justify-center press rounded-lg px-4 font-semibold hover:not-aria-[current=page]:bg-ink/10 aria-[current=page]:bg-ink aria-[current=page]:text-bg sm:flex-none';
const extraLook = 'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 press rounded-lg px-2 hover:bg-ink/10 aria-[current=page]:underline';

const extras = [
  { to: '/guide', key: 'guide', Icon: BookOpenIcon },
  { to: '/settings', key: 'settings', Icon: GearIcon },
] as const;

export function Shell() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <header className="bg-sky pt-[env(safe-area-inset-top)]">
        <div className={`${wide} flex flex-wrap items-center gap-x-6 pt-3`}>
          <p lang="de" className="text-lg font-bold">{t('app')}</p>
          <nav aria-label={t('nav.label')} className="order-last mt-2 flex w-full gap-1 sm:order-none sm:mt-0 sm:w-auto">
            <NavLink to="/" end className={tabLook}>{t('nav.exam')}</NavLink>
            <NavLink to="/lid" lang="de" className={tabLook}>
              <span aria-hidden className="sm:hidden">{t('nav.lidShort')}</span>
              <span className="sr-only sm:not-sr-only">{t('nav.lid')}</span>
            </NavLink>
          </nav>
          <nav aria-label={t('nav.more')} className="-mr-2 ml-auto flex">
            {extras.map(({ to, key, Icon }) => (
              <NavLink key={to} to={to} className={extraLook}><Icon size={22} aria-hidden /><span className="sr-only lg:not-sr-only">{t(`nav.${key}`)}</span></NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main><Outlet /></main>
    </>
  );
}
