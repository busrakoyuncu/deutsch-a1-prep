import { ArrowRightIcon, CaretRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { civicsQuestions } from '@/content/civics';
import { civicsTopics, type CivicsQuestion } from '@/content/schema';
import { knownOf, mistakesOf, pastTests, pickQuestions, standings, verdictOf } from '@/core/civics';
import type { CivicsAttempt } from '@/core/types';
import { newId } from '@/db/id';
import { useCivicsAttempts } from '@/db/progress';
import { Button, buttonClass } from '@/ui/Button';
import { Facts } from '@/ui/Facts';
import { Note } from '@/ui/Note';
import { Page } from '@/ui/Page';
import { practiceStore, ROUND, testStore, useStartCivics } from './store';

const officialPage = 'https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/Integrationskurse/Abschlusspruefung/abschlusspruefung-node.html';
const SHOWN_TESTS = 3;

function Practice({ attempts }: { attempts: CivicsAttempt[] }) {
  const { t } = useTranslation();
  const { practise } = useStartCivics();
  const round = practiceStore.use();
  const standing = standings(attempts);
  const known = knownOf(civicsQuestions, standing).length;
  const mistakes = mistakesOf(civicsQuestions, standing);
  const total = civicsQuestions.length;
  const open = round !== null && round.answers.length < round.items.length;

  const start = (pool: CivicsQuestion[]) => {
    const id = newId();
    practise(pickQuestions(pool, attempts, ROUND, id), id);
  };

  return (
    <>
      <section>
        <p className="text-xl font-semibold tabular-nums">{t('lid.known', { known, total })}</p>
        <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-ink" style={{ width: `${(known / total) * 100}%` }} /></div>
        <p className="mt-2 text-muted">{t('lid.knownHelp')}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {open ? (
            <>
              <Link to="/lid/practice" className={buttonClass('primary')}>{t('start.continue')}<ArrowRightIcon size={18} weight="bold" aria-hidden /></Link>
              <span className="text-muted tabular-nums">{t('start.resume', { done: round.answers.length, total: round.items.length })}</span>
              <Button onClick={() => start(civicsQuestions)}>{t('lid.newRound')}</Button>
            </>
          ) : (
            <Button look="primary" onClick={() => start(civicsQuestions)}>{t('lid.practise', { count: ROUND })}</Button>
          )}
          {mistakes.length > 0 && <Button onClick={() => start(mistakes)}>{t('lid.onlyMistakes', { total: mistakes.length })}</Button>}
        </div>
      </section>

      <TestSection attempts={attempts} />

      <section className="mt-12">
        <h2 className="mb-1">{t('lid.topicsTitle')}</h2>
        <ul className="divide-y divide-line border-y border-line">
          {civicsTopics.map((topic) => {
            const pool = civicsQuestions.filter((question) => question.topic === topic);
            return (
              <li key={topic}>
                <button type="button" onClick={() => start(pool)} className="-mx-3 flex min-h-12 w-[calc(100%+1.5rem)] items-center gap-4 press-row rounded-lg px-3 py-3 text-left hover:bg-line/60">
                  <span className="min-w-0 flex-1 font-semibold">{t(`lid.topics.${topic}`)}</span>
                  <span className="shrink-0 text-[0.95rem] text-muted tabular-nums">{t('lid.topicKnown', { known: knownOf(pool, standing).length, total: pool.length })}</span>
                  <CaretRightIcon size={18} aria-hidden className="shrink-0 text-muted" />
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

function TestSection({ attempts }: { attempts: CivicsAttempt[] }) {
  const { t } = useTranslation();
  const { test } = useStartCivics();
  const run = testStore.use();
  const finished = pastTests(attempts).slice(0, SHOWN_TESTS);
  return (
    <section className="mt-12 border-t border-line pt-6">
      <h2>{t('lid.testTitle')}</h2>
      <p className="mt-1 max-w-[60ch] text-muted">{t('lid.testText')}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {run && !run.finished ? (
          <>
            <Link to="/lid/test" className={buttonClass('secondary')}>{t('lid.testContinue')}</Link>
            <span className="text-muted tabular-nums">{t('start.resume', { done: Object.keys(run.answers).length, total: run.items.length })}</span>
            <Button look="quiet" onClick={() => testStore.set(null)}>{t('lid.testDiscard')}</Button>
          </>
        ) : (
          <>
            <Button onClick={test}>{t('lid.testStart')}</Button>
            {run && <Link to="/lid/test" className={buttonClass('quiet')}>{t('lid.lastResult')}</Link>}
          </>
        )}
      </div>
      {finished.length > 0 && (
        <>
          <h3 className="mt-6 mb-1">{t('lid.results')}</h3>
          <ul className="divide-y divide-line border-y border-line">
            {finished.map(({ at, right, total }) => (
              <li key={at} className="flex flex-wrap justify-between gap-x-4 py-2.5">
                <span className="font-semibold tabular-nums">{t('common.partly', { points: right, max: total })}</span>
                <span className="text-muted">{t(`lid.short.${verdictOf(right)}`)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export function LidPage() {
  const { t } = useTranslation();
  const attempts = useCivicsAttempts();
  const available = civicsQuestions.length > 0;
  if (!attempts) return <Page title={t('lid.title')} lead={t('lid.text')}>{null}</Page>;
  return (
    <Page title={t('lid.title')} lead={t('lid.text')}>
      {available ? <Practice attempts={attempts} /> : <Note tone="info" boxed>{t('lid.missing')}</Note>}
      <section className="mt-12">
        <h2 className="mb-2">{t('lid.facts')}</h2>
        <Facts
          rows={[
            { label: t('lid.questions'), value: t('lid.questionsValue') },
            { label: t('lid.answers'), value: t('lid.answersValue') },
            { label: t('lid.time'), value: t('lid.timeValue') },
            { label: t('lid.pass'), value: t('lid.passValue') },
            { label: t('lid.fee'), value: t('lid.feeValue') },
          ]}
        />
        <p className="mt-6"><a href={officialPage} target="_blank" rel="noreferrer" className="text-focus underline">{t('lid.link')}</a></p>
        {available && <p className="mt-4 max-w-[60ch] text-muted">{t('lid.source')}</p>}
      </section>
    </Page>
  );
}
