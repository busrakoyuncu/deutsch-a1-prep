import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Hue } from './hue';

/** Every screen outside a round starts and ends on the same two lines. */
export const wide = 'mx-auto w-full max-w-[76rem] px-4 sm:px-8';

export function usePageTitle(title: string) {
  const { t } = useTranslation();
  useEffect(() => {
    document.title = `${title} · ${t('app')}`;
  }, [title, t]);
}

/** The coloured field at the top of a screen. */
export function Band({ hue, className = '', children }: { hue?: Hue; className?: string; children: ReactNode }) {
  return <div data-hue={hue} className={`bg-hue ${className}`}><div className={wide}>{children}</div></div>;
}

export function Page({ title, lead, hue, aside, children }: { title: string; lead?: ReactNode; hue?: Hue; aside?: ReactNode; children: ReactNode }) {
  usePageTitle(title);
  return (
    <>
      <Band hue={hue} className="pt-5 pb-6 lg:pt-8 lg:pb-9">
        <h1 className="lg:text-[2.25rem]">{title}</h1>
        {lead && <p className="mt-1 max-w-[60ch] lg:text-lg">{lead}</p>}
      </Band>
      <div className={`${wide} grid gap-x-16 gap-y-12 pt-8 pb-20 lg:grid-cols-[minmax(0,44rem)_1fr]`}>
        <div className="min-w-0">{children}</div>
        {aside && <aside className="min-w-0">{aside}</aside>}
      </div>
    </>
  );
}
