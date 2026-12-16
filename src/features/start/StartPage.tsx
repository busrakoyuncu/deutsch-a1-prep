import { ArrowRightIcon } from '@phosphor-icons/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useBlueprint } from '@/content/exam';
import { exerciseById } from '@/content/loader';
import type { ExamPart } from '@/content/schema';
import { partPointsOf } from '@/core/scoring';
import { useProgress, type Progress } from '@/db/progress';
import { isOpen } from '@/features/session/session';
import { sessionStore, useStartSession } from '@/features/session/store';
import { useLanguage } from '@/i18n';
import { Button } from '@/ui/Button';
import { usePageTitle } from '@/ui/Page';
import { PartBadge } from '@/ui/PartBadge';
import { useSuggestion } from './useSuggestion';

const times = [undefined, 5, 15, 30] as const;

function Reason({ part, progress }: { part: ExamPart; progress: Progress }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const blueprint = useBlueprint();
  if (part === 'grammar' || part === 'vocab') return t(`start.support.${part}`);
  const values = { points: number(partPointsOf(blueprint, part)), total: blueprint.rawTotal };
  return progress.attempts.some((attempt) => attempt.examPart === part) ? t('start.known', values) : t('start.new', values);
}

function Resume() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const session = sessionStore.use();
  const current = session && exerciseById(session.items[session.results.length] ?? '');
  if (!session || !current) return null;
  return (
    <>
      <div className="flex items-center gap-3">
        <PartBadge part={current.examPart} />
        <h1>{session.mode === 'check' ? t('check.title') : t(`parts.${current.examPart}.name`)}</h1>
      </div>
      <p className="mt-3 text-lg text-muted">{t('start.resume', { done: session.results.length, total: session.items.length })}</p>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button look="primary" className="px-7! text-lg" onClick={() => void navigate('/session')}>{t('start.continue')}<ArrowRightIcon size={20} weight="bold" aria-hidden /></Button>
        <Button onClick={() => sessionStore.set(null)}>{t('start.other')}</Button>
      </div>
    </>
  );
}

function Suggestion({ progress }: { progress: Progress }) {
  const { t } = useTranslation();
  const { startParts } = useStartSession();
  const [minutes, setMinutes] = useState<number>();
  const [skip, setSkip] = useState<ExamPart[]>([]);
  const steps = useSuggestion(progress, minutes, skip);
  const [first] = steps;
  if (!first) return null;

  return (
    <>
      <fieldset className="mb-10 border-b border-line pb-6 lg:mb-12">
        <legend className="float-left mb-3 w-full font-semibold">{t('start.time')}</legend>
        <div className="clear-both flex flex-wrap gap-2">
          {times.map((time) => (
            <label key={time ?? 'any'} className="flex min-h-11 items-center rounded-lg border border-edge bg-surface px-3 press sm:px-4 hover:border-ink has-checked:border-ink has-checked:bg-accent-soft has-checked:ring-1 has-checked:ring-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus">
              <input type="radio" name="time" className="sr-only" checked={minutes === time} onChange={() => { setMinutes(time); setSkip([]); }} />
              {time === undefined ? t('start.anyTime') : t('start.minutes', { count: time })}
            </label>
          ))}
        </div>
      </fieldset>

      <div aria-live="polite" className="min-h-36">
        {steps.length === 1 ? (
          <>
            <div className="flex items-center gap-3">
              <PartBadge part={first.part} />
              <h1>{t(`parts.${first.part}.name`)}</h1>
            </div>
            <p className="mt-3 max-w-[52ch] text-lg text-muted"><Reason part={first.part} progress={progress} /></p>
            <p className="mt-2">{t('common.minutes', { count: first.minutes })}</p>
          </>
        ) : (
          <>
            <h1>{t('start.several', { count: steps.length })}</h1>
            <ol className="mt-4 divide-y divide-line border-y border-line">
              {steps.map((step) => (
                <li key={step.part} className="flex items-center gap-3 py-3">
                  <PartBadge part={step.part} />
                  <span className="flex-1 font-semibold">{t(`parts.${step.part}.name`)}</span>
                  <span className="text-muted tabular-nums">{t('start.minutes', { count: step.minutes })}</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button look="primary" className="px-7! text-lg" onClick={() => startParts(steps.map((step) => step.part), progress)}>
          {t('start.begin')}<ArrowRightIcon size={20} weight="bold" aria-hidden />
        </Button>
        {/* Once every part has been skipped, the list starts again. */}
        <Button onClick={() => setSkip((skipped) => (skipped.includes(first.part) ? [first.part] : [...skipped, first.part]))}>{t('start.other')}</Button>
      </div>
    </>
  );
}

export function StartPage() {
  const { t } = useTranslation();
  usePageTitle(t('nav.start'));
  const session = sessionStore.use();
  const progress = useProgress();
  return (
    <div className="mx-auto max-w-[44rem] pt-4 lg:pt-10">
      {isOpen(session) ? <Resume /> : progress && <Suggestion progress={progress} />}
    </div>
  );
}
