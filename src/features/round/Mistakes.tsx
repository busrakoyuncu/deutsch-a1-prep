import { useTranslation } from 'react-i18next';
import type { Exercise } from '@/content/schema';
import { useLanguage } from '@/i18n';
import { Card } from '@/ui/Card';
import { solutionOf } from './solution';

/** "To repeat": one row per exercise that lost points, with the right answer and why. */
export function Mistakes({ exercises }: { exercises: Exercise[] }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  if (exercises.length === 0) return null;
  return (
    <Card label={t('summary.mistakes')}>
      <ul className="grid gap-1.5">
        {exercises.map((exercise) => {
          const { german, note } = solutionOf(exercise);
          return (
            <li key={exercise.id} className="rounded-row bg-inset px-4 py-3">
              <p lang="de" className="text-lg leading-[1.4] font-semibold whitespace-pre-line">{german}</p>
              {note && <p className="mt-0.5 text-muted">{pick(note)}</p>}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
