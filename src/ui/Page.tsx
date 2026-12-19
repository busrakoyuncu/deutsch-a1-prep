import { CaretLeftIcon } from '@phosphor-icons/react';
import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

/** Side padding: 16px on a phone, 32px on a tablet, 48px on a desktop. */
const sides = 'px-4 md:px-8 desk:px-12';
export const widths = { home: 'max-w-[70rem]', read: 'max-w-[42rem]' } as const;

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
  <Link to={to} className="chip -ml-1 pl-3">
    <CaretLeftIcon size={16} weight="bold" aria-hidden />{children}
  </Link>
);

/** A page that is read: back link, title, then the content in one narrow column of fields. */
export function Page({ title, lead, back = true, children }: { title: string; lead?: ReactNode; back?: boolean; children: ReactNode }) {
  const { t } = useTranslation();
  usePageTitle(title);
  return (
    <Sheet className="pb-24">
      {back && <BackLink to="/">{t('common.overview')}</BackLink>}
      <h1 className={back ? 'mt-6 md:mt-8' : 'mt-2'}>{title}</h1>
      {lead && <p className="mt-3 text-muted">{lead}</p>}
      <div className="mt-8">{children}</div>
    </Sheet>
  );
}
