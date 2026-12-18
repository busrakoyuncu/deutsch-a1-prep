import { ArrowRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useBlueprint } from '@/content/exam';
import { exerciseById } from '@/content/loader';
import type { ExamPart } from '@/content/schema';
import { isComplete, tilesOf, tileStates, withoutRound, withResults } from '@/core/tiles';
import type { Progress } from '@/db/progress';
import { exerciseIds, lineOf, useTiles } from '@/features/line/stations';
import { useLanguage } from '@/i18n';
import { Button, buttonClass } from '@/ui/Button';
import { hereLink } from '@/ui/HereCard';
import { hueOf } from '@/ui/hue';
import { Marker } from '@/ui/Marker';
import { RoundEnd } from '@/ui/RoundEnd';
import { Legend, TileWall, useTileText } from '@/ui/Tiles';
import { isSingle, type Session } from './session';
import { solutionOf } from './solution';
import { answersOf, keyOf, useStartRound } from './store';

/** A wall shows a whole station up to this size. A bigger one shows the tiles of the round. */
const MOST_ON_WALL = 60;

/** Points per part, after a level check. */
function Parts({ results }: { results: Session['results'] }) {
  const { t } = useTranslation();
  const { number } = useLanguage();
  const parts = new Map<ExamPart, { points: number; max: number }>();
  for (const { exerciseId, points, maxPoints } of results) {
    const part = exerciseById(exerciseId)?.examPart;
    if (!part) continue;
    const { points: before, max } = parts.get(part) ?? { points: 0, max: 0 };
    parts.set(part, { points: before + points, max: max + maxPoints });
  }
  return (
    <section className="mt-12">
      <h2 className="border-t-[1.5px] border-ink pt-3">{t('check.parts')}</h2>
      <ul className="mt-2">
        {[...parts].map(([part, { points, max }]) => (
          <li key={part} className="flex min-h-11 items-center gap-3 py-1.5">
            <Marker hue={hueOf(part)} />
            <span className="min-w-0 flex-1">{t(`parts.${part}.name`)}</span>
            <span className="text-muted tabular-nums">{t('common.partly', { points: number(points), max })}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-muted">{t('check.leftOut')}</p>
    </section>
  );
}

export function Summary({ session, progress }: { session: Session; progress: Progress }) {
  const { t } = useTranslation();
  const { pick, number } = useLanguage();
  const navigate = useNavigate();
  const blueprint = useBlueprint();
  const text = useTileText();
  const start = useStartRound(progress);
  const stationTiles = useTiles(progress);
  const check = session.mode === 'check';
  const key = keyOf(session);
  const part = exerciseById(session.items[0] ?? '')?.examPart;
  const points = session.results.reduce((sum, result) => sum + result.points, 0);
  const max = session.results.reduce((sum, result) => sum + result.maxPoints, 0);

  const mistakes = session.results
    .filter((result) => result.points < result.maxPoints)
    .flatMap((result) => exerciseById(result.exerciseId) ?? [])
    // A message is rarely worth full points. Writing the same one again at once teaches little.
    .filter((exercise) => exercise.type !== 'message');
  // One more of the same kind: another form, five other signs, ten more words about the same topic.
  const again = check ? undefined : part && isSingle(part) ? part : key;

  // The wall: the topic or rule of the round, the whole station if it is small enough, or else the tiles of this round.
  const roundIds = [...new Set(session.results.map((result) => result.exerciseId))];
  const [, group] = key.split(':');
  const station = part && !check ? exerciseIds(part) : [];
  const grouped = part && group && !isSingle(part) ? station.filter((id) => { const item = exerciseById(id); return item?.topic === group || (item && 'rule' in item && item.rule === group); }) : [];
  const wall = grouped.length > 0 ? grouped : station.length > 0 && station.length <= MOST_ON_WALL ? station : roundIds;
  const after = withResults(tileStates(progress.attempts), answersOf(session));
  const before = tileStates(withoutRound(progress.attempts, session.results.map((result) => result.exerciseId)));
  const tiles = tilesOf(wall, after);
  const complete = !check && station.length > 0 && isComplete(tilesOf(station, after));

  // The next station on the line that still has open tiles.
  const line = lineOf(blueprint);
  const from = part ? line.indexOf(part) : -1;
  const next = line.map((_, i) => line[(from + 1 + i) % line.length]!).find((other) => other !== part && !isComplete(stationTiles(other)));
  const goNext = next && (() => (next === 'P1' ? void navigate('/station/P1') : start(next)));

  const retry = mistakes.length > 0 ? () => start(key, { items: mistakes.map((item) => item.id) }) : undefined;
  const primary = check ? 'line' : retry ? 'retry' : complete && goNext ? 'next' : again ? 'again' : 'line';
  const arrow = <ArrowRightIcon size={18} weight="bold" aria-hidden />;

  return (
    <RoundEnd
      page={t('summary.title')}
      station={check ? t('check.title') : part && t(`parts.${part}.name`)}
      title={t(check ? 'check.done' : complete ? 'summary.complete' : 'summary.title')}
      result={points === max ? t('summary.allRight') : t(check ? 'common.partly' : 'common.pointsOf', { points: number(points), max })}
      hue={check ? undefined : hueOf(part)}
      complete={complete}
    >
      <div className="mt-8">
        <TileWall tiles={tiles} before={tilesOf(wall, before)} label={text(tiles)} />
        <div className="mt-3"><Legend tiles={tiles} /></div>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
        {primary === 'retry' && retry && <Button look="primary" onClick={retry}>{t('summary.retry')}{arrow}</Button>}
        {primary === 'next' && goNext && next && <Button look="primary" onClick={goNext}>{t('summary.next', { part: t(`parts.${next}.name`) })}{arrow}</Button>}
        {primary === 'again' && again && <Button look="primary" onClick={() => start(again)}>{t('summary.again')}{arrow}</Button>}
        {primary === 'line' && <Link to="/" className={buttonClass('primary')}>{t(check ? 'check.toMap' : 'summary.home')}{arrow}</Link>}
        {check && retry && <button type="button" onClick={retry} className={hereLink}>{t('summary.retry')}</button>}
        {primary !== 'again' && again && <button type="button" onClick={() => start(again)} className={hereLink}>{t('summary.again')}</button>}
        {primary !== 'next' && !check && goNext && next && <button type="button" onClick={goNext} className={hereLink}>{t('summary.next', { part: t(`parts.${next}.name`) })}</button>}
        {primary !== 'line' && <Link to="/" className={hereLink}>{t('summary.home')}</Link>}
      </div>
      {check && <Parts results={session.results} />}

      {mistakes.length > 0 && (
        <section className="mt-12">
          <h2 className="border-t-[1.5px] border-ink pt-3">{t('summary.mistakes')}</h2>
          <ul className="mt-1">
            {mistakes.map((exercise) => {
              const { german, note } = solutionOf(exercise);
              return (
                <li key={exercise.id} className="py-3">
                  <p lang="de" className="text-lg leading-[1.4] font-semibold whitespace-pre-line">{german}</p>
                  {note && <p className="text-muted">{pick(note)}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </RoundEnd>
  );
}
