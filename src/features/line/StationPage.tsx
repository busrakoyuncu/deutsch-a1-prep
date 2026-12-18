import { ArrowRightIcon } from '@phosphor-icons/react';
import i18n from 'i18next';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, useParams } from 'react-router';
import { useBlueprint } from '@/content/exam';
import { practiceItems } from '@/content/loader';
import { drillRules, examPartIds, topics, type ExamPart } from '@/content/schema';
import { weakSpots } from '@/core/mastery';
import { partPointsOf } from '@/core/scoring';
import { rounds } from '@/core/suggest';
import { tilesOf, tileStates, type TileState } from '@/core/tiles';
import { useProgress, type Progress } from '@/db/progress';
import { IntroductionForm, IntroductionSentences } from '@/features/practice/IntroductionForm';
import { roundOf, useOpenRounds, useStartRound } from '@/features/session/store';
import { useLanguage } from '@/i18n';
import { Button } from '@/ui/Button';
import { hueOf } from '@/ui/hue';
import { Marker } from '@/ui/Marker';
import { Accent, BackLink, Sheet, usePageTitle } from '@/ui/Page';
import { Legend, RoundSquares, TileRow, TileWall, useTileText } from '@/ui/Tiles';
import { Notes } from './Notes';
import { exists, useTiles } from './stations';

const rowLook = '-mx-2 flex min-h-14 w-[calc(100%+1rem)] flex-col justify-center gap-1.5 px-2 py-2 text-left press-row md:flex-row md:items-center md:gap-6';
const SectionHead = ({ children }: { children: ReactNode }) => <h2 className="mt-12 border-t-[1.5px] border-ink pt-3">{children}</h2>;

