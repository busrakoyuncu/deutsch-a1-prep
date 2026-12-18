import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { exerciseById } from '@/content/loader';
import { drillRules } from '@/content/schema';
import type { VocabRating } from '@/core/types';
import { recordResult, useProgress, type Progress, type Result } from '@/db/progress';
import { Tip } from '@/features/trainers/Frame';
import { Trainer } from '@/features/trainers/Trainer';
import { hueOf } from '@/ui/hue';
import { Note } from '@/ui/Note';
import { usePageTitle } from '@/ui/Page';
import type { Session } from './session';
import { SessionFrame } from './SessionFrame';
import { stateOf } from '@/core/tiles';
import { answersOf, keyOf, sessionStore } from './store';
import { Summary } from './Summary';

function Runner({ session, progress }: { session: Session; progress: Progress }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(session.results.length);
  const [saveFailed, setSaveFailed] = useState(false);
  const startedAt = useRef(0);
  const total = session.items.length;
  const exercise = exerciseById(session.items[index] ?? '');
  usePageTitle(exercise ? t(`parts.${exercise.examPart}.name`) : t('summary.title'));

  // Read once when the word appears, so that rating it does not change the question.
  const [ratings] = useState(() => {
    const latest = new Map<string, VocabRating>();
    for (const review of [...progress.reviews].sort((a, b) => a.at - b.at)) latest.set(review.exerciseId, review.rating);
    return latest;
  });

  useEffect(() => {
    startedAt.current = Date.now();
    window.scrollTo(0, 0);
  }, [index]);

  if (index >= total) return <Summary session={session} progress={progress} />;
  // The content changed since this session was started.
  if (!exercise) return <Navigate to="/" replace />;

  const save = (result: Result) => {
    const { points, maxPoints } = result;
    sessionStore.set({ ...session, draft: null, results: [...session.results, { exerciseId: exercise.id, points, maxPoints }] });
    recordResult(exercise, result, Date.now() - startedAt.current, session.mode).catch(() => setSaveFailed(true));
  };

  const rule = drillRules.find((id) => keyOf(session) === `grammar:${id}`);
  const tip = index > 0 || session.mode === 'check' ? undefined : t(rule ? `rules.${rule}.why` : `tips.${exercise.examPart}`);

  return (
    <SessionFrame title={t(`parts.${exercise.examPart}.name`)} hue={hueOf(exercise.examPart)} closeTo="/" index={index} total={total} marks={answersOf(session).map(stateOf)}>
      {saveFailed && <div className="px-5 md:px-8"><div className="mx-auto mt-4 max-w-[40rem]"><Note tone="error" boxed>{t('common.saveFailed')}</Note></div></div>}
      <Tip value={tip}>
        <Trainer
          key={`${index}-${exercise.id}`}
          exercise={exercise}
          seed={`${session.id}${index}`}
          draft={session.draft}
          onDraft={(draft) => sessionStore.set({ ...session, draft })}
          onResult={save}
          next={{ label: t(index + 1 === total ? 'common.finish' : 'common.next'), go: () => setIndex(index + 1) }}
          lastRating={ratings.get(exercise.id)}
        />
      </Tip>
    </SessionFrame>
  );
}

export function SessionPage() {
  const session = sessionStore.use();
  const progress = useProgress();
  if (!session) return <Navigate to="/" replace />;
  if (!progress) return null;
  return <Runner key={session.id} session={session} progress={progress} />;
}
