import { XIcon } from '@phosphor-icons/react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';
import { exerciseById } from '@/content/loader';
import type { VocabRating } from '@/core/types';
import { recordResult, useProgress, type Progress, type Result } from '@/db/progress';
import { Trainer } from '@/features/trainers/Trainer';
import { Note } from '@/ui/Note';
import { usePageTitle } from '@/ui/Page';
import type { Session } from './session';
import { sessionStore } from './store';
import { Summary } from './Summary';

/** Stops on a line: done, current, still to come. */
function Stops({ done, total }: { done: number; total: number }) {
  return (
    <div aria-hidden className="flex items-center">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="flex items-center">
          {i > 0 && <span className={`h-0.5 w-2 sm:w-4 ${i <= done ? 'bg-ink' : 'bg-line'}`} />}
          <span className={`size-2.5 rounded-full border-2 sm:size-3 ${i < done ? 'border-ink bg-ink' : i === done ? 'border-ink bg-accent' : 'border-edge bg-surface'}`} />
        </span>
      ))}
    </div>
  );
}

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
    recordResult(exercise, result, Date.now() - startedAt.current).catch(() => setSaveFailed(true));
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-bg pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-[66rem] items-center gap-3 px-2 py-1.5 sm:px-6">
          <Link to="/" aria-label={t('common.close')} title={t('common.close')} className="inline-flex size-11 shrink-0 items-center justify-center press rounded-lg hover:bg-line">
            <XIcon size={22} aria-hidden />
          </Link>
          <h1 className="min-w-0 flex-1 text-base">{t(`parts.${exercise.examPart}.name`)}</h1>
          {total > 1 && (
            <>
              <span className="sr-only">{t('common.itemOf', { current: index + 1, total })}</span>
              {total <= 12 && <Stops done={index} total={total} />}
              <span aria-hidden className={`w-14 text-right text-muted tabular-nums ${total <= 12 ? 'hidden sm:block' : ''}`}>{index + 1} / {total}</span>
            </>
          )}
        </div>
      </header>
      <main className="flex flex-1 flex-col">
        {saveFailed && <div className="mx-auto mt-4 max-w-[44rem] px-4"><Note tone="wrong" boxed>{t('common.saveFailed')}</Note></div>}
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
      </main>
    </div>
  );
}

export function SessionPage() {
  const session = sessionStore.use();
  const progress = useProgress();
  if (!session) return <Navigate to="/" replace />;
  if (!progress) return null;
  return <Runner key={session.id} session={session} progress={progress} />;
}
