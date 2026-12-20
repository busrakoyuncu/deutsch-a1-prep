import { ArrowRightIcon } from '@phosphor-icons/react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { civicsById, civicsQuestions } from '@/content/civics';
import { civicsTopics, type CivicsTopic } from '@/content/schema';
import { civicsTest, expectedRight, knownOf, mistakesOf, pastTests, standings, verdictOf } from '@/core/civics';
import { countStates, isBegun, isComplete, statesFor, statesOf, whereLeftOff } from '@/core/states';
import type { CivicsAttempt } from '@/core/types';
import { useCivicsAttempts } from '@/db/progress';
import { useLanguage } from '@/i18n';
import { Bar, ShareBar, useCountText } from '@/ui/Bar';
import { Button, buttonClass } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { ContinueCard, MoreLinks } from '@/ui/ContinueCard';
import { Note } from '@/ui/Note';
import { Page, Sheet, usePageTitle } from '@/ui/Page';
import { ProgressRow } from '@/ui/ProgressRow';
import { useRail } from '@/ui/useRail';
import { testStore, useOpenCivics, useStartCivics } from './store';

const officialPage = 'https://www.bamf.de/DE/Themen/Integration/ZugewanderteTeilnehmende/Integrationskurse/Abschlusspruefung/abschlusspruefung-node.html';
const SHOWN_TESTS = 3;
/** With fewer answered questions an estimate would say little. */
const ENOUGH_ANSWERS = 20;

const isTopic = (key: string): key is CivicsTopic => (civicsTopics as readonly string[]).includes(key);

/** A test like the real one. */
function Test({ attempts }: { attempts: CivicsAttempt[] }) {
  const { t } = useTranslation();
  const { test } = useStartCivics(attempts);
  const run = testStore.use();
  const done = run ? Object.keys(run.answers).length : 0;
  return (
    <Card label={t('lid.testTitle')}>
      <p className="text-aside text-muted">{t('lid.testText')}</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
        {run && !run.finished ? (
          <>
            <Link to="/lid/test" className={buttonClass('secondary')}>{t('lid.testContinue')}</Link>
            <button type="button" onClick={() => testStore.set(null)} className="chip">{t('lid.testDiscard')}</button>
            <span className="flex w-full items-center gap-3 text-sm text-muted tabular-nums">
              {done > 0 && <ShareBar share={done / run.items.length} className="h-1.5 w-24" />}
              {t('lid.answered', { done, total: run.items.length })}
            </span>
          </>
        ) : (
          <>
            <Button onClick={test}>{t('lid.testStart')}</Button>
            {run && <Link to="/lid/test" className="chip">{t('lid.lastResult')}</Link>}
          </>
        )}
      </div>
    </Card>
  );
}

