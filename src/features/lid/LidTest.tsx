import { ArrowRightIcon } from '@phosphor-icons/react';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';
import { civicsById } from '@/content/civics';
import type { CivicsQuestion } from '@/content/schema';
import { civicsTest, isRight, verdictOf } from '@/core/civics';
import { recordCivics, useCivicsAttempts } from '@/db/progress';
import { RoundFrame } from '@/features/round/RoundFrame';
import { Frame } from '@/features/trainers/Frame';
import { ShareBar } from '@/ui/Bar';
import { Button } from '@/ui/Button';
import { takeFocus } from '@/ui/focus';
import { hereLink } from '@/ui/HereCard';
import { Note } from '@/ui/Note';
import { usePageTitle } from '@/ui/Page';
import { RoundEnd } from '@/ui/RoundEnd';
import { useKeys } from '@/ui/useKeys';
import { Mistakes } from './Mistakes';
import { Question } from './Question';
import { testStore, useStartCivics, type TestRun } from './store';

/** Up to this many open questions are named one by one at the end. More would be a wall of buttons, so then only the first one is. */
const MOST_NAMED = 8;

/** Changes the test as it is stored now, so a second tab can neither take an answer back nor bring a discarded test back. */
const change = (update: (run: TestRun) => Partial<TestRun>) => {
  testStore.update((run) => run && { ...run, ...update(run) });
};

/** Counts quietly while the test is on screen. Nothing shows the time: it only goes into the record of the answers. */
function useStopwatch(): void {
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') change(({ seconds }) => ({ seconds: seconds + 1 }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);
}

function Running({ run }: { run: TestRun }) {
  const { t } = useTranslation();
  useStopwatch();
  usePageTitle(t('lid.testTitle'));

  const total = run.items.length;
  const { position } = run;
  const question = civicsById(run.items[position] ?? '');
  const atEnd = position >= total;
  const open = run.items.flatMap((id, i) => (run.answers[id] === undefined ? [i] : []));
  const go = (to: number) => change(() => ({ position: to }));

  useEffect(() => { window.scrollTo(0, 0); }, [position]);
  useKeys(atEnd ? {} : { Enter: () => go(position + 1) });
  if (!atEnd && !question) return <Navigate to="/lid" replace />;

  const finish = () => {
    change(() => ({ finished: true }));
    const durationMs = Math.round((run.seconds * 1000) / total);
    recordCivics(
      run.items.map((id) => ({ questionId: id, right: isRight(run.answers[id], civicsById(id)), response: run.answers[id] ?? null, durationMs })),
      'mock',
    ).catch(() => change(() => ({ saveFailed: true })));
  };
  const back = position > 0 && <Button onClick={() => go(position - 1)}>{t('common.back')}</Button>;
  // Two buttons, not one that changes its words: a second Enter on "Next" must never hand in the test.
  const action = question
    ? <Button key="next" look="primary" onClick={() => go(position + 1)}>{t('common.next')}</Button>
    : <Button key="finish" look="primary" onClick={finish}>{t('lid.showResult')}</Button>;

  return (
    <RoundFrame title={t('lid.testTitle')} hue="civics" closeTo="/lid" index={position} total={total} numbers>
      <Frame extra={back} action={action}>
        {question ? (
          <>
            <Question key={question.id} question={question} seed={run.id} value={run.answers[question.id]} onChange={(value) => change(({ answers }) => ({ answers: { ...answers, [question.id]: value } }))} translate={false} />
            <p className="mt-8"><Button look="quiet" onClick={() => go(total)}>{t('lid.toEnd')}</Button></p>
          </>
        ) : (
          <>
            <h2 ref={takeFocus} tabIndex={-1}>{t('lid.finishTitle')}</h2>
            {open.length === 0 ? (
              <p className="mt-2">{t('lid.allAnswered')}</p>
            ) : open.length > MOST_NAMED ? (
              <>
                <p className="mt-2">{t('lid.manyOpen', { count: open.length })}</p>
                <p className="mt-4"><button type="button" onClick={() => go(open[0] ?? 0)} className="chip tabular-nums">{t('lid.firstOpen', { number: (open[0] ?? 0) + 1 })}</button></p>
              </>
            ) : (
              <>
                <p className="mt-2">{t('lid.stillOpen', { count: open.length })}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {open.map((i) => (
                    <li key={i}><button type="button" onClick={() => go(i)} className="chip tabular-nums">{t('lid.question', { number: i + 1 })}</button></li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </Frame>
    </RoundFrame>
  );
}

/** The result as one bar, with the two pass marks below it. */
function ResultLine({ right, total }: { right: number; total: number }) {
  return (
    <div aria-hidden className="relative mt-7 pb-8">
      <ShareBar share={right / total} className="h-3" />
      {/* Two marks this close are too near for two numbers on a phone, so there they lean away from each other. */}
      {([[civicsTest.pass, '-translate-x-1.5'], [civicsTest.citizenship, 'translate-x-1.5']] as const).map(([mark, lean]) => (
        <span key={mark} style={{ left: `${(mark / total) * 100}%` }} className="absolute top-4 flex -translate-x-1/2 flex-col items-center text-sm tabular-nums">
          <span className="h-2 w-0.5 rounded-full bg-ink" />
          <span className={`w-6 text-center md:translate-x-0 ${lean}`}>{mark}</span>
        </span>
      ))}
    </div>
  );
}

function Result({ run }: { run: TestRun }) {
  const { t } = useTranslation();
  const { practise, test } = useStartCivics(useCivicsAttempts());

  const answered = run.items.flatMap((id) => {
    const question: CivicsQuestion | undefined = civicsById(id);
    return question ? [{ question, answer: run.answers[id] }] : [];
  });
  const mistakes = answered.filter(({ question, answer }) => answer !== question.correct);
  const right = answered.length - mistakes.length;
  const arrow = <ArrowRightIcon size={18} weight="bold" aria-hidden />;

  return (
    <RoundEnd
      page={t('lid.testTitle')}
      where={t('lid.testTitle')}
      title={t('common.partly', { points: right, max: run.items.length })}
      result={<p>{t(`lid.verdict.${verdictOf(right)}`)}</p>}
      hue="civics"
      main={mistakes.length > 0
        ? <Button look="primary" onClick={() => practise('mistakes', { items: mistakes.map(({ question }) => question.id) })}>{t('summary.retry')}{arrow}</Button>
        : <Button look="primary" onClick={test}>{t('lid.testNew')}{arrow}</Button>}
      more={(
        <>
          {mistakes.length > 0 && <button type="button" onClick={test} className={hereLink}>{t('lid.testNew')}</button>}
          <Link to="/lid" className={hereLink}>{t('common.overview')}</Link>
        </>
      )}
      below={<Mistakes items={mistakes} />}
    >
      <ResultLine right={right} total={run.items.length} />
      {run.saveFailed && <div className="mt-6"><Note tone="error" boxed>{t('common.saveFailed')}</Note></div>}
    </RoundEnd>
  );
}

export function LidTest() {
  const run = testStore.use();
  if (!run) return <Navigate to="/lid" replace />;
  return run.finished ? <Result key={run.id} run={run} /> : <Running key={run.id} run={run} />;
}
