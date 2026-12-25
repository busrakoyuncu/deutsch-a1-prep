import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useBlueprint } from '@/content/exam';
import { exerciseById } from '@/content/loader';
import { mockById } from '@/content/mocks';
import type { MockExam } from '@/content/schema';
import { sectionName, sectionsOf, type MockSection, type MockStep } from '@/core/mock';
import { recordMock, useProgress, type Result } from '@/db/progress';
import { RoundFrame } from '@/features/round/RoundFrame';
import { Exam, Frame, Tip } from '@/features/trainers/Frame';
import { Trainer } from '@/features/trainers/Trainer';
import { Button } from '@/ui/Button';
import { takeFocus } from '@/ui/focus';
import { hueOf } from '@/ui/hue';
import { Note } from '@/ui/Note';
import { Sheet, usePageTitle } from '@/ui/Page';
import { Introduction } from './Introduction';
import { isAnswered, markStep } from './mark';
import { MockResult } from './MockResult';
import { changeRun, useRun, type MockRun } from './store';

/** Up to this many open exercises are named one by one before a section is handed in. More would be a wall of buttons. */
const MOST_NAMED = 8;
/** The time is written down this often, in seconds. A clock that shows minutes needs no more, and typing is never slowed by it. */
const WRITE_EVERY = 5;

interface Sitting {
  mock: MockExam;
  run: MockRun;
  sections: MockSection[];
}

/** Counts the time a section is on screen. The clock only tells: it never ends a section. */
function useStopwatch(mock: string, section: number): void {
  useEffect(() => {
    let waiting = 0;
    const write = () => {
      const seconds = waiting;
      waiting = 0;
      if (seconds > 0) changeRun(mock, (run) => (run.section === section && !run.finished ? { seconds: run.seconds.map((old, i) => (i === section ? old + seconds : old)) } : {}));
    };
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') waiting += 1;
      if (waiting >= WRITE_EVERY) write();
    }, 1000);
    return () => {
      clearInterval(timer);
      write();
    };
  }, [mock, section]);
}

/**
 * Ends what is on the table: the section goes to its rating, or the next section comes, or the exam is over.
 * Between two sections the way leads back to the page of the exam, where it can rest.
 */
function useClose({ mock, run, sections }: Sitting) {
  const navigate = useNavigate();
  return (marked: MockRun['results'] = {}, rate = false) => {
    const last = run.section + 1 >= sections.length;
    changeRun(mock.id, (stored) => {
      // Another tab was faster. What it did stands.
      if (stored.section !== run.section || stored.stage !== run.stage || stored.finished) return {};
      const results = { ...stored.results, ...marked };
      if (rate) return { results, stage: 'rating' };
      return last ? { results, stage: 'running', finished: true } : { results, stage: 'running', section: run.section + 1, position: 0 };
    });
    if (!rate && !last) void navigate(`/mock/${mock.id}`);
  };
}

const failed = (mock: string) => () => changeRun(mock, () => ({ saveFailed: true }));

function Clock({ section, seconds }: { section: MockSection; seconds: number }) {
  const { t } = useTranslation();
  const left = Math.ceil((section.minutes * 60 - seconds) / 60);
  return (
    <>
      <span role="timer" className={left > 0 ? undefined : 'font-semibold text-ink'}>{left > 0 ? t('mock.left', { count: left }) : t('mock.over')}</span>
      {/* Said once, when the time runs out. The minutes before that would only interrupt. */}
      <span aria-live="polite" className="sr-only">{left > 0 ? '' : t('mock.overLong')}</span>
    </>
  );
}

