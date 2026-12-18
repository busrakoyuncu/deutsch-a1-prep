import { ArrowRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useBlueprint } from '@/content/exam';
import type { ExamPart } from '@/content/schema';
import { estimateScore } from '@/core/mastery';
import { levelCheck } from '@/core/suggest';
import { countTiles, isComplete, whereAmI, type TileState } from '@/core/tiles';
import { useProgress, type Progress } from '@/db/progress';
import { lineOf, skillsOf, trainers, useDesktop, useTiles, type Skill } from '@/features/line/stations';
import { roundOf, useOpenRounds, useStartRound } from '@/features/session/store';
import { useLanguage } from '@/i18n';
import { Button } from '@/ui/Button';
import { HereCard, hereLink, HereLinks } from '@/ui/HereCard';
import { hueOf } from '@/ui/hue';
import { LineAcross, LineDown, type Stop, type Stretch } from '@/ui/Line';
import { Marker } from '@/ui/Marker';
import { Sheet, usePageTitle } from '@/ui/Page';
import { useRange } from '@/ui/useRange';

/** Four equal bars, because each skill is a quarter of the exam. Each fills with its share of whole tiles. */
function SkillBand({ skills, tiles }: { skills: Skill[]; tiles: (part: ExamPart) => TileState[] }) {
  const { t } = useTranslation();
  return (
    <ul aria-label={t('line.bySkill')} className="mt-7 grid grid-cols-4 gap-1">
      {skills.map((skill) => {
        const { whole, total } = countTiles(skill.parts.flatMap(tiles));
        return (
          <li key={skill.id} data-hue={skill.id}>
            <span aria-hidden className="block h-3 bg-track">
              {whole > 0 && <span className="keyline block h-full min-w-1 bg-hue" style={{ width: `${(whole / total) * 100}%` }} />}
            </span>
            <span lang="de" className="mt-1.5 block text-sm leading-tight">{skill.name}</span>
            <span className="sr-only">{t('line.share', { whole, total })}</span>
          </li>
        );
      })}
    </ul>
  );
}