/** How the last tests went: a field of its own, so that each field keeps one label. */
function Results({ tests }: { tests: ReturnType<typeof pastTests> }) {
  const { t } = useTranslation();
  return (
    <Card label={t('lid.results')}>
      <ul className="grid gap-1.5">
        {tests.map(({ at, right, total }) => (
          <li key={at} className="flex flex-wrap items-center justify-between gap-x-4 rounded-row bg-inset px-4 py-2.5">
            <span className="font-semibold tabular-nums">{t('common.partly', { points: right, max: total })}</span>
            <span className="text-sm text-muted">{t(`lid.short.${verdictOf(right)}`)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Facts({ complete, className }: { complete: boolean; className?: string }) {
  const { t } = useTranslation();
  return (
    <Card label={t('lid.facts')} className={className}>
      <p className="text-aside">{t('lid.factsText', civicsTest)}</p>
      <p className="mt-4"><a href={officialPage} target="_blank" rel="noreferrer" className="chip">{t('lid.link')}</a></p>
      {complete && <p className="mt-4 text-sm text-muted">{t('lid.source')}</p>}
    </Card>
  );
}

function Home({ attempts }: { attempts: CivicsAttempt[] }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const { practise } = useStartCivics(attempts);
  const open = useOpenCivics();
  const text = useCountText();
  const rail = useRail();
  usePageTitle(t('lid.title'));

  const states = useMemo(() => statesOf(attempts), [attempts]);
  const idsOf = useMemo(() => {
    const topics = new Map<CivicsTopic, string[]>(civicsTopics.map((topic) => [topic, civicsQuestions.filter((question) => question.topic === topic).map((question) => question.id)]));
    return (topic: CivicsTopic) => topics.get(topic) ?? [];
  }, []);
  const statesIn = (topic: CivicsTopic) => statesFor(idsOf(topic), states);
  const all = statesFor(civicsQuestions.map((question) => question.id), states);
  const count = countStates(all);

  // The estimate looks at the latest answer to every question, because a test asks what you know now.
  const standing = standings(attempts);
  const known = knownOf(civicsQuestions, standing).length;
  const mistakes = mistakesOf(civicsQuestions, standing).length;
  const answered = known + mistakes;

  const topics = civicsTopics.filter((topic) => idsOf(topic).length > 0);
  const where = whereLeftOff({
    places: topics,
    // A practice test asks questions from every topic, so it does not say where you were working.
    visits: attempts.filter(({ mode }) => mode !== 'mock').flatMap(({ exerciseId, at }) => { const topic = civicsById(exerciseId)?.topic; return topic ? [{ place: topic, at }] : []; }),
    open: open.map((round) => round.key).filter(isTopic),
    complete: (topic) => isComplete(statesIn(topic)),
  });
  const [round, ...others] = open;
  const tests = pastTests(attempts).slice(0, SHOWN_TESTS);
  const nameOf = (key: string) => (key === 'all' ? t('lid.mixed') : key === 'mistakes' ? t('lid.mistakesRound') : isTopic(key) ? t(`lid.topics.${key}`) : key);
  const current = round?.key ?? where.place;
  const first = where.first && !round;
  const before = where.before.filter((topic) => topic !== current);
  const more = [
    ...others.map(({ key }) => ({ key, label: nameOf(key) })),
    ...(open.some(({ key }) => key === 'all') ? [] : [{ key: 'all', label: t('lid.mixed') }]),
    ...(mistakes > 0 && !open.some(({ key }) => key === 'mistakes') ? [{ key: 'mistakes', label: t('lid.onlyMistakes', { total: mistakes }) }] : []),
  ];

  return (
    <div data-hue="civics">
      <Sheet width="home" className="pb-24">
        <h1 lang="de" className="sr-only">{t('lid.title')}</h1>
        {/* Two columns on a laptop, as on the A1 home page: where you are and how far, and beside it the topics and the test. */}
        <div className="grid gap-4 wide:gap-5 two:grid-cols-[26rem_minmax(0,1fr)] two:items-start">
          <div ref={rail} className="rail grid gap-4 wide:grid-cols-12 wide:gap-5 two:grid-cols-1">
            <ContinueCard
              className="wide:col-span-7 two:col-span-1"
              label={t(first ? 'home.startHere' : 'home.leftOff')}
              title={current && nameOf(current)}
              states={current && isTopic(current) ? statesIn(current) : undefined}
              round={round}
              hue="civics"
              action={(
                <Button look="primary" onClick={() => current && practise(current)}>
                  {t(first ? 'common.start' : 'common.continue')}<ArrowRightIcon size={18} weight="bold" aria-hidden />
                </Button>
              )}
            >
              {before.length > 0 && (
                <MoreLinks label={t('home.before')}>
                  {before.map((topic) => <button key={topic} type="button" onClick={() => practise(topic)} className="chip">{nameOf(topic)}</button>)}
                </MoreLinks>
              )}
              {more.length > 0 && (
                <MoreLinks label={t('lid.other')}>
                  {more.map(({ key, label }) => <button key={key} type="button" onClick={() => practise(key)} className="chip">{label}</button>)}
                </MoreLinks>
              )}
            </ContinueCard>

            <section aria-label={t('home.overall')} className="card flex flex-col wide:col-span-5 two:col-span-1">
              <p className="flex flex-wrap items-end gap-x-3 gap-y-1">
                <span className="font-display text-[clamp(5rem,21vw,7.5rem)] leading-[0.78] font-bold tracking-[-0.055em] tabular-nums">{number(count.right)}</span>
                {' '}
                <span className="pb-1 text-lg leading-tight font-semibold">{t('home.right')}</span>
              </p>
              <p className="mt-4 text-sm text-muted tabular-nums">{t('lid.total', { count: count.total })}</p>
              {isBegun(all) && <div className="mt-5"><Bar states={all} label={text(all)} className="h-3" /></div>}
              <p className="mt-auto pt-6 text-aside text-muted">
                {answered >= ENOUGH_ANSWERS ? t('lid.estimate', { ...civicsTest, right: expectedRight(known, answered) }) : t('lid.noEstimate', civicsTest)}
              </p>
            </section>
          </div>

          <div className="grid gap-4 wide:grid-cols-12 wide:gap-5 two:grid-cols-1">
            <Card label={t('lid.topicsTitle')} hue="civics" tint className="wide:col-span-7 two:col-span-1">
              <ol className="grid gap-1.5">
                {topics.map((topic) => (
                  <li key={topic}>
                    <ProgressRow name={nameOf(topic)} states={statesIn(topic)} current={topic === current} go={() => practise(topic)} aside={open.some(({ key }) => key === topic) ? t('common.roundOpen') : undefined} />
                  </li>
                ))}
              </ol>
            </Card>

            {/* Beside the topics while the page has one column, side by side under them once it has two. */}
            <div className="grid content-start gap-4 wide:col-span-5 wide:gap-5 two:col-span-1 two:grid-cols-2 two:content-stretch">
              <Test attempts={attempts} />
              {tests.length > 0 && <Results tests={tests} />}
              <Facts complete className={tests.length > 0 ? 'two:col-span-2' : ''} />
            </div>
          </div>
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
        <div className="grid gap-4"><Note tone="info" boxed>{t('lid.missing')}</Note><Facts complete={false} /></div>
      </Page>
    );
  }
  return <Home attempts={attempts} />;
}