/** The last page of a section: what is still open, and the one button that hands it in. */
function HandIn({ open, rated, onGo, onHandIn }: { open: number[]; /** The section has a message that is rated afterwards. */ rated: boolean; onGo: (to: number) => void; onHandIn: () => void }) {
  const { t } = useTranslation();
  // Its own button with its own key, and Enter does nothing here: a second Enter on "Next" must never hand a section in.
  return (
    <Frame action={<Button key="hand-in" look="primary" onClick={onHandIn}>{t('mock.handIn')}</Button>}>
      <h2 ref={takeFocus} tabIndex={-1}>{t('mock.handInTitle')}</h2>
      {open.length === 0 ? (
        <p className="mt-2">{t('mock.allAnswered')}</p>
      ) : open.length > MOST_NAMED ? (
        <>
          <p className="mt-2">{t('mock.manyOpen', { count: open.length })}</p>
          <p className="mt-4"><button type="button" onClick={() => onGo(open[0] ?? 0)} className="chip tabular-nums">{t('mock.firstOpen', { number: (open[0] ?? 0) + 1 })}</button></p>
        </>
      ) : (
        <>
          <p className="mt-2">{t('mock.stillOpen', { count: open.length })}</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {open.map((i) => <li key={i}><button type="button" onClick={() => onGo(i)} className="chip tabular-nums">{t('mock.exercise', { number: i + 1 })}</button></li>)}
          </ul>
        </>
      )}
      <p className="mt-6 text-muted">{t(rated ? 'mock.handInRate' : 'mock.handInText')}</p>
    </Frame>
  );
}

const SaveFailed = () => {
  const { t } = useTranslation();
  return <Sheet className="mt-4"><Note tone="error" boxed>{t('common.saveFailed')}</Note></Sheet>;
};

/** One section of the exam, step by step. Nothing is marked on the way. */
function Running({ mock, run, sections }: Sitting) {
  const { t } = useTranslation();
  const section = sections[run.section]!;
  const { steps } = section;
  const position = Math.min(run.position, steps.length);
  const step = steps[position];
  const exercise = exerciseById(step?.exercise ?? '');
  const startedAt = useRef(0);
  const close = useClose({ mock, run, sections });
  useStopwatch(mock.id, run.section);
  usePageTitle(sectionName(section));

  useEffect(() => {
    startedAt.current = Date.now();
    window.scrollTo(0, 0);
  }, [position]);

  // The content changed since this exam was begun.
  if (step?.exercise && !exercise) return <Navigate to="/exam" replace />;

  const go = (to: number) => changeRun(mock.id, (stored) => (stored.section === run.section ? { position: to } : {}));
  /** A written section ends on the page that hands it in. Speaking ends with its last card. */
  const onward = () => (!section.clock && position + 1 >= steps.length ? close() : go(position + 1));
  const back = section.clock && position > 0 ? () => go(position - 1) : undefined;
  const next = { label: t(!section.clock && position + 1 >= steps.length ? 'common.finish' : 'common.next'), go: onward };

  /** Speaking is rated card by card, so each card is saved as soon as it has its points. */
  const saveRated = (one: MockStep, result: Result) => {
    changeRun(mock.id, (stored) => ({ results: { ...stored.results, [one.id]: { points: result.points, maxPoints: result.maxPoints } } }));
    recordMock(run.id, [{ exerciseId: one.id, examPart: one.part, result, durationMs: Date.now() - startedAt.current }]).catch(failed(mock.id));
  };

  const drafts = steps.map((one) => ({ step: one, exercise: exerciseById(one.exercise ?? ''), draft: run.drafts[one.id] }));
  const open = drafts.flatMap(({ exercise: item, draft }, i) => (item && !isAnswered(item, draft) ? [i] : []));
  const message = drafts.find(({ exercise: item, draft }) => item?.type === 'message' && isAnswered(item, draft));
  const handIn = () => {
    const durationMs = Math.round(((run.seconds[run.section] ?? 0) * 1000) / steps.length);
    const marked: MockRun['results'] = {};
    const answers = drafts.flatMap(({ step: one, exercise: item, draft }) => {
      // A message that was written waits for its points. One that was not written has none.
      if (!item || one === message?.step) return [];
      const result = markStep(item, draft);
      marked[one.id] = { points: result.points, maxPoints: result.maxPoints };
      return [{ exerciseId: one.id, examPart: one.part, result, durationMs }];
    });
    recordMock(run.id, answers).catch(failed(mock.id));
    close(marked, message !== undefined);
  };

  return (
    <RoundFrame
      title={<span lang="de">{step ? t(`parts.${step.part}.de`) : sectionName(section)}</span>}
      hue={hueOf((step ?? steps[0])?.part)}
      closeTo={`/mock/${mock.id}`}
      index={position}
      total={steps.length}
      numbers
      aside={section.clock && <Clock section={section} seconds={run.seconds[run.section] ?? 0} />}
    >
      {run.saveFailed && <SaveFailed />}
      <Exam value={{ phase: 'answer', back }}>
        {step && exercise ? (
          <Trainer
            key={step.id}
            exercise={exercise}
            seed={`${run.id}${step.id}`}
            draft={run.drafts[step.id] ?? null}
            onDraft={(draft) => changeRun(mock.id, (stored) => ({ drafts: { ...stored.drafts, [step.id]: draft } }))}
            onResult={(result) => saveRated(step, result)}
            next={next}
          />
        ) : step ? (
          <Introduction key={step.id} mock={mock} onResult={(result) => saveRated(step, result)} next={next} />
        ) : (
          <HandIn open={open} rated={message !== undefined} onGo={go} onHandIn={handIn} />
        )}
      </Exam>
    </RoundFrame>
  );
}

