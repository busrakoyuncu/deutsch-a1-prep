import { CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { Sitting } from '@/core/mock';
import { useLanguage } from '@/i18n';
import { ShareBar } from '@/ui/Bar';

/** One mock exam as a row on the home page: its name, how it stands, and its latest result as a short bar. */
export function MockRow({ id, name, open, sitting }: { id: string; name: string; /** It was begun and is not finished. */ open: boolean; /** The latest time it was sat to the end. */ sitting?: Sitting }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const result = sitting?.result;
  return (
    <Link to={`/mock/${id}`} className="row no-underline">
      <span className="min-w-0 flex-1">
        <span className="block leading-snug font-semibold">{name}</span>
        {open
          ? <span className="block text-sm text-muted">{t('mock.open')}</span>
          : result && <span className="block text-sm text-muted tabular-nums">{t('common.pointsOf', { points: number(result.reported), max: result.reportedTotal })}</span>}
      </span>
      {result && result.reported > 0 && <ShareBar share={result.reported / result.reportedTotal} className="h-1.5 w-8 shrink-0 min-[22.5rem]:w-12 md:w-20 two:w-12" />}
      <CaretRightIcon size={16} weight="bold" className="shrink-0 text-muted" aria-hidden />
    </Link>
  );
}
