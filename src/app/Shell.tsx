import { BookOpenIcon, GearIcon } from '@phosphor-icons/react';
import { Suspense, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { Sheet } from '@/ui/Page';

/** The three tabs as one switch: the current one is a white pill on the grey track. */
const tabLook = 'inline-flex min-h-10 flex-auto items-center justify-center rounded-full px-2 text-center text-sm leading-tight font-semibold min-[24rem]:whitespace-nowrap min-[26rem]:px-3 text-muted no-underline transition-colors hover:text-ink aria-[current]:bg-raised aria-[current]:text-ink aria-[current]:shadow-[0_1px_2px_rgb(0_0_0/0.12)] md:px-5 md:text-aside';
const extraLook = 'inline-flex size-11 items-center justify-center gap-2 rounded-full press text-aside font-semibold text-muted no-underline hover:bg-surface hover:text-ink aria-[current]:bg-surface aria-[current]:text-ink md:w-auto md:px-4';

const extras = [
  { to: '/guide', name: 'nav.guide', Icon: BookOpenIcon },
  { to: '/settings', name: 'nav.settings', Icon: GearIcon },
] as const;

export function Shell() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  // The app opens on Learn A1, so that tab is the current one at the bare address too.
  const inLearn = pathname === '/' || pathname === '/learn-a1' ? 'page' : pathname.startsWith('/learn-a1/') ? 'true' : undefined;
  // The pages of the parts belong to the exam tab.
  const inExam = pathname === '/exam' ? 'page' : pathname.startsWith('/part/') ? 'true' : undefined;

  return (
    <>
      <header className="pt-[env(safe-area-inset-top)]">
        <Sheet width="home" className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3 md:py-5">
          <Link to="/" lang="de" className="inline-flex min-h-11 items-center font-display text-[1.375rem] leading-none font-bold tracking-[-0.04em] text-ink no-underline">{t('app')}</Link>
          <nav aria-label={t('nav.label')} className="order-last flex w-full rounded-full bg-surface p-1 md:order-none md:w-auto">
            <Link to="/learn-a1" aria-current={inLearn} className={`${tabLook} whitespace-nowrap`}>{t('nav.topics')}</Link>
            <Link to="/exam" aria-current={inExam} className={`${tabLook} whitespace-nowrap`}>{t('nav.exam')}</Link>
            <NavLink to="/lid" lang="de" className={tabLook}>{t('nav.lid')}</NavLink>
          </nav>
          <nav aria-label={t('nav.more')} className="-mr-2 ml-auto flex md:mr-0 md:gap-1">
            {extras.map(({ to, name, Icon }) => (
              <NavLink key={to} to={to} className={extraLook}><Icon size={20} aria-hidden /><span className="sr-only md:not-sr-only">{t(name)}</span></NavLink>
            ))}
          </nav>
        </Sheet>
      </header>
      <main className="pt-2 md:pt-4">
        {/* The header stays while a page is on its way. */}
        <Suspense fallback={null}><Outlet /></Suspense>
      </main>
    </>
  );
}
