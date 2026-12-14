import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { exerciseById } from '@/content/loader';
import type { Progress } from '@/db/progress';
import { useSuggestion } from '@/features/start/useSuggestion';
import { useLanguage } from '@/i18n';
import { Button, buttonClass } from '@/ui/Button';
import type { Session } from './session';
import { solutionOf } from './solution';
import { useStartSession } from './store';

export function Summary({ session, progress }: { session: Session; progress: Progress }) {
  const { t } = useTranslation();
  const { pick, number } = useLanguage();
  const { startItems, startParts } = useStartSession();
  const [step] = useSuggestion(progress);
  const points = session.results.reduce((sum, result) => sum + result.points, 0);
  const max = session.results.reduce((sum, result) => sum + result.maxPoints, 0);

  const mistakes = session.results
    .filter((result) => result.points < result.maxPoints)
    .flatMap((result) => exerciseById(result.exerciseId) ?? [])
    // A message is rarely worth full points. Writing the same one again at once teaches little.
    .filter((exercise) => exercise.type !== 'message');

  return (
    <main className="mx-auto max-w-[44rem] px-4 pt-10 pb-16 sm:px-8 sm:pt-16">
      <h1>{t('summary.title')}</h1>
      <p className="mt-2 text-xl tabular-nums">{points === max ? t('summary.allRight') : t('common.pointsOf', { points: number(points), max })}</p>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        {mistakes.length > 0 && <Button look="primary" onClick={() => startItems(mistakes.map((item) => item.id))}>{t('summary.retry')}</Button>}
        {step && (
          <Button look={mistakes.length > 0 ? 'secondary' : 'primary'} onClick={() => startParts([step.part], progress)}>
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
