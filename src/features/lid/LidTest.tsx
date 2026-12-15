import { CaretDownIcon, TimerIcon } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router';
import { civicsById } from '@/content/civics';
import type { CivicsQuestion } from '@/content/schema';
import { civicsTest, verdictOf } from '@/core/civics';
import { recordCivics } from '@/db/progress';
import { SessionFrame } from '@/features/session/SessionFrame';
import { Frame } from '@/features/trainers/Frame';
import { Button, buttonClass } from '@/ui/Button';
import { Note } from '@/ui/Note';
import { usePageTitle } from '@/ui/Page';
import { useKeys } from '@/ui/useKeys';
import { Mistakes } from './Mistakes';
import { Question } from './Question';
import { testStore, timerStore, useStartCivics, type TestRun } from './store';

const change = (update: Partial<TestRun>) => {
  const run = testStore.get();
  if (run) testStore.set({ ...run, ...update });
};

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Counts quietly while the test is on screen, so the timer is right whenever someone switches it on. */
function useStopwatch(): void {
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') change({ seconds: (testStore.get()?.seconds ?? 0) + 1 });
    }, 1000);
    return () => clearInterval(timer);
  }, []);
}

function Timer({ left }: { left: number }) {
  const { t } = useTranslation();
  const on = timerStore.use();
  return (
    <div className="flex shrink-0 items-center gap-1">
      {on && <span role="timer" className="tabular-nums">{clock(left)}</span>}
      <button
        type="button"
        aria-pressed={on}
        aria-label={t('lid.timer')}
        title={t('lid.timer')}
        onClick={() => timerStore.set(!on)}
        className="inline-flex size-11 items-center justify-center press rounded-lg hover:bg-line aria-pressed:bg-accent-soft"
      >
        <TimerIcon size={22} weight={on ? 'fill' : 'regular'} aria-hidden />
      </button>
    </div>
  );
}

function NumberButton({ run, index }: { run: TestRun; index: number }) {
  const { t } = useTranslation();
  const answered = run.answers[run.items[index] ?? ''] !== undefined;
  return (
    <button
      type="button"
      aria-current={index === run.position ? 'step' : undefined}
      aria-label={t(answered ? 'lid.numberAnswered' : 'lid.numberOpen', { number: index + 1 })}
      onClick={() => change({ position: index })}
      className={`inline-flex min-h-11 items-center justify-center press rounded-lg border tabular-nums aria-[current=step]:ring-3 aria-[current=step]:ring-accent ${answered ? 'border-ink bg-ink text-bg' : 'border-edge bg-surface hover:border-ink'}`}
    >
      {index + 1}
    </button>
  );
}

const grid = 'grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2';

function Running({ run }: { run: TestRun }) {
  const { t } = useTranslation();
  const timer = timerStore.use();
  useStopwatch();
  usePageTitle(t('lid.testTitle'));
  const [overview, setOverview] = useState(false);

  const total = run.items.length;
  const { position } = run;
  const question = civicsById(run.items[position] ?? '');
  const atEnd = position >= total;
  const left = Math.max(0, civicsTest.minutes * 60 - run.seconds);
  const open = run.items.flatMap((id, i) => (run.answers[id] === undefined ? [i] : []));

  useEffect(() => { window.scrollTo(0, 0); }, [position]);
  useKeys(atEnd ? {} : { Enter: () => change({ position: position + 1 }) });
  if (!atEnd && !question) return <Navigate to="/lid" replace />;

  const finish = () => {
    change({ finished: true });
    const durationMs = Math.round((run.seconds * 1000) / total);
    recordCivics(
      run.items.map((id) => ({ questionId: id, right: run.answers[id] === civicsById(id)?.correct, response: run.answers[id] ?? null, durationMs })),
      'mock',
    ).catch(() => change({ saveFailed: true }));
  };
  const back = position > 0 && <Button onClick={() => change({ position: position - 1 })}>{t('common.back')}</Button>;

  return (
    <SessionFrame title={t('lid.testTitle')} closeTo="/lid" index={position} total={total} aside={<Timer left={left} />}>
      <Frame
        extra={back}
        action={question ? <Button look="primary" onClick={() => change({ position: position + 1 })}>{t('common.next')}</Button> : <Button look="primary" onClick={finish}>{t('lid.showResult')}</Button>}
      >
        {timer && left === 0 && <div className="mb-5"><Note tone="info" boxed>{t('lid.timeOver')}</Note></div>}
        {question ? (
          <>
            <Question key={question.id} question={question} seed={run.id} value={run.answers[question.id]} onChange={(value) => change({ answers: { ...run.answers, [question.id]: value } })} translate={false} />
            <details open={overview} onToggle={(event) => setOverview(event.currentTarget.open)} className="group mt-8 border-t border-line pt-2">
              <summary className="flex min-h-11 items-center gap-2 text-muted hover:text-ink">
                <CaretDownIcon size={18} aria-hidden className="shrink-0 -rotate-90 group-open:rotate-0" />
                <span className="tabular-nums">{t('lid.overview')} · {t('lid.answered', { done: total - open.length, total })}</span>
              </summary>
              <div className={`mt-2 ${grid}`}>{run.items.map((id, i) => <NumberButton key={id} run={run} index={i} />)}</div>
              <Button look="quiet" className="mt-2 -ml-4" onClick={() => change({ position: total })}>{t('lid.toEnd')}</Button>
            </details>
          </>
        ) : (
          <>
            <h2 className="text-xl">{t('lid.finishTitle')}</h2>
            {open.length === 0 ? (
              <p className="mt-2">{t('lid.allAnswered')}</p>
            ) : (
              <>
                <p className="mt-2 mb-3">{t('lid.stillOpen')}</p>
                <div className={grid}>{open.map((i) => <NumberButton key={i} run={run} index={i} />)}</div>
              </>
            )}
          </>
        )}
      </Frame>
    </SessionFrame>
  );
}