/** Vocabulary by topic, word order by rule: each with its own row of tiles. A row starts a round of only that. */
function Groups({ part, progress }: { part: 'vocab' | 'grammar'; progress: Progress }) {
  const { t } = useTranslation();
  const text = useTileText();
  const open = useOpenRounds();
  const start = useStartRound(progress);
  const states = tileStates(progress.attempts);
  const items = practiceItems(part);
  const groups = (part === 'vocab'
    ? topics.map((topic) => ({ id: topic as string, name: t(`topics.${topic}`), why: undefined as string | undefined, ids: items.filter((item) => item.topic === topic).map((item) => item.id) }))
    : drillRules.map((rule) => ({ id: rule as string, name: t(`rules.${rule}.name`), why: t(`rules.${rule}.why`), ids: items.filter((item) => 'rule' in item && item.rule === rule).map((item) => item.id) }))
  ).filter((group) => group.ids.length > 0);
  const all = tilesOf(items.map((item) => item.id), states);
  return (
    <section aria-labelledby="groups">
      <SectionHead><span id="groups">{t(part === 'vocab' ? 'station.topics' : 'station.rules')}</span></SectionHead>
      <ul className="mt-1">
        {groups.map((group) => {
          const tiles = tilesOf(group.ids, states);
          return (
            <li key={group.id}>
              <button type="button" onClick={() => start(`${part}:${group.id}`)} className={rowLook}>
                <span className="leading-snug md:w-72 md:shrink-0">
                  <span className="font-semibold">{group.name}</span>
                  {open.some(({ key }) => key === `${part}:${group.id}`) && <span className="text-muted"> · {t('line.roundOpen')}</span>}
                  {group.why && <span className="block text-sm text-muted">{group.why}</span>}
                </span>
                <TileRow tiles={tiles} label={text(tiles)} className="md:flex-1" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-4"><Legend tiles={all} /></div>
    </section>
  );
}

/** Every form or message with its own tile. A row opens exactly that one. */
function Singles({ part, progress }: { part: 'S1' | 'S2'; progress: Progress }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const open = useOpenRounds();
  const start = useStartRound(progress);
  const states = tileStates(progress.attempts);
  const detail = (id: string) => {
    if (open.some(({ key }) => key === `${part}:${id}`)) return t('station.begun');
    const last = progress.attempts.filter((attempt) => attempt.exerciseId === id).sort((a, b) => b.at - a.at)[0];
    return last && t('station.last', { points: number(last.points), max: last.maxPoints });
  };
  return (
    <section aria-labelledby="singles">
      <SectionHead><span id="singles">{t(`station.all.${part}`)}</span></SectionHead>
      <ul className="mt-1">
        {practiceItems(part).map((item) => {
          const state: TileState = states.get(item.id) ?? 'open';
          return (
            <li key={item.id}>
              <button type="button" onClick={() => start(`${part}:${item.id}`)} className="-mx-2 flex min-h-14 w-[calc(100%+1rem)] items-center gap-3 px-2 py-2 text-left press-row">
                <span aria-hidden className="tile size-3.5 shrink-0" data-state={state} />
                <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-4">
                  <span><span lang="de" className="font-semibold">{'title' in item ? item.title : item.id}</span><span className="sr-only">, {t(`tiles.${state}`)}. </span></span>
                  <span className="text-sm text-muted tabular-nums">{detail(item.id)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Station({ part, progress }: { part: ExamPart; progress: Progress }) {
  const { t } = useTranslation();
  const blueprint = useBlueprint();
  const text = useTileText();
  const tiles = useTiles(progress)(part);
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
        {t(round ? 'station.continue' : 'station.start')}<ArrowRightIcon size={18} weight="bold" aria-hidden />
      </Button>
      {round && round.total > 1 ? (
        <span className="flex items-center"><RoundSquares marks={round.marks} total={round.total} current={round.marks.length} /><span className="sr-only">{t('line.done', { done: round.done, total: round.total })}</span></span>
      ) : (
        <span className="text-sm text-muted">{t('station.round', { count: size.items, minutes: size.minutes })}</span>
      )}
    </div>
  );

  return (
    <div data-hue={hue} className="relative overflow-x-clip pb-24">
      <Accent hue={hue} />
      <Sheet>
        <BackLink to="/">{t('line.title')}</BackLink>
        <p className="mt-6 flex items-center gap-2 font-semibold md:mt-8"><Marker hue={hue} /><span lang="de">{t(`parts.${part}.de`)}</span></p>
        <h1 className="mt-1 font-display">{name}</h1>
        <p className="mt-3 text-muted">
          {t(`parts.${part}.what`)} {points > 0 ? t('station.weight', { points, total: blueprint.rawTotal }) : t('station.noWeight')}
        </p>

        {grouped ? action : (
          <div className="mt-8">
            <TileWall tiles={tiles} label={text(tiles)} />
            <div className="mt-3"><Legend tiles={tiles} whole={part === 'P1' ? t('tiles.written') : undefined} /></div>
          </div>
        )}
        {!grouped && action}
        {grouped && <Groups part={part} progress={progress} />}

        {part === 'P1' && (
          <>
            <div className="mt-8"><IntroductionForm /></div>
            <div className="mt-10"><IntroductionSentences /></div>
          </>
        )}

        {weak.length > 0 && (
          <section aria-labelledby="weak">
            <SectionHead><span id="weak">{t('station.weak')}</span></SectionHead>
            <ul className="mt-3 grid gap-1">
              {weak.map(({ tag, count }) => (
                <li key={tag} className="flex flex-wrap justify-between gap-x-4"><span>{t(`tags.${tag}` as 'tags.form.number')}</span><span className="text-muted tabular-nums">{t('station.times', { count })}</span></li>
              ))}
            </ul>
          </section>
        )}

        <Notes part={part} />
        {(part === 'S1' || part === 'S2') && <Singles part={part} progress={progress} />}
      </Sheet>
    </div>
  );
}

const isStation = (part: string | undefined): part is ExamPart => (examPartIds as readonly string[]).includes(part ?? '') && exists(part as ExamPart);

export function StationPage() {
  const { part } = useParams();
  const progress = useProgress();
  if (!isStation(part)) return <Navigate to="/" replace />;
  return progress ? <Station key={part} part={part} progress={progress} /> : null;
}

