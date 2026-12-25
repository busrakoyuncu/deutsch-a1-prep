import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { exerciseById } from '@/content/loader';
import type { VocabRating } from '@/core/types';
import { recordResult, useProgress, type Progress, type Result } from '@/db/progress';
import { Tip } from '@/features/trainers/Frame';
import { Trainer } from '@/features/trainers/Trainer';
import { hueOf } from '@/ui/hue';
import { Note } from '@/ui/Note';
import { usePageTitle } from '@/ui/Page';
import type { Round } from './round';
import { RoundFrame } from './RoundFrame';
import { roundStore, shownIn } from './store';
import { Summary } from './Summary';

function Runner({ round, progress }: { round: Round; progress: Progress }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(round.results.length);
  const [saveFailed, setSaveFailed] = useState(false);
  const startedAt = useRef(0);
  const total = round.items.length;
  const id = round.items[index] ?? '';
  const exercise = shownIn(round, id);
  /** A form that came back with other details. */
  const changed = exercise !== exerciseById(id);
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

  if (index >= total) return <Summary round={round} progress={progress} />;
  // The content changed since this round was started.
  if (!exercise) return <Navigate to="/exam" replace />;

  // The same round may be open in a second tab. Only a tab that shows the round's next exercise moves the round on,
  // so no exercise is counted twice in it or left out. An answer given in the other tab still counts as practice.
  const here = round.results.length === index;
  const save = (result: Result) => {
    const { points, maxPoints } = result;
    if (here) roundStore.set({ ...round, draft: null, results: [...round.results, { exerciseId: exercise.id, points, maxPoints }] });
    recordResult(exercise, result, Date.now() - startedAt.current, round.mode, changed ? round.times?.[id] : undefined).catch(() => setSaveFailed(true));
  };

  // The tip belongs to what is on the screen: a drill brings the reason of its own rule.
  const rule = 'rule' in exercise ? exercise.rule : undefined;
  const tip = changed ? t('form.changed') : index > 0 || round.mode === 'check' ? undefined : t(rule ? `rules.${rule}.why` : `tips.${exercise.examPart}`);

  return (
    <RoundFrame title={t(`parts.${exercise.examPart}.name`)} hue={hueOf(exercise.examPart)} closeTo="/exam" index={index} total={total}>
      {saveFailed && <div className="px-4 md:px-8 desk:px-12"><div className="mx-auto mt-4 max-w-[42rem]"><Note tone="error" boxed>{t('common.saveFailed')}</Note></div></div>}
      <Tip value={tip}>
        <Trainer
          key={`${index}-${exercise.id}`}
          exercise={exercise}
          seed={`${round.id}${index}`}
          draft={round.draft}
          onDraft={(draft) => here && roundStore.set({ ...round, draft })}
          onResult={save}
          next={{ label: t(index + 1 === total ? 'common.finish' : 'common.next'), go: () => setIndex(Math.max(index + 1, round.results.length)) }}
          lastRating={ratings.get(exercise.id)}
        />
      </Tip>
    </RoundFrame>
  );
}

export function RoundPage() {
  const round = roundStore.use();
  const progress = useProgress();
  if (!round) return <Navigate to="/exam" replace />;
  if (!progress) return null;
  return <Runner key={round.id} round={round} progress={progress} />;
}
