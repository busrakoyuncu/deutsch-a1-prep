import { ArrowRightIcon } from '@phosphor-icons/react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { civicsById, civicsQuestions } from '@/content/civics';
import { civicsTopics, type CivicsTopic } from '@/content/schema';
import { civicsTest, knownOf, mistakesOf, pastTests, standings, verdictOf } from '@/core/civics';
import { countTiles, isComplete, tilesOf, tileStates, whereAmI } from '@/core/tiles';
import type { CivicsAttempt } from '@/core/types';
import { useCivicsAttempts } from '@/db/progress';
import { useLanguage } from '@/i18n';
import { Button, buttonClass } from '@/ui/Button';
import { HereCard, hereLink, HereLinks } from '@/ui/HereCard';
import { LineDown, type Stop } from '@/ui/Line';
import { Note } from '@/ui/Note';
import { Page, Sheet, usePageTitle } from '@/ui/Page';
import { testStore, useOpenCivics, useStartCivics } from './store';

const officialPage = 'https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/Integrationskurse/Abschlusspruefung/abschlusspruefung-node.html';
const SHOWN_TESTS = 3;
/** With fewer answered questions an estimate would say little. */
const ENOUGH_ANSWERS = 20;

const isTopic = (key: string): key is CivicsTopic => (civicsTopics as readonly string[]).includes(key);

