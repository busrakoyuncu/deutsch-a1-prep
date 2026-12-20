import { ArrowRightIcon, CaretRightIcon } from '@phosphor-icons/react';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useBlueprint } from '@/content/exam';
import { mocks } from '@/content/mocks';
import type { ExamPart } from '@/content/schema';
import { estimateScore } from '@/core/mastery';
import { sittingsOf } from '@/core/mock';
import { levelCheck } from '@/core/suggest';
import { countStates, isBegun, isComplete, whereLeftOff } from '@/core/states';
import { useProgress, type Progress } from '@/db/progress';
import { MockRow } from '@/features/mock/MockRow';
import { runOf, runsStore } from '@/features/mock/store';
import { partsOf, skillsOf, trainers, usePartStates } from '@/features/part/parts';
import { roundOf, useOpenRounds, useStartRound } from '@/features/round/store';
import { useLanguage } from '@/i18n';
import { Bar, useCountText } from '@/ui/Bar';
import { Button } from '@/ui/Button';
import { ContinueCard, MoreLinks } from '@/ui/ContinueCard';
import { hueOf } from '@/ui/hue';
import { Sheet, usePageTitle } from '@/ui/Page';
import { ProgressRow } from '@/ui/ProgressRow';
import { useRail } from '@/ui/useRail';
import { useRange } from '@/ui/useRange';

