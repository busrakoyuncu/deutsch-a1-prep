import { CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useBlueprint } from '@/content/exam';
import { availableParts } from '@/content/loader';
import type { ExamPart } from '@/content/schema';
import { estimateScore, weakSpots, type ModuleEstimate, type ScoreEstimate } from '@/core/mastery';
import { useProgress } from '@/db/progress';
import { LevelCheck } from '@/features/session/LevelCheck';
import { useLanguage } from '@/i18n';
import { buttonClass } from '@/ui/Button';
import { Page } from '@/ui/Page';
import { PartBadge } from '@/ui/PartBadge';
import { RangeBar, RangeKey } from '@/ui/RangeBar';

const half = (value: number) => Math.round(value * 2) / 2;
const partFor = (tag: string): ExamPart => (tag.startsWith('form.') ? 'S1' : tag.startsWith('order.') ? 'grammar' : 'S2');

/** "7–11 of 15 points", or "15 of 15 points" when both ends are the same. */
function useRange() {
  const { t } = useTranslation();
  const { number } = useLanguage();
  return (low: number, high: number, max: number) => t('common.pointsOf', { points: half(low) === half(high) ? number(half(low)) : `${number(half(low))}–${number(half(high))}`, max: number(max) });
}

function Total({ estimate, pass }: { estimate: ScoreEstimate; pass: number }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const { low, high, outOf, total } = estimate;
  return (
    <section>
      <p className="max-w-[52ch] text-xl leading-snug font-semibold">{t('progress.range', { low: number(low), high: number(high), outOf: number(outOf) })}</p>
      <div className="mt-6">
        <RangeBar low={low} high={high} outOf={outOf} total={total} mark={pass} />
        <p aria-hidden className="relative mt-2.5 flex justify-between text-sm text-muted tabular-nums">
          <span>0</span>
          <span className="absolute -translate-x-1/2 font-semibold whitespace-nowrap text-ink" style={{ left: `${(pass / total) * 100}%` }}>{t('progress.passMark', { pass: number(pass) })}</span>
          <span>{total}</span>
        </p>
      </div>
      <ul aria-hidden className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[0.95rem] text-muted">
        <RangeKey look="sure">{t('progress.sure')}</RangeKey>
        <RangeKey look="possible">{t('progress.possible')}</RangeKey>
        {outOf < total && <RangeKey look="unknown">{t('progress.noEstimate')}</RangeKey>}
      </ul>
      <p className="mt-4 max-w-[60ch] text-muted">{t('progress.rangeNote', { pass: number(pass), total })}</p>
    </section>
  );
}

function Module({ module }: { module: ModuleEstimate }) {
  const { t } = useTranslation();
  const range = useRange();
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-4">
        <h2 lang="de">{module.name}</h2>
        {module.outOf > 0 && <p className="font-semibold tabular-nums">{range(module.low, module.high, module.outOf)}</p>}
      </div>
      <RangeBar low={module.low} high={module.high} outOf={module.outOf} total={module.points} />
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {module.parts.map(({ id, points, mastery }) => {
          const open = availableParts.includes(id) || id === 'P1';
          const status = mastery.enough ? range(mastery.low * points, mastery.high * points, points)
            : id === 'P1' ? t('progress.unscored')
            : !open ? t('progress.later')
            : mastery.answered > 0 ? t('progress.notEnough') : t('progress.unknown');
          const row = (
            <>
              <PartBadge part={id} />
              <span className="min-w-0 flex-1">{t(`parts.${id}.name`)}</span>
              <span className={`max-w-[52%] text-right tabular-nums ${mastery.enough ? '' : 'text-muted'}`}>{status}</span>
            </>
          );
          const look = '-mx-3 flex min-h-12 items-center gap-3 rounded-lg px-3 py-2.5';
          return (
            <li key={id}>
              {open ? <Link to={`/practice/${id}`} className={`${look} press-row hover:bg-line/60`}>{row}<CaretRightIcon size={18} aria-hidden className="shrink-0 text-muted" /></Link> : <div className={`${look} pr-[2.65rem]`}>{row}</div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ProgressPage() {
  const { t, i18n } = useTranslation();
  const blueprint = useBlueprint();
  const progress = useProgress();
  if (!progress) return <Page title={t('progress.title')}>{null}</Page>;

  const estimate = estimateScore(blueprint, progress.attempts);
  const weak = weakSpots(progress.attempts).filter(({ tag }) => i18n.exists(`tags.${tag}`));
  // Both providers require the same 36 raw points. At Goethe they are reported as 60 of 100.
  const pass = blueprint.conversion ? Math.ceil(blueprint.pass / blueprint.conversion.factor - 0.5) : blueprint.pass;
  const known = estimate.outOf > 0;

  return (
    <Page title={t('progress.title')}>
      <div className="grid gap-12">
        {known ? <Total estimate={estimate} pass={pass} /> : (
          <div className="grid gap-8">
            <p className="max-w-[60ch] text-lg">{t('progress.none')}</p>
            <LevelCheck progress={progress} look="primary" />
          </div>
        )}

        {weak.length > 0 && (
          <section>
            <h2 className="mb-1">{t('progress.weak')}</h2>
            <ul className="divide-y divide-line border-y border-line">
              {weak.map(({ tag, count }) => (
                <li key={tag} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                  <span className="min-w-0 flex-1">{i18n.t(`tags.${tag}` as 'tags.form.empty')} <span className="whitespace-nowrap text-muted">· {t('progress.times', { count })}</span></span>
                  <Link to={`/practice/${partFor(tag)}`} className={buttonClass()}>{t('progress.practise')}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {estimate.modules.map((module) => <Module key={module.id} module={module} />)}
        {estimate.modules.some(({ parts }) => parts.some(({ id, mastery }) => id === 'S2' && mastery.enough)) && <p className="-mt-6 text-muted">{t('progress.selfRated')}</p>}
        {known && <LevelCheck progress={progress} />}
      </div>
    </Page>
  );
}
