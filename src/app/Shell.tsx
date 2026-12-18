import { BookOpenIcon, GearIcon } from '@phosphor-icons/react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { Sheet } from '@/ui/Page';

/** Text tabs. The current one has a 3px ink line below it, the others are muted. */
const tabLook = 'inline-flex min-h-11 items-center border-b-[3px] border-transparent pt-[3px] font-semibold text-muted hover:text-ink aria-[current]:border-ink aria-[current]:text-ink';
const extraLook = 'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 press px-2 text-muted hover:text-ink aria-[current]:text-ink aria-[current]:underline';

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
  // The stations belong to the exam tab.
  const inExam = pathname === '/' ? 'page' : pathname.startsWith('/station/') ? 'true' : undefined;

  return (
    <>
      <header className="pt-[env(safe-area-inset-top)]">
        <Sheet width="home" className="flex min-h-14 flex-wrap items-center gap-x-8">
          <p lang="de" className="text-lg font-semibold">{t('app')}</p>
          <nav aria-label={t('nav.label')} className="order-last flex w-full gap-6 md:order-none md:w-auto">
            <Link to="/" aria-current={inExam} className={tabLook}>{t('nav.exam')}</Link>
            <NavLink to="/lid" lang="de" className={tabLook}>{t('nav.lid')}</NavLink>
          </nav>
          <nav aria-label={t('nav.more')} className="-mr-2 ml-auto flex md:gap-2">
            {extras.map(({ to, key, Icon }) => (
              <NavLink key={to} to={to} className={extraLook}><Icon size={22} aria-hidden /><span className="sr-only md:not-sr-only">{t(`nav.${key}`)}</span></NavLink>
            ))}
          </nav>
        </Sheet>
      </header>
      <main className="pt-6 md:pt-10">
        <Outlet />
      </main>
    </>
  );
}