function Home({ progress }: { progress: Progress }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const navigate = useNavigate();
  const blueprint = useBlueprint();
  const range = useRange();
  const desktop = useDesktop();
  const tiles = useTiles(progress);
  const open = useOpenRounds();
  const start = useStartRound(progress);
  usePageTitle(t('nav.exam'));

  const skills = skillsOf(blueprint);
  const line = lineOf(blueprint);
  const count = countTiles(line.flatMap(tiles));
  const where = whereAmI({
    line,
    visits: progress.attempts.map(({ examPart, at }) => ({ station: examPart, at })),
    open: open.map((round) => round.part),
    complete: (part) => isComplete(tiles(part)),
  });
  const [round, ...others] = open;
  // A station with an open round is listed once, as a round to continue.
  const before = where.before.filter((part) => !open.some((other) => other.part === part));
  const nameOf = (part: ExamPart) => t(`parts.${part}.name`);
  // The introduction has no rounds. It is written on its own page.
  const go = (part: ExamPart) => (part === 'P1' ? void navigate('/station/P1') : start(part));

  const { low, high, outOf, total } = estimateScore(blueprint, progress.attempts);
  // Both providers require the same 36 raw points. At Goethe they are reported as 60 of 100.
  const pass = blueprint.conversion ? Math.ceil(blueprint.pass / blueprint.conversion.factor - 0.5) : blueprint.pass;
  const checkItems = levelCheck.steps.reduce((sum, { items }) => sum + items, 0);

  const stopOf = (part: ExamPart): Stop => ({
    id: part,
    name: nameOf(part),
    tiles: tiles(part),
    here: part === where.station,
    to: `/station/${part}`,
    aside: roundOf(open, part) ? t('line.roundOpen') : undefined,
  });
  const stretches: Stretch[] = skills.map((skill) => ({
    id: skill.id,
    hue: skill.id,
    name: <><span lang="de">{skill.name}</span> <span className="font-normal text-muted">{t(`line.skills.${skill.id as 'hoeren'}`)}</span></>,
    stops: skill.parts.map(stopOf),
  }));
  const exam = (
    <Link to="/guide" className="-mx-2 flex min-h-11 flex-col justify-center px-2 py-1 press-row">
      <span className="font-semibold">{t('line.exam')}</span>
      <span className="text-sm text-muted">{t('line.examText', { total, pass })}</span>
    </Link>
  );
  const trainerStops = trainers.map(stopOf);
  const trainerName = <>{t('line.trainers')} <span className="font-normal text-muted">{t('line.trainersText')}</span></>;

  return (
    <Sheet width="home" className="pt-2 pb-24 desk:pt-6">
      <div className="grid gap-y-8 desk:grid-cols-[minmax(0,1fr)_26rem] desk:items-end desk:gap-x-16">
        <div>
          <h1 className="flex flex-wrap items-end gap-x-3 gap-y-1">
            <span className="font-display text-[clamp(3.75rem,14vw,6rem)] leading-[0.85] tabular-nums">{number(count.whole)}</span>
            <span className="pb-0.5 font-display text-xl leading-tight">{t('line.laid', { count: count.whole })}</span>
          </h1>
          <p className="mt-3 text-sm text-muted tabular-nums">{t('line.whole', { count: count.total })}</p>
          {!desktop && <SkillBand skills={skills} tiles={tiles} />}
          <p className="mt-7 max-w-[34rem] text-muted">
            {outOf === 0 ? t('line.noEstimate', { total, pass }) : t(outOf === total ? 'line.estimate' : 'line.estimatePart', { range: range(low, high), outOf, total, pass })}
          </p>
          {outOf === 0 && !open.some(({ check }) => check) && (
            <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-muted">
              <button type="button" onClick={() => start('check')} className={`${hereLink} text-base font-semibold`}>{t('check.start')}</button>
              <span>{t('check.text', { items: checkItems, count: levelCheck.minutes })}</span>
            </p>
          )}
        </div>

        <HereCard
          label={t(where.first && !round ? 'line.startHere' : 'line.here')}
          title={round?.check ? t('check.title') : where.station && nameOf(round?.part ?? where.station)}
          round={round}
          hue={round && !round.check ? hueOf(round.part) : undefined}
          action={(
            <Button look="primary" onClick={() => (round ? start(round.key) : where.station && go(where.station))}>
              {t(where.first && !round ? 'common.start' : 'common.continue')}<ArrowRightIcon size={18} weight="bold" aria-hidden />
            </Button>
          )}
        >
          {before.length > 0 && (
            <HereLinks label={t('line.before')}>
              {before.map((part) => <Link key={part} to={`/station/${part}`} className={hereLink}>{nameOf(part)}</Link>)}
            </HereLinks>
          )}
          {others.length > 0 && (
            <HereLinks label={t('line.alsoOpen')}>
              {others.map((other) => <button key={other.key} type="button" onClick={() => start(other.key)} className={hereLink}>{other.check ? t('check.title') : nameOf(other.part)}</button>)}
            </HereLinks>
          )}
        </HereCard>
      </div>

      <div className="mt-12 desk:mt-16">
        {desktop ? <LineAcross stretches={stretches} end={exam} /> : <LineDown stretches={stretches} end={exam} />}
      </div>

      <div className="mt-12 desk:mt-16 desk:max-w-[50%]">
        {desktop ? (
          <>
            <h2 className="mb-3 flex items-center gap-2 text-base leading-6"><Marker hue="stone" /><span>{trainerName}</span></h2>
            <LineAcross stretches={trainerStops.map((stop) => ({ id: stop.id, hue: 'stone', stops: [stop] }))} />
          </>
        ) : <LineDown stretches={[{ id: 'trainers', hue: 'stone', name: trainerName, stops: trainerStops }]} />}
      </div>
    </Sheet>
  );
}

export function StartPage() {
  const progress = useProgress();
  return progress ? <Home progress={progress} /> : null;
}
