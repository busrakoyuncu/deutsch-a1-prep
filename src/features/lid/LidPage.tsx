import { ArrowRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { civicsQuestions } from '@/content/civics';
import type { CivicsTopic } from '@/content/schema';
import { civicsTest, knownOf, mistakesOf, pastTests, standings, verdictOf } from '@/core/civics';
import type { CivicsAttempt } from '@/core/types';
import { useCivicsAttempts } from '@/db/progress';
import { Button, buttonClass } from '@/ui/Button';
import { MapBlock, MapRow } from '@/ui/MapBlock';
import { Note } from '@/ui/Note';
import { Line, Opening } from '@/ui/Opening';
import { wide } from '@/ui/Page';
import { ROUND, testStore, useOpenCivics, useStartCivics } from './store';

const officialPage = 'https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/Integrationskurse/Abschlusspruefung/abschlusspruefung-node.html';
const SHOWN_TESTS = 3;

/** Every row has about the same number of questions, so that the widths can be compared. */
const rows: CivicsTopic[][] = [['staat', 'wahlen'], ['recht', 'alltag', 'grundrechte'], ['verantwortung', 'teilung', 'europa', 'berlin']];

function Topics({ attempts }: { attempts: CivicsAttempt[] }) {
  const { t } = useTranslation();
  const { practise } = useStartCivics(attempts);
  const open = useOpenCivics();
  const standing = standings(attempts);
  return (
    <section aria-label={t('lid.topicsTitle')} data-hue="civics" className="grid gap-1 [--tall:4.75rem]">
      {rows.map((topics) => {
        const blocks = topics.map((topic) => {
          const pool = civicsQuestions.filter((question) => question.topic === topic);
          return { topic, total: pool.length, known: knownOf(pool, standing).length };
        });
        return (
          <MapRow key={topics[0]} columns={blocks.map(({ total }) => `minmax(max-content, ${total}fr)`).join(' ')}>
            {blocks.map(({ topic, known, total }) => (
              <MapBlock key={topic} worth={total / 10} low={known / total} go={() => practise(topic)} className="flex items-center justify-between gap-3 px-3 py-2 lg:flex-col lg:items-start lg:justify-center lg:gap-0 lg:px-3.5">
                <span className="font-bold">{t(`lid.topics.${topic}`)}</span>
                <span className="shrink-0 text-[0.95rem] tabular-nums">{t('lid.topicKnown', { known, total })}{open.some(({ key }) => key === topic) && ` · ${t('lid.roundOpen')}`}</span>
              </MapBlock>
            ))}
          </MapRow>
        );
      })}
    </section>
  );
}

function Next({ attempts, mistakes }: { attempts: CivicsAttempt[]; mistakes: number }) {
  const { t } = useTranslation();
  const { practise } = useStartCivics(attempts);
  const [open] = useOpenCivics();
  return (
    <>
      <h2>{open ? t('lid.openRound') : t('lid.practise', { count: ROUND })}</h2>
      <p className="text-muted">{open ? t('start.resume', open) : t('lid.practiseText')}</p>
      <div className="mt-3 grid gap-2 max-lg:grid-cols-[auto_1fr]">
        <Button look="primary" onClick={() => practise(open?.key ?? 'all')}>{t(open ? 'start.continue' : 'lid.start')}<ArrowRightIcon size={18} weight="bold" aria-hidden /></Button>
        {mistakes > 0 && open?.key !== 'mistakes' && <Button onClick={() => practise('mistakes')}>{t('lid.onlyMistakes', { total: mistakes })}</Button>}
      </div>
    </>
  );
}

function TestSection({ attempts }: { attempts: CivicsAttempt[] }) {
  const { t } = useTranslation();
  const { test } = useStartCivics(attempts);
  const run = testStore.use();
  const finished = pastTests(attempts).slice(0, SHOWN_TESTS);
  return (
    <section>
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

function Facts({ complete }: { complete: boolean }) {
  const { t } = useTranslation();
  return (
    <section>
      <h2>{t('lid.facts')}</h2>
      <p className="mt-1 max-w-[60ch] text-muted">{t('lid.factsText', civicsTest)}</p>
      <p className="mt-2"><a href={officialPage} target="_blank" rel="noreferrer" className="text-focus underline">{t('lid.link')}</a></p>
      {complete && <p className="mt-6 max-w-[60ch] text-[0.95rem] text-muted">{t('lid.source')}</p>}
    </section>
  );
}

export function LidPage() {
  const { t } = useTranslation();
  const attempts = useCivicsAttempts();
  const total = civicsQuestions.length;
  if (!attempts) return null;
  if (total === 0) {
    return (
      <>
        <Opening page={t('lid.title')} title={t('lid.title')} lead={t('lid.text')} />
        <div className={`${wide} grid gap-8 pt-7 pb-20`}><Note tone="info" boxed>{t('lid.missing')}</Note><Facts complete={false} /></div>
      </>
    );
  }
  const standing = standings(attempts);
  const known = knownOf(civicsQuestions, standing).length;
  return (
    <>
      <Opening
        page={t('lid.title')}
        title={t('lid.known', { known, total })}
        lead={t('lid.lead', civicsTest)}
        line={<Line low={known} total={total} />}
        next={<Next attempts={attempts} mistakes={mistakesOf(civicsQuestions, standing).length} />}
      />
      <div className={`${wide} pt-7 pb-20`}>
        <Topics attempts={attempts} />
        <p className="mt-3 text-[0.95rem] text-muted">{t('lid.knownHelp')}</p>
        <div className="mt-12 grid gap-x-12 gap-y-10 lg:grid-cols-2">
          <TestSection attempts={attempts} />
          <Facts complete />
        </div>
      </div>
    </>
  );
}
