import { CaretLeftIcon } from '@phosphor-icons/react';
import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { Hue } from './hue';

/** Side padding: 20px on a phone, 32px on a tablet, 48px on a desktop. */
const sides = 'px-5 md:px-8 desk:px-12';
const widths = { home: 'max-w-[68rem]', read: 'max-w-[40rem]' } as const;

/** The column everything sits in: wide for the two home pages, narrow for pages that are read. */
export function Sheet({ width = 'read', className = '', children }: { width?: keyof typeof widths; className?: string; children: ReactNode }) {
  return <div className={sides}><div className={`mx-auto ${widths[width]} ${className}`}>{children}</div></div>;
}

export function usePageTitle(title: string) {
  const { t } = useTranslation();
  useEffect(() => {
    document.title = `${title} · ${t('app')}`;
  }, [title, t]);
}

/** The way back, above a title. */
export const BackLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link to={to} className="-ml-1 inline-flex min-h-11 items-center gap-1 pr-2 font-semibold underline hover:decoration-2">
    <CaretLeftIcon size={18} weight="bold" aria-hidden />{children}
  </Link>
);

/**
 * One flat shape in the colour of the skill, cut by the top right corner of the page. Decoration only.
 * It is as tall as the back link and the line below it, so it never lies under the title.
 */
export const Accent = ({ hue }: { hue?: Hue }) => (
  <span aria-hidden data-hue={hue} className="keyline pointer-events-none absolute -top-px -right-px block size-[60px] rounded-bl-full bg-hue desk:size-[160px]" />
);

/** A page that is read: back link, title, then the content in one narrow column. */
export function Page({ title, lead, hue, back = true, children }: { title: string; lead?: ReactNode; hue?: Hue; back?: boolean; children: ReactNode }) {
  const { t } = useTranslation();
  usePageTitle(title);
  return (
    <div className="relative overflow-x-clip pb-24">
      {hue && <Accent hue={hue} />}
      <Sheet>
        <div className="min-h-11">{back && <BackLink to="/">{t('line.title')}</BackLink>}</div>
        <h1 className="mt-6 font-display md:mt-8">{title}</h1>
        {lead && <p className="mt-2 text-muted">{lead}</p>}
        <div className="mt-8">{children}</div>
      </Sheet>
    </div>
  );
}