/** After a written section is handed in: the message gets its points, with the scheme and the samples beside it. */
function Rating({ mock, run, sections }: Sitting) {
  const { t } = useTranslation();
  const section = sections[run.section]!;
  const step = section.steps.find((one) => exerciseById(one.exercise ?? '')?.type === 'message');
  const exercise = exerciseById(step?.exercise ?? '');
  const close = useClose({ mock, run, sections });
  usePageTitle(sectionName(section));

  // Nothing to rate after all, because the content changed. The exam goes on.
  const nothing = !step || !exercise;
  useEffect(() => {
    if (nothing) close();
    // Once, when this page appears.
  }, [nothing]);
  if (nothing) return null;

  const save = (result: Result) => {
    changeRun(mock.id, (stored) => ({ results: { ...stored.results, [step.id]: { points: result.points, maxPoints: result.maxPoints } } }));
    const durationMs = Math.round(((run.seconds[run.section] ?? 0) * 1000) / section.steps.length);
    recordMock(run.id, [{ exerciseId: step.id, examPart: step.part, result, durationMs }]).catch(failed(mock.id));
  };

  return (
    <RoundFrame title={<span lang="de">{t(`parts.${step.part}.de`)}</span>} hue={hueOf(step.part)} closeTo={`/mock/${mock.id}`} index={0} total={1}>
      {run.saveFailed && <SaveFailed />}
      <Tip value={t('mock.rateTip')}>
        <Exam value={{ phase: 'rate' }}>
          <Trainer key={step.id} exercise={exercise} seed={run.id} draft={run.drafts[step.id] ?? null} onDraft={() => undefined} onResult={save} next={{ label: t('common.next'), go: () => close() }} />
        </Exam>
      </Tip>
    </RoundFrame>
  );
}

export function MockRunPage() {
  const { id = '' } = useParams();
  const mock = mockById(id);
  const run = useRun(id);
  const blueprint = useBlueprint();
  const progress = useProgress();
  if (!mock) return <Navigate to="/exam" replace />;
  if (!run) return <Navigate to={`/mock/${mock.id}`} replace />;
  const sitting = { mock, run, sections: sectionsOf(blueprint, mock) };
  if (run.finished) return progress ? <MockResult key={run.id} {...sitting} progress={progress} /> : null;
  // The settings changed the exam under a run that was begun: it has no such section.
  if (!sitting.sections[run.section]) return <Navigate to={`/mock/${mock.id}`} replace />;
  return run.stage === 'rating' ? <Rating key={`${run.id}-rating`} {...sitting} /> : <Running key={`${run.id}-${run.section}`} {...sitting} />;
}
