import { CaretLeftIcon, CaretRightIcon, CheckIcon, PencilSimpleLineIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useParams } from 'react-router';
import { practiceItems } from '@/content/loader';
import { useProgress } from '@/db/progress';
import { useOpenRounds, useStartRound } from '@/features/session/store';
import { useLanguage } from '@/i18n';
import { hueOf } from '@/ui/hue';
import { Page } from '@/ui/Page';

export function BackToStart() {
  const { t } = useTranslation();
  return (
    <Link to="/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 underline hover:no-underline">
      <CaretLeftIcon size={18} aria-hidden />{t('summary.home')}
    </Link>
  );
}

/** All forms or all messages, with the last result of each. */
function Choose({ part }: { part: 'S1' | 'S2' }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const progress = useProgress();
  const open = useOpenRounds();
  const start = useStartRound(progress);
  const detail = (id: string) => {
    if (open.some(({ key }) => key === `${part}:${id}`)) return <><PencilSimpleLineIcon size={16} weight="bold" aria-hidden />{t('start.begun')}</>;
    const last = progress?.attempts.filter((attempt) => attempt.exerciseId === id).sort((a, b) => b.at - a.at)[0];
    return last && <><CheckIcon size={16} weight="bold" aria-hidden />{t('choose.last', { points: number(last.points), max: last.maxPoints })}</>;
  };
  return (
    <Page
      title={t(`choose.${part}`)}
      lead={t(`parts.${part}.what`)}
      hue={hueOf(part)}
      aside={<><h2>{t('choose.tip')}</h2><p className="mt-1">{t(`tips.${part}`)}</p></>}
    >
      <ul className="divide-y divide-line border-y border-line">
        {practiceItems(part).map((item) => (
          <li key={item.id}>
            <button type="button" onClick={() => start(`${part}:${item.id}`)} className="flex min-h-13 w-full items-center gap-4 press-row py-3 text-left hover:bg-line/60">
              <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4">
                <span lang="de" className="font-semibold">{'title' in item ? item.title : item.id}</span>
                <span className="inline-flex items-center gap-1.5 text-[0.95rem] text-muted tabular-nums">{detail(item.id)}</span>
              </span>
              <CaretRightIcon size={18} aria-hidden className="shrink-0 text-muted" />
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-6"><BackToStart /></p>
    </Page>
  );
}

export function ChoosePage() {
  const { part } = useParams();
  return part === 'S1' || part === 'S2' ? <Choose part={part} /> : <Navigate to="/" replace />;
}
