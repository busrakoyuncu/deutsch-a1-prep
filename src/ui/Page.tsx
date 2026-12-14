import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

export function usePageTitle(title: string) {
  const { t } = useTranslation();
  useEffect(() => {
    document.title = `${title} · ${t('app')}`;
  }, [title, t]);
}

export function Page({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) {
  usePageTitle(title);
  return (
    <div className="mx-auto max-w-[44rem]">
      <h1>{title}</h1>
      {lead && <p className="mt-2 max-w-[60ch] text-muted">{lead}</p>}
      <div className="mt-8">{children}</div>
    </div>
  );
}
