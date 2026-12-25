import { ArrowRightIcon } from '@phosphor-icons/react';
import i18n from 'i18next';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router';
import { useBlueprint } from '@/content/exam';
import { practiceItems } from '@/content/loader';
import { drillRules, examPartIds, topics, type ExamPart } from '@/content/schema';
import { studyOf } from '@/content/study';
import { weakSpots } from '@/core/mastery';
import { partPointsOf } from '@/core/scoring';
import { rounds } from '@/core/suggest';
import { isBegun, statesFor, statesOf, type ExerciseState } from '@/core/states';
import { useProgress, type Progress } from '@/db/progress';
import { IntroductionForm, IntroductionSentences, IntroductionSpeaking } from '@/features/part/IntroductionForm';
import { roundOf, useOpenRounds, useStartRound } from '@/features/round/store';
import { useLanguage } from '@/i18n';
import { Bar, Legend, StateMark, RoundBar, useCountText } from '@/ui/Bar';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Mixed } from '@/ui/German';
import { hueOf } from '@/ui/hue';
import { Marker } from '@/ui/Marker';
import { BackLink, Sheet, usePageTitle } from '@/ui/Page';
import { ProgressRow } from '@/ui/ProgressRow';
import { Explained } from './Explained';
import { groupIds } from './GroupPage';
import { Notes } from './Notes';
import { exists, usePartStates } from './parts';
import { Study } from './Study';

/** Vocabulary by topic, grammar by rule: each with its own bar. A row opens the topic or rule, with its study material and its own round. */
function Groups({ part, progress }: { part: 'vocab' | 'grammar'; progress: Progress }) {
  const { t } = useTranslation();
  const open = useOpenRounds();
  const states = statesOf(progress.attempts);
  const groups = (part === 'vocab'
    ? topics.map((topic) => ({ id: topic as string, name: t(`topics.${topic}`), why: undefined as string | undefined }))
    : drillRules.map((rule) => ({ id: rule as string, name: t(`rules.${rule}.name`), why: t(`rules.${rule}.why`) }))
  ).map((group) => ({ ...group, ids: groupIds(part, group.id) })).filter((group) => group.ids.length > 0);
  return (
    <Card label={t(part === 'vocab' ? 'partPage.topics' : 'partPage.rules')}>
      <ul className="grid gap-1.5">
        {groups.map((group) => {
          const key = `${part}:${group.id}`;
          const begun = open.some((round) => round.key === key);
          return (
            <li key={group.id}>
              <ProgressRow
                name={<Mixed text={group.name} />}
                states={statesFor(group.ids, states)}
                to={`/part/${part}/${group.id}`}
                aside={(begun || group.why) && <>{begun && t('common.roundOpen')}{begun && group.why && ' · '}{group.why && <Mixed text={group.why} />}</>}
                barClass="w-12 md:w-40"
              />
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** Every form or message with its own mark. A row opens exactly that one. */
function Singles({ part, progress }: { part: 'S1' | 'S2'; progress: Progress }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const open = useOpenRounds();
  const start = useStartRound(progress);
  const states = statesOf(progress.attempts);
  const detail = (id: string) => {
    if (open.some(({ key }) => key === `${part}:${id}`)) return t('partPage.begun');
    const last = progress.attempts.filter((attempt) => attempt.exerciseId === id).sort((a, b) => b.at - a.at)[0];
    return last && t('partPage.last', { points: number(last.points), max: last.maxPoints });
  };
  return (
    <Card label={t(`partPage.all.${part}`)}>
      <ul className="grid gap-1.5">
        {practiceItems(part).map((item) => {
          const state: ExerciseState = states.get(item.id) ?? 'open';
          return (
            <li key={item.id}>
              <button type="button" onClick={() => start(`${part}:${item.id}`)} className="row">
                <StateMark state={state} />
                <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4">
                  <span><span lang="de" className="font-semibold">{'title' in item ? item.title : item.id}</span><span className="sr-only">, {t(`states.${state}`)}. </span></span>
                  <span className="text-sm text-muted tabular-nums">{detail(item.id)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function Part({ part, progress }: { part: ExamPart; progress: Progress }) {
  const { t } = useTranslation();
  const blueprint = useBlueprint();
  const text = useCountText();
  const states = usePartStates(progress)(part);
  const open = useOpenRounds();
  const start = useStartRound(progress);
  const hue = hueOf(part);
  const name = t(`parts.${part}.name`);
  usePageTitle(name);

  const round = roundOf(open, part);
  const size = rounds[part];
  const points = partPointsOf(blueprint, part);
  const weak = weakSpots(progress.attempts.filter((attempt) => attempt.examPart === part)).filter(({ tag }) => i18n.exists(`tags.${tag}`));
  const grouped = part === 'vocab' || part === 'grammar';

  const action = size && (
    <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
      <Button look="primary" onClick={() => start(round?.key ?? part)}>
        {t(round ? 'partPage.continue' : 'partPage.start')}<ArrowRightIcon size={18} weight="bold" aria-hidden />
      </Button>
      {round && round.total > 1 ? (
        <span className="flex items-center"><RoundBar done={round.done} total={round.total} /></span>
      ) : (
        <span className="text-sm text-muted">{t(part === 'vocab' ? 'partPage.words' : 'partPage.round', { count: size.items, minutes: size.minutes })}</span>
      )}
    </div>
  );

  return (
    <div data-hue={hue}>
      <Sheet className="grid gap-4 pb-24 wide:gap-5">
        <div><BackLink to="/exam">{t('common.overview')}</BackLink></div>
        <div className="card card-tint md:p-10">
          <p className="flex items-center gap-2 font-semibold"><Marker hue={hue} /><span lang="de">{t(`parts.${part}.de`)}</span></p>
          <h1 className="mt-3">{name}</h1>
          <p className="mt-3 text-muted">
            {t(`parts.${part}.what`)} {points > 0 ? t('partPage.weight', { points, total: blueprint.rawTotal }) : t('partPage.noWeight')}
          </p>
          <div className="mt-7">
            {isBegun(states) && <div className="mb-3"><Bar states={states} label={text(states)} className="h-3" /></div>}
            <Legend states={states} right={part === 'P1' ? t('states.written') : undefined} />
          </div>
          {action}
        </div>

        {grouped && <Groups part={part} progress={progress} />}

        {part === 'P1' && (
          <>
            <div className="card"><IntroductionForm /></div>
            <IntroductionSentences />
            <IntroductionSpeaking />
          </>
        )}

        {weak.length > 0 && (
          <Card label={t('partPage.weak')}>
            <ul className="grid gap-1.5">
              {weak.map(({ tag, count }) => (
                <li key={tag} className="flex flex-wrap items-baseline justify-between gap-x-4 rounded-row bg-inset px-4 py-3"><span><Mixed text={t(`tags.${tag}` as 'tags.form.number')} /></span><span className="text-sm text-muted tabular-nums">{t('partPage.times', { count })}</span></li>
              ))}
            </ul>
          </Card>
        )}

        <Explained places={[part]} />
        <Notes part={part} />
        {(part === 'S1' || part === 'S2') && <Singles part={part} progress={progress} />}
        <Study sheet={studyOf(part)} />
      </Sheet>
    </div>
  );
}

const isPart = (part: string | undefined): part is ExamPart => (examPartIds as readonly string[]).includes(part ?? '') && exists(part as ExamPart);

export function PartPage() {
  const { part } = useParams();
  const progress = useProgress();
  if (!isPart(part)) return <Navigate to="/exam" replace />;
  return progress ? <Part key={part} part={part} progress={progress} /> : null;
}