/** The end of the line: a test like the real one, and how the last ones went. */
function Test({ attempts }: { attempts: CivicsAttempt[] }) {
  const { t } = useTranslation();
  const { test } = useStartCivics(attempts);
  const run = testStore.use();
  const finished = pastTests(attempts).slice(0, SHOWN_TESTS);
  return (
    <section aria-labelledby="test">
      <h2 id="test" className="text-base">{t('lid.testTitle')}</h2>
      <p className="text-sm text-muted">{t('lid.testText')}</p>
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
        {run && !run.finished ? (
          <>
            <Link to="/lid/test" className={buttonClass('secondary')}>{t('lid.testContinue')}</Link>
            <span className="text-sm text-muted tabular-nums">{t('lid.answered', { done: Object.keys(run.answers).length, total: run.items.length })}</span>
            <button type="button" onClick={() => testStore.set(null)} className={hereLink}>{t('lid.testDiscard')}</button>
          </>
        ) : (
          <>
            <Button onClick={test}>{t('lid.testStart')}</Button>
            {run && <Link to="/lid/test" className={hereLink}>{t('lid.lastResult')}</Link>}
          </>
        )}
      </div>
      {finished.length > 0 && (
        <>
          <h3 className="mt-5 text-sm font-normal text-muted">{t('lid.results')}</h3>
          <ul>
            {finished.map(({ at, right, total }) => (
              <li key={at} className="flex flex-wrap justify-between gap-x-4 py-1">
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
    <section aria-labelledby="facts">
      <h2 id="facts" className="border-t-[1.5px] border-ink pt-3">{t('lid.facts')}</h2>
      <p className="mt-2 text-muted">{t('lid.factsText', civicsTest)}</p>
      <p className="mt-1"><a href={officialPage} target="_blank" rel="noreferrer" className={hereLink}>{t('lid.link')}</a></p>
      {complete && <p className="mt-4 text-sm text-muted">{t('lid.source')}</p>}
    </section>
  );
}

function Home({ attempts }: { attempts: CivicsAttempt[] }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const { practise } = useStartCivics(attempts);
  const open = useOpenCivics();
  usePageTitle(t('lid.title'));

  const states = useMemo(() => tileStates(attempts), [attempts]);
  const idsOf = useMemo(() => {
    const topics = new Map<CivicsTopic, string[]>(civicsTopics.map((topic) => [topic, civicsQuestions.filter((question) => question.topic === topic).map((question) => question.id)]));
    return (topic: CivicsTopic) => topics.get(topic) ?? [];
  }, []);
  const tiles = (topic: CivicsTopic) => tilesOf(idsOf(topic), states);
  const count = countTiles(tilesOf(civicsQuestions.map((question) => question.id), states));

  // The estimate looks at the latest answer to every question, because a test asks what you know now.
  const standing = standings(attempts);
  const known = knownOf(civicsQuestions, standing).length;
  const mistakes = mistakesOf(civicsQuestions, standing).length;
  const answered = known + mistakes;

  const line = civicsTopics.filter((topic) => idsOf(topic).length > 0);
  const where = whereAmI({
    line,
    visits: attempts.flatMap(({ exerciseId, at }) => { const topic = civicsById(exerciseId)?.topic; return topic ? [{ station: topic, at }] : []; }),
    open: open.map((round) => round.key).filter(isTopic),
    complete: (topic) => isComplete(tiles(topic)),
  });
  const [round, ...others] = open;
  const nameOf = (key: string) => (key === 'all' ? t('lid.mixed') : key === 'mistakes' ? t('lid.mistakesRound') : isTopic(key) ? t(`lid.topics.${key}`) : key);
  const here = round?.key ?? where.station;
  const first = where.first && !round;
  const before = where.before.filter((topic) => topic !== here);

  const stops: Stop[] = line.map((topic) => ({
    id: topic,
    name: nameOf(topic),
    tiles: tiles(topic),
    here: topic === here,
    go: () => practise(topic),
    aside: open.some(({ key }) => key === topic) ? t('line.roundOpen') : undefined,
  }));
  const more = [
    ...others.map(({ key }) => ({ key, label: nameOf(key) })),
    ...(open.some(({ key }) => key === 'all') ? [] : [{ key: 'all', label: t('lid.mixed') }]),
    ...(mistakes > 0 && !open.some(({ key }) => key === 'mistakes') ? [{ key: 'mistakes', label: t('lid.onlyMistakes', { total: mistakes }) }] : []),
  ];

  return (
    <div data-hue="civics">
      <Sheet width="home" className="pt-2 pb-24 desk:pt-6">
        <div className="grid gap-y-8 desk:grid-cols-[minmax(0,1fr)_26rem] desk:items-end desk:gap-x-16">
          <div>
            <h1 className="flex flex-wrap items-end gap-x-3 gap-y-1">
              <span className="font-display text-[clamp(3.75rem,14vw,6rem)] leading-[0.85] tabular-nums">{number(count.whole)}</span>
              <span className="pb-0.5 font-display text-xl leading-tight">{t('lid.laid', { count: count.whole })}</span>
            </h1>
            <p className="mt-3 text-sm text-muted tabular-nums">{t('lid.whole', { count: count.total })}</p>
            <p className="mt-7 max-w-[34rem] text-muted">
              {answered >= ENOUGH_ANSWERS ? t('lid.estimate', { ...civicsTest, right: Math.round((known / answered) * civicsTest.total) }) : t('lid.noEstimate', civicsTest)}
            </p>
          </div>

          <HereCard
            label={t(first ? 'line.startHere' : 'line.here')}
            title={here && nameOf(here)}
            round={round}
            hue="civics"
            action={(
              <Button look="primary" onClick={() => here && practise(here)}>
                {t(first ? 'common.start' : 'common.continue')}<ArrowRightIcon size={18} weight="bold" aria-hidden />
              </Button>
            )}
          >
            {before.length > 0 && (
              <HereLinks label={t('line.before')}>
                {before.map((topic) => <button key={topic} type="button" onClick={() => practise(topic)} className={hereLink}>{nameOf(topic)}</button>)}
              </HereLinks>
            )}
            {more.length > 0 && (
              <HereLinks label={t('lid.other')}>
                {more.map(({ key, label }) => <button key={key} type="button" onClick={() => practise(key)} className={hereLink}>{label}</button>)}
              </HereLinks>
            )}
          </HereCard>
        </div>

        <div className="mt-12 grid gap-y-12 desk:mt-16 desk:grid-cols-[minmax(0,1fr)_26rem] desk:gap-x-16">
          <LineDown stretches={[{ id: 'topics', hue: 'civics', name: t('lid.topicsTitle'), stops }]} end={<Test attempts={attempts} />} />
          <Facts complete />
        </div>
      </Sheet>
    </div>
  );
}

export function LidPage() {
  const { t } = useTranslation();
  const attempts = useCivicsAttempts();
  if (!attempts) return null;
  if (civicsQuestions.length === 0) {
    return (
      <Page title={t('lid.title')} lead={t('lid.text')} back={false}>
        <div className="grid gap-8"><Note tone="info" boxed>{t('lid.missing')}</Note><Facts complete={false} /></div>
      </Page>
    );
  }
  return <Home attempts={attempts} />;
}
