import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { exerciseById } from '@/content/loader';
import type { ExamPart } from '@/content/schema';
import type { Progress } from '@/db/progress';
import { useSuggestion } from '@/features/start/useSuggestion';
import { useLanguage } from '@/i18n';
import { Button, buttonClass } from '@/ui/Button';
import { PartBadge } from '@/ui/PartBadge';
import type { Session } from './session';
import { solutionOf } from './solution';
import { useStartSession } from './store';

/** Points per part, after a level check. */
function Parts({ results }: { results: Session['results'] }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const parts = new Map<ExamPart, { points: number; max: number }>();
  for (const { exerciseId, points, maxPoints } of results) {
    const part = exerciseById(exerciseId)?.examPart;
    if (!part) continue;
    const { points: before, max } = parts.get(part) ?? { points: 0, max: 0 };
    parts.set(part, { points: before + points, max: max + maxPoints });
  }
  return (
    <section className="mt-8">
      <h2 className="sr-only">{t('check.parts')}</h2>
      <ul className="divide-y divide-line border-y border-line">
        {[...parts].map(([part, { points, max }]) => (
          <li key={part} className="flex min-h-12 items-center gap-3 py-2.5">
            <PartBadge part={part} />
            <span className="min-w-0 flex-1">{t(`parts.${part}.name`)}</span>
            <span className="tabular-nums">{t('common.partly', { points: number(points), max })}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 max-w-[60ch] text-muted">{t('check.leftOut')}</p>
    </section>
  );
}

export function Summary({ session, progress }: { session: Session; progress: Progress }) {
  const { t } = useTranslation();
  const { pick, number } = useLanguage();
  const { startItems, startParts } = useStartSession();
  const [step] = useSuggestion(progress);
  const check = session.mode === 'check';
  const points = session.results.reduce((sum, result) => sum + result.points, 0);
  const max = session.results.reduce((sum, result) => sum + result.maxPoints, 0);

  const mistakes = session.results
    .filter((result) => result.points < result.maxPoints)
    .flatMap((result) => exerciseById(result.exerciseId) ?? [])
    // A message is rarely worth full points. Writing the same one again at once teaches little.
    .filter((exercise) => exercise.type !== 'message');

  return (
    <main className="mx-auto max-w-[44rem] px-4 pt-10 pb-16 sm:px-8 sm:pt-16">
      <h1>{t(check ? 'check.done' : 'summary.title')}</h1>
      <p className="mt-2 text-xl tabular-nums">{points === max ? t('summary.allRight') : t(check ? 'common.partly' : 'common.pointsOf', { points: number(points), max })}</p>
      {check && <Parts results={session.results} />}

      <div className="mt-8 flex flex-wrap items-center gap-3">
        {check && <Link to="/progress" className={buttonClass('primary')}>{t('check.toProgress')}</Link>}
        {mistakes.length > 0 && <Button look={check ? 'secondary' : 'primary'} onClick={() => startItems(mistakes.map((item) => item.id))}>{t('summary.retry')}</Button>}
        {step && (
          <Button look={check || mistakes.length > 0 ? 'secondary' : 'primary'} onClick={() => startParts([step.part], progress)}>
            {t('summary.more')}: {t(`parts.${step.part}.name`)}
          </Button>
        )}
        <Link to="/" className={buttonClass('quiet')}>{t('summary.home')}</Link>
      </div>

      {mistakes.length > 0 && (
        <section className="mt-12">
          <h2>{t('summary.mistakes')}</h2>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {mistakes.map((exercise) => {
              const { german, note } = solutionOf(exercise);
              return (
                <li key={exercise.id} className="py-3.5">
                  <p lang="de" className="font-semibold whitespace-pre-line">{german}</p>
                  {note && <p className="text-muted">{pick(note)}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
