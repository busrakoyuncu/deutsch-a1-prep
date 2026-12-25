import { ArrowRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useBlueprint } from '@/content/exam';
import { exerciseById } from '@/content/loader';
import { mocks } from '@/content/mocks';
import type { MockExam } from '@/content/schema';
import { mostLost, pointsByPart, sectionName, type MockSection } from '@/core/mock';
import { scoreExam } from '@/core/scoring';
import { isSpeaking } from '@/core/speaking';
import { stateOf } from '@/core/states';
import type { Progress } from '@/db/progress';
import { Mistakes } from '@/features/round/Mistakes';
import { useStartRound } from '@/features/round/store';
import { useLanguage } from '@/i18n';
import { ShareBar } from '@/ui/Bar';
import { Button, buttonClass } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Note } from '@/ui/Note';
import { RoundEnd } from '@/ui/RoundEnd';
import { PassBar } from './PassBar';
import type { MockRun } from './store';

/** The end of a mock exam: the total against the pass mark, the four skills, the time, and every exercise that lost points. */
export function MockResult({ mock, run, sections, progress }: { mock: MockExam; run: MockRun; sections: MockSection[]; progress: Progress }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const navigate = useNavigate();
  const blueprint = useBlueprint();
  const start = useStartRound(progress);
  const steps = sections.flatMap((section) => section.steps);
  const points = pointsByPart(steps, (id) => run.results[id]?.points);
  const result = scoreExam(blueprint, points);
  const name = t('mock.name', { number: mocks.indexOf(mock) + 1 });

  const mistakes = steps.flatMap((step) => {
    const exercise = exerciseById(step.exercise ?? '');
    const marked = run.results[step.id];
    // A message is rarely worth full points, and its samples were shown when it was rated.
    if (!exercise || !marked || exercise.type === 'message') return [];
    const missed = isSpeaking(exercise) ? stateOf({ ...marked, selfRated: true }) !== 'right' : marked.points < marked.maxPoints;
    return missed ? [exercise] : [];
  });

  // The way on: the part that lost the most points.
  const weakest = mostLost(blueprint, points);
  const practise = weakest && (() => (weakest === 'P1' ? void navigate('/part/P1') : start(weakest)));
  const arrow = <ArrowRightIcon size={18} weight="bold" aria-hidden />;
  const minutes = (seconds: number) => Math.max(1, Math.round(seconds / 60));

  return (
    <RoundEnd
      page={name}
      where={name}
      title={t('common.pointsOf', { points: number(result.reported), max: result.reportedTotal })}
      result={<p>{t(result.passed ? 'mock.passed' : 'mock.notYet', { pass: blueprint.pass })} {t('mock.selfRated')}</p>}
      main={practise && weakest
        ? <Button look="primary" onClick={practise}>{t('mock.practise')}{arrow}</Button>
        : <Link to="/exam" className={buttonClass('primary')}>{t('common.overview')}{arrow}</Link>}
      more={practise && <Link to="/exam" className="chip">{t('common.overview')}</Link>}
      below={(
        <>
          <Card label={t('mock.bySkill')}>
            <ul className="grid gap-7">
              {blueprint.blocks.flatMap((block) => block.modules).map((module) => {
                const scored = result.modules.find((one) => one.id === module.id);
                if (!scored) return null;
                return (
                  <li key={module.id} data-hue={module.id}>
                    <p className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <span lang="de" className="font-display text-3xl leading-none font-bold tracking-[-0.04em] text-hue">{module.name}</span>
                      <span className="font-semibold tabular-nums">{t('common.pointsOf', { points: number(scored.points), max: scored.max })}</span>
                    </p>
                    {scored.points > 0 && <div className="mt-3 flex"><ShareBar share={scored.points / scored.max} className="h-3 w-full" /></div>}
                    <ul className="mt-3 grid gap-1 text-aside text-muted">
                      {module.parts.map((part) => (
                        <li key={part.id} className="flex justify-between gap-4">
                          <span>{t(`parts.${part.id}.name`)}</span>
                          <span className="shrink-0 tabular-nums">{t('common.pointsOf', { points: number(Math.min(points[part.id] ?? 0, part.points)), max: part.points })}</span>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card label={t('mock.time')}>
            <ul className="grid gap-1.5">
              {sections.map((section, i) => (
                <li key={section.id} className="flex flex-wrap justify-between gap-x-4">
                  <span lang="de" className="font-semibold">{sectionName(section)}</span>
                  <span className="text-muted tabular-nums">
                    {section.clock ? t('mock.timeOf', { count: minutes(run.seconds[i] ?? 0), given: section.minutes }) : t('mock.timeFree', { count: minutes(run.seconds[i] ?? 0) })}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
          <Mistakes exercises={mistakes} />
        </>
      )}
    >
      <div className="mt-7"><PassBar result={result} pass={blueprint.pass} /></div>
      {weakest && <p className="mt-3">{t('mock.lostMost', { part: t(`parts.${weakest}.name`) })}</p>}
      {run.saveFailed && <div className="mt-6"><Note tone="error" boxed>{t('common.saveFailed')}</Note></div>}
    </RoundEnd>
  );
}
