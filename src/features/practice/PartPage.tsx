import { CaretLeftIcon, CaretRightIcon, CheckIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useParams } from 'react-router';
import { useBlueprint } from '@/content/exam';
import { availableParts, practiceItems } from '@/content/loader';
import { drillRules, topics, type ExamPart, type Exercise } from '@/content/schema';
import { partPointsOf } from '@/core/scoring';
import { rounds } from '@/core/suggest';
import { useProgress, type Progress } from '@/db/progress';
import { buildItems } from '@/features/session/session';
import { useStartSession } from '@/features/session/store';
import { useLanguage } from '@/i18n';
import { Button } from '@/ui/Button';
import { PartBadge } from '@/ui/PartBadge';
import { usePageTitle } from '@/ui/Page';

const rowLook = '-mx-3 flex min-h-12 w-[calc(100%+1.5rem)] items-center gap-4 press-row rounded-lg px-3 py-3 text-left hover:bg-line/60';

export function BackToPractice() {
  const { t } = useTranslation();
  return (
    <Link to="/practice" className="-ml-2 mb-4 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-muted hover:text-ink">
      <CaretLeftIcon size={18} aria-hidden />{t('practice.title')}
    </Link>
  );
}

export function PartHeader({ part }: { part: ExamPart }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const points = partPointsOf(useBlueprint(), part);
  usePageTitle(t(`parts.${part}.name`));
  return (
    <>
      <div className="flex items-center gap-3">
        <PartBadge part={part} />
        <h1>{t(`parts.${part}.name`)}</h1>
      </div>
      <p className="mt-2 text-muted"><span lang="de">{t(`parts.${part}.de`)}</span>{points > 0 && ` · ${t('common.points', { points: number(points) })}`}</p>
      <p className="mt-4 max-w-[60ch] text-lg">{t(`parts.${part}.what`)}</p>
    </>
  );
}

/** Single exercises for writing, rules for grammar, topics for vocabulary. Reading tasks are too small to list. */
function Picker({ part, progress }: { part: ExamPart; progress: Progress }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const { startItems } = useStartSession();
  const items = practiceItems(part);

  const startFrom = (pool: Exercise[]) => startItems(buildItems({ steps: [{ part }], itemsOf: () => pool, ...progress, now: Date.now() }));
  const row = (key: string, label: ReactNode, detail: ReactNode, onClick: () => void) => (
    <li key={key}>
      <button type="button" onClick={onClick} className={rowLook}>
        <span className="min-w-0 flex-1">{label}</span>
        <span className="shrink-0 text-[0.95rem] text-muted tabular-nums">{detail}</span>
        <CaretRightIcon size={18} aria-hidden className="shrink-0 text-muted" />
      </button>
    </li>
  );

  const rows = (() => {
    if (part === 'S1' || part === 'S2') {
      return items.map((item) => {
        const last = progress.attempts.filter((attempt) => attempt.exerciseId === item.id).sort((a, b) => b.at - a.at)[0];
        const detail = last && (
          <span className="inline-flex items-center gap-1.5"><CheckIcon size={16} weight="bold" aria-hidden />{t('practice.doneBest', { points: number(last.points), max: last.maxPoints })}</span>
        );
        return row(item.id, <span lang="de" className="font-semibold">{'title' in item ? item.title : item.id}</span>, detail, () => startItems([item.id]));
      });
    }
    if (part === 'grammar') {
      return drillRules.map((rule) => {
        const pool = items.filter((item) => 'rule' in item && item.rule === rule);
        const label = <><span className="block font-semibold">{t(`rules.${rule}.name`)}</span><span className="block text-[0.95rem] text-muted">{t(`rules.${rule}.why`)}</span></>;
        return row(rule, label, <span className="hidden sm:inline">{t('practice.items', { count: pool.length })}</span>, () => startFrom(pool));
      });
    }
    if (part === 'vocab') {
      return topics.map((topic) => {
        const pool = items.filter((item) => item.topic === topic);
        return row(topic, <span className="font-semibold">{t(`topics.${topic}`)}</span>, t('practice.words', { count: pool.length }), () => startFrom(pool));
      });
    }
    return [];
  })();

  if (rows.length === 0) return null;
  return (
    <section className="mt-12">
      <h2 className="mb-1">{t('practice.choose')}</h2>
      <ul className="divide-y divide-line border-y border-line">{rows}</ul>
    </section>
  );
}

export function PartPage() {
  const { t } = useTranslation();
  const { part } = useParams();
  const known = availableParts.find((available) => available === part);
  const progress = useProgress();
  const { startParts } = useStartSession();
  if (!known) return <Navigate to="/practice" replace />;

  return (
    <div className="mx-auto max-w-[44rem]">
      <BackToPractice />
      <PartHeader part={known} />
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button look="primary" onClick={() => progress && startParts([known], progress)}>{t('practice.round')}</Button>
        <span className="text-muted">{t('common.minutes', { count: rounds[known]?.minutes })}</span>
      </div>
      <p className="mt-8 max-w-[60ch] border-t border-line pt-5"><strong>{t('practice.tip')}:</strong> {t(`tips.${known}`)}</p>
      {progress && <Picker part={known} progress={progress} />}
    </div>
  );
}