/** One line per question, with the two pass marks. */
function ResultLine({ right, total }: { right: number; total: number }) {
  return (
    <div aria-hidden className="grid gap-x-0.5 sm:gap-x-1" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
      {Array.from({ length: total }, (_, i) => <span key={i} className={`h-4 rounded-xs ${i < right ? 'bg-ink' : 'bg-line'}`} />)}
      {/* Two lines apart is too close for two numbers on a phone, so there they lean away from each other. */}
      {([[civicsTest.pass, '-translate-x-1'], [civicsTest.citizenship, 'translate-x-1']] as const).map(([mark, lean]) => (
        <span key={mark} style={{ gridColumn: mark, gridRow: 2 }} className="flex flex-col items-center text-sm tabular-nums">
          <span className="my-0.5 h-2 w-0.5 bg-edge" />
          <span className={`w-6 text-center sm:translate-x-0 ${lean}`}>{mark}</span>
        </span>
      ))}
    </div>
  );
}

function Result({ run }: { run: TestRun }) {
  const { t } = useTranslation();
  const { practise, test } = useStartCivics();
  const timer = timerStore.use();
  usePageTitle(t('lid.testTitle'));
  useEffect(() => { window.scrollTo(0, 0); }, []);

  const answered = run.items.flatMap((id) => {
    const question: CivicsQuestion | undefined = civicsById(id);
    return question ? [{ question, answer: run.answers[id] }] : [];
  });
  const mistakes = answered.filter(({ question, answer }) => answer !== question.correct);
  const right = answered.length - mistakes.length;

  return (
    <main className="mx-auto max-w-[44rem] px-4 pt-10 pb-16 sm:px-8 sm:pt-16">
      <p className="text-muted">{t('lid.testTitle')}</p>
      <h1 className="mt-1">{t('common.partly', { points: right, max: run.items.length })}</h1>
      <p className="mt-2 max-w-[52ch] text-lg">{t(`lid.verdict.${verdictOf(right)}`)}</p>
      <div className="mt-6"><ResultLine right={right} total={run.items.length} /></div>
      {timer && <p className="mt-3 text-muted">{t('lid.timeUsed', { time: clock(run.seconds) })}</p>}
      {run.saveFailed && <div className="mt-6"><Note tone="wrong" boxed>{t('common.saveFailed')}</Note></div>}
      <div className="mt-8 flex flex-wrap items-center gap-3">
        {mistakes.length > 0 && <Button look="primary" onClick={() => practise(mistakes.map(({ question }) => question.id))}>{t('summary.retry')}</Button>}
        <Button look={mistakes.length > 0 ? 'secondary' : 'primary'} onClick={test}>{t('lid.testNew')}</Button>
        <Link to="/lid" className={buttonClass('quiet')}>{t('lid.backToPage')}</Link>
      </div>
      <Mistakes items={mistakes} />
    </main>
  );
}

export function LidTest() {
  const run = testStore.use();
  if (!run) return <Navigate to="/lid" replace />;
  return run.finished ? <Result key={run.id} run={run} /> : <Running key={run.id} run={run} />;
}