function Home({ progress }: { progress: Progress }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const navigate = useNavigate();
  const blueprint = useBlueprint();
  const range = useRange();
  const text = useCountText();
  const statesIn = usePartStates(progress);
  const open = useOpenRounds();
  const start = useStartRound(progress);
  const rail = useRail();
  usePageTitle(t('nav.exam'));

  const skills = skillsOf(blueprint);
  const parts = partsOf(blueprint);
  const all = parts.flatMap(statesIn);
  const count = countStates(all);
  const where = whereLeftOff({
    places: parts,
    // A level check and a mock exam belong to no part: neither their answers nor their open rounds say where you were working.
    visits: progress.attempts.filter(({ mode }) => mode === 'practice').map(({ examPart, at }) => ({ place: examPart, at })),
    open: open.filter((round) => !round.check).map((round) => round.part),
    complete: (part) => isComplete(statesIn(part)),
  });
  const [round, ...others] = open;
  // A part with an open round is listed once, as a round to continue.
  const before = where.before.filter((part) => !open.some((other) => other.part === part));
  const nameOf = (part: ExamPart) => t(`parts.${part}.name`);
  // Mock exams: which are begun, and the latest result of each.
  const runs = runsStore.use();
  const sittings = sittingsOf(progress.attempts, mocks, blueprint);
  const exams = mocks.map((mock, i) => ({ id: mock.id, name: t('mock.name', { number: i + 1 }), open: runOf(runs, mock.id)?.finished === false, sitting: sittings.find((sitting) => sitting.mock === mock.id) }));
  const openExams = exams.filter((exam) => exam.open);
  // The introduction has no rounds. It is written on its own page.
  const go = (part: ExamPart) => (part === 'P1' ? void navigate('/part/P1') : start(part));

  const { low, high, outOf, total } = estimateScore(blueprint, progress.attempts);
  // Both providers require the same 36 raw points. At Goethe they are reported as 60 of 100.
  const pass = blueprint.conversion ? Math.ceil(blueprint.pass / blueprint.conversion.factor - 0.5) : blueprint.pass;
  const checkItems = levelCheck.steps.reduce((sum, { items }) => sum + items, 0);
  const offerCheck = outOf === 0 && !open.some(({ check }) => check);

  const first = where.first && !round;
  const current = round && !round.check ? round.part : round ? undefined : where.place;
  const row = (part: ExamPart) => (
    <li key={part}>
      <ProgressRow name={nameOf(part)} states={statesIn(part)} current={part === current} to={`/part/${part}`} aside={roundOf(open, part) ? t('common.roundOpen') : undefined} barClass="w-8 min-[22.5rem]:w-12 md:w-20 two:w-12" />
    </li>
  );

  return (
    <Sheet width="home" className="pb-24">
      {/* The page has no title on screen: the tab says where you are. For a screen reader the same name is the title. */}
      <h1 className="sr-only">{t('nav.exam')}</h1>
      {/* Two columns on a laptop: where you are and how far, and beside it the exam, skill by skill. */}
      <div className="grid gap-4 wide:gap-5 two:grid-cols-[26rem_minmax(0,1fr)] two:items-start">
        <div ref={rail} className="rail grid gap-4 wide:grid-cols-12 wide:gap-5 two:grid-cols-1">
          <ContinueCard
            className="wide:col-span-7 two:col-span-1"
            label={t(first ? 'home.startHere' : 'home.leftOff')}
            title={round?.check ? t('check.title') : where.place && nameOf(round?.part ?? where.place)}
            tag={current && hueOf(current) !== 'stone' ? <span lang="de">{t(`parts.${current}.de`)}</span> : undefined}
            states={current && statesIn(current)}
            round={round}
            hue={current ? hueOf(current) : undefined}
            action={(
              <Button look="primary" onClick={() => (round ? start(round.key) : where.place && go(where.place))}>
                {t(first ? 'common.start' : 'common.continue')}<ArrowRightIcon size={18} weight="bold" aria-hidden />
              </Button>
            )}
          >
            {offerCheck && (
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                <button type="button" onClick={() => start('check')} className="chip">{t('check.start')}</button>
                <span>{t('check.text', { items: checkItems, count: levelCheck.minutes })}</span>
              </p>
            )}
            {before.length > 0 && (
              <MoreLinks label={t('home.before')}>
                {before.map((part) => <Link key={part} to={`/part/${part}`} className="chip">{nameOf(part)}</Link>)}
              </MoreLinks>
            )}
            {others.length + openExams.length > 0 && (
              <MoreLinks label={t('home.alsoOpen')}>
                {others.map((other) => <button key={other.key} type="button" onClick={() => start(other.key)} className="chip">{other.check ? t('check.title') : nameOf(other.part)}</button>)}
                {openExams.map((exam) => <Link key={exam.id} to={`/mock/${exam.id}`} className="chip">{exam.name}</Link>)}
              </MoreLinks>
            )}
          </ContinueCard>

          <section aria-label={t('home.overall')} className="card flex flex-col wide:col-span-5 two:col-span-1">
            <p className="flex flex-wrap items-end gap-x-3 gap-y-1">
              <span className="font-display text-[clamp(5rem,21vw,7.5rem)] leading-[0.78] font-bold tracking-[-0.055em] tabular-nums">{number(count.right)}</span>
              {' '}
              <span className="pb-1 text-lg leading-tight font-semibold">{t('home.right')}</span>
            </p>
            <p className="mt-4 text-sm text-muted tabular-nums">{t('home.total', { count: count.total })}</p>
            {isBegun(all) && <div className="mt-5" style={{ '--hue': 'var(--ink)' } as CSSProperties}><Bar states={all} label={text(all)} className="h-3" /></div>}
            <p className="mt-auto pt-6 text-aside text-muted">
              {outOf === 0 ? t('home.noEstimate', { total, pass }) : t(outOf === total ? 'home.estimate' : 'home.estimatePart', { range: range(low, high), outOf, total, pass })}
            </p>
            <p className="mt-4"><Link to="/guide" className="chip">{t('home.guide')}<CaretRightIcon size={14} weight="bold" aria-hidden /></Link></p>
          </section>
        </div>

        <div className="grid gap-4 wide:gap-5">
          {/* The four skills are the face of the page: each German name large, in its own colour, with its parts beside it. */}
          {skills.map((skill) => {
            const own = skill.parts.flatMap(statesIn);
            return (
              <section key={skill.id} data-hue={skill.id} aria-labelledby={`skill-${skill.id}`} className="card card-tint md:flex md:gap-5">
                <div className="flex shrink-0 flex-col md:w-58">
                  <h2 id={`skill-${skill.id}`}>
                    <span lang="de" className="block font-display text-[clamp(2.75rem,14.5vw,3.5rem)] leading-[0.9] font-bold tracking-[-0.045em] text-hue md:text-[3.25rem]">{skill.name}</span>
                    {' '}
                    <span className="mt-2 block text-aside font-normal tracking-normal text-muted">{t(`home.skills.${skill.id as 'hoeren'}`)}</span>
                  </h2>
                  {/* The bar of a skill comes with its first answer. Before that only a screen reader is told how it stands. */}
                  {isBegun(own) ? <div className="mt-4 md:mt-auto md:pt-5"><Bar states={own} label={text(own)} className="h-3" /></div> : <p className="sr-only">{text(own)}</p>}
                </div>
                <ol className="mt-4 grid min-w-0 flex-1 content-start gap-1.5 md:mt-0">{skill.parts.map(row)}</ol>
              </section>
            );
          })}

          {/* The whole exam in one go. It stands after the skills it is made of. */}
          {exams.length > 0 && (
            <section aria-labelledby="mocks" data-hue="stone" className="card md:flex md:gap-5">
              <div className="shrink-0 md:w-58">
                <h2 id="mocks" className="label">{t('mock.title')}</h2>
                <p className="mt-2 text-aside text-muted">{t('mock.homeText')}</p>
              </div>
              <ol className="mt-4 grid min-w-0 flex-1 content-start gap-1.5 md:mt-0">
                {exams.map((exam) => <li key={exam.id}><MockRow {...exam} /></li>)}
              </ol>
            </section>
          )}

          <section aria-labelledby="trainers" data-hue="stone" className="card md:flex md:gap-5">
            <div className="shrink-0 md:w-58">
              <h2 id="trainers" className="label">{t('home.trainers')}</h2>
              <p className="mt-2 text-aside text-muted">{t('home.trainersText')}</p>
            </div>
            <ol className="mt-4 grid min-w-0 flex-1 content-start gap-1.5 md:mt-0">{trainers.map(row)}</ol>
          </section>
        </div>
      </div>
    </Sheet>
  );
}

export function StartPage() {
  const progress = useProgress();
  return progress ? <Home progress={progress} /> : null;
}
