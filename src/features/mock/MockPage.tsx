import { ArrowRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useBlueprint } from '@/content/exam';
import { mockById, mocks } from '@/content/mocks';
import type { MockExam } from '@/content/schema';
import { sectionName, sectionsOf, sittingsOf } from '@/core/mock';
import { useProgress, type Progress } from '@/db/progress';
import { useLanguage } from '@/i18n';
import { StateMark } from '@/ui/Bar';
import { Button, buttonClass } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { hueOf } from '@/ui/hue';
import { Marker } from '@/ui/Marker';
import { BackLink, Sheet, usePageTitle } from '@/ui/Page';
import { PassBar } from './PassBar';
import { startRun, useRun } from './store';

/** The page of one mock exam: what it is, its three sections, the one button that starts or continues it, and the results so far. */
function Hub({ mock, progress }: { mock: MockExam; progress: Progress }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const navigate = useNavigate();
  const blueprint = useBlueprint();
  const run = useRun(mock.id);
  const sections = sectionsOf(blueprint, mock);
  const sittings = sittingsOf(progress.attempts, [mock], blueprint);
  const name = t('mock.name', { number: mocks.indexOf(mock) + 1 });
  usePageTitle(name);

  const open = run && !run.finished ? run : undefined;
  const to = `/mock/${mock.id}/run`;
  const begin = () => {
    startRun(mock.id, sections.length);
    void navigate(to);
  };
  const arrow = <ArrowRightIcon size={18} weight="bold" aria-hidden />;

  return (
    <Sheet className="grid gap-4 pb-24 wide:gap-5">
      <div><BackLink to="/exam">{t('common.overview')}</BackLink></div>
      <div className="card md:p-10">
        <h1>{name}</h1>
        <p className="mt-3 text-muted">{t('mock.what', { count: sections.length })}</p>
        <ol className="mt-7 grid gap-1.5">
          {sections.map((section, i) => {
            const done = open !== undefined && i < open.section;
            return (
              <li key={section.id} className="flex min-h-14 items-center gap-3 rounded-row bg-inset px-4 py-2.5">
                {done ? <StateMark state="right" /> : <Marker hue={hueOf(section.steps[0]?.part)} />}
                <span className="min-w-0 flex-1">
                  <span lang="de" className="block leading-snug font-semibold">{sectionName(section)}</span>
                  <span className="block text-sm text-muted tabular-nums">{t(section.clock ? 'mock.sectionClock' : 'mock.sectionFree', { points: section.points, count: section.minutes })}</span>
                </span>
                {done && <span className="shrink-0 text-sm text-muted">{t('mock.handedIn')}</span>}
                {open?.section === i && <span className="shrink-0 rounded-full bg-ink px-2.5 py-1 text-xs leading-none font-semibold text-paper">{t('mock.next')}</span>}
              </li>
            );
          })}
        </ol>
        <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2">
          {open ? (
            <Link to={to} className={buttonClass('primary')}>{t('mock.continue')}{arrow}</Link>
          ) : run ? (
            <>
              <Link to={to} className={buttonClass('primary')}>{t('mock.result')}{arrow}</Link>
              <button type="button" onClick={begin} className="chip">{t('mock.again')}</button>
            </>
          ) : (
            <Button look="primary" onClick={begin}>{t(sittings.length > 0 ? 'mock.again' : 'mock.start')}{arrow}</Button>
          )}
        </div>
      </div>

      {sittings.length > 0 && (
        <Card label={t('mock.results')}>
          <ul className="grid gap-1.5">
            {sittings.map((sitting, i) => (
              <li key={sitting.run} className="rounded-row bg-inset px-4 pt-3">
                <p className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <span className="font-semibold tabular-nums">{t('common.pointsOf', { points: number(sitting.result.reported), max: sitting.result.reportedTotal })}</span>
                  {i === 0 && sittings.length > 1 && <span className="text-sm text-muted">{t('mock.latest')}</span>}
                </p>
                <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted tabular-nums">
                  {sitting.result.modules.map((module) => <span key={module.id}><span lang="de">{module.name}</span> {number(module.points)}</span>)}
                </p>
                <div className="mt-3 pb-1"><PassBar result={sitting.result} pass={blueprint.pass} className="h-2" /></div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card label={t('mock.know')}>
        <ul className="grid gap-2.5">
          {[t('mock.knowPlays'), t('mock.knowMarks'), t('mock.knowRating'), t('mock.knowClock')].map((text) => (
            <li key={text} className="flex gap-3">
              <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-ink" />
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </Card>
    </Sheet>
  );
}

export function MockPage() {
  const { id = '' } = useParams();
  const mock = mockById(id);
  const progress = useProgress();
  if (!mock) return <Navigate to="/exam" replace />;
  return progress ? <Hub key={mock.id} mock={mock} progress={progress} /> : null;
}
