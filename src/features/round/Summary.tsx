import { ArrowRightIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useBlueprint } from '@/content/exam';
import { exerciseById } from '@/content/loader';
import type { ExamPart } from '@/content/schema';
import { isSpeaking } from '@/core/speaking';
import { isComplete, stateOf, statesFor, statesOf, withoutRound, withResults } from '@/core/states';
import type { Progress } from '@/db/progress';
import { exerciseIds, partsOf, usePartStates } from '@/features/part/parts';
import { useLanguage } from '@/i18n';
import { Bar, Legend, useCountText } from '@/ui/Bar';
import { Button, buttonClass } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { hueOf } from '@/ui/hue';
import { Marker } from '@/ui/Marker';
import { RoundEnd } from '@/ui/RoundEnd';
import { isSingle, type Round } from './round';
import { solutionOf } from './solution';
import { answersOf, keyOf, useStartRound } from './store';

/** Points per part, after a level check. */
function Parts({ results }: { results: Round['results'] }) {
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
    <Card label={t('check.parts')}>
      <ul className="grid gap-1.5">
        {[...parts].map(([part, { points, max }]) => (
          <li key={part} className="flex min-h-12 items-center gap-3 rounded-row bg-inset px-4 py-2">
            <Marker hue={hueOf(part)} />
            <span className="min-w-0 flex-1">{t(`parts.${part}.name`)}</span>
            <span className="text-muted tabular-nums">{t('common.partly', { points: number(points), max })}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-muted">{t('check.leftOut')}</p>
    </Card>
  );
}

export function Summary({ round, progress }: { round: Round; progress: Progress }) {
  const { t } = useTranslation();
  const { pick, number } = useLanguage();
  const navigate = useNavigate();
  const blueprint = useBlueprint();
  const text = useCountText();
  const start = useStartRound(progress);
  const partStates = usePartStates(progress);
  const check = round.mode === 'check';
  const key = keyOf(round);
  const part = exerciseById(round.items[0] ?? '')?.examPart;
  const points = round.results.reduce((sum, result) => sum + result.points, 0);
  const max = round.results.reduce((sum, result) => sum + result.maxPoints, 0);

  const mistakes = round.results.flatMap((result) => {
    const exercise = exerciseById(result.exerciseId);
    // A message is rarely worth full points. Writing the same one again at once teaches little.
    if (!exercise || exercise.type === 'message') return [];
    // A spoken card is rated by the learner in half points. It comes back when it did not count as right.
    const missed = isSpeaking(exercise) ? stateOf({ ...result, selfRated: true }) !== 'right' : result.points < result.maxPoints;
    return missed ? [exercise] : [];
  });
  // One more of the same kind: another form, five other signs, ten more words about the same topic.
  const again = check ? undefined : part && isSingle(part) ? part : key;

  // The bar: the topic or rule of the round, or else its whole part. A level check has no part and shows its own exercises.
  const roundIds = [...new Set(round.results.map((result) => result.exerciseId))];
  const [, group] = key.split(':');
  const ofPart = part && !check ? exerciseIds(part) : [];
  const grouped = part && group && !isSingle(part) ? ofPart.filter((id) => { const item = exerciseById(id); return item?.topic === group || (item && 'rule' in item && item.rule === group); }) : [];
  const shown = grouped.length > 0 ? grouped : ofPart.length > 0 ? ofPart : roundIds;
  const after = withResults(statesOf(progress.attempts), answersOf(round));
  const before = statesOf(withoutRound(progress.attempts, round.results.map((result) => result.exerciseId)));
  const states = statesFor(shown, after);
  const complete = !check && ofPart.length > 0 && isComplete(statesFor(ofPart, after));

  // The next part that is not complete.
  const parts = partsOf(blueprint);
  const from = part ? parts.indexOf(part) : -1;
  const next = parts.map((_, i) => parts[(from + 1 + i) % parts.length]!).find((other) => other !== part && !isComplete(partStates(other)));
  const goNext = next && (() => (next === 'P1' ? void navigate('/part/P1') : start(next)));

  const retry = mistakes.length > 0 ? () => start(key, { items: mistakes.map((item) => item.id) }) : undefined;
  const primary = check ? 'overview' : retry ? 'retry' : complete && goNext ? 'next' : again ? 'again' : 'overview';
  const arrow = <ArrowRightIcon size={18} weight="bold" aria-hidden />;
  const nextName = next && t('summary.next', { part: t(`parts.${next}.name`) });
  // What the bar counts: the topic or rule of the round, its whole part, or the exercises of a level check.
  const scope = grouped.length > 0 ? (part === 'grammar' ? 'rule' : 'topic') : ofPart.length > 0 ? 'part' : 'check';
  const sentence = [points === max && t('summary.allRight'), complete && t('summary.complete')].filter(Boolean).join(' ');

  // One main way on and at most two quiet ones. With mistakes to repeat, the next part can wait.
  const main =
    primary === 'retry' && retry ? <Button look="primary" onClick={retry}>{t('summary.retry')}{arrow}</Button>
    : primary === 'next' && goNext ? <Button look="primary" onClick={goNext}>{nextName}{arrow}</Button>
    : primary === 'again' && again ? <Button look="primary" onClick={() => start(again)}>{t('summary.again')}{arrow}</Button>
    : <Link to="/" className={buttonClass('primary')}>{t(check ? 'check.toMap' : 'common.overview')}{arrow}</Link>;
  const more = (
    <>
      {check && retry && <button type="button" onClick={retry} className="chip">{t('summary.retry')}</button>}
      {primary !== 'again' && again && <button type="button" onClick={() => start(again)} className="chip">{t('summary.again')}</button>}
      {primary === 'again' && goNext && <button type="button" onClick={goNext} className="chip">{nextName}</button>}
      {primary !== 'overview' && <Link to="/" className="chip">{t('common.overview')}</Link>}
    </>
  );

  return (
    <RoundEnd
      page={t('summary.title')}
      where={check ? t('check.title') : part && t(`parts.${part}.name`)}
      title={t(check ? 'common.partly' : 'common.pointsOf', { points: number(points), max })}
      result={sentence || undefined}
      hue={check ? undefined : hueOf(part)}
      complete={complete}
      main={main}
      more={more}
      below={(
        <>
          {check && <Parts results={round.results} />}
          {mistakes.length > 0 && (
            <Card label={t('summary.mistakes')}>
              <ul className="grid gap-1.5">
                {mistakes.map((exercise) => {
                  const { german, note } = solutionOf(exercise);
                  return (
                    <li key={exercise.id} className="rounded-row bg-inset px-4 py-3">
                      <p lang="de" className="text-lg leading-[1.4] font-semibold whitespace-pre-line">{german}</p>
                      {note && <p className="mt-0.5 text-muted">{pick(note)}</p>}
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </>
      )}
    >
      <div className="mt-7">
        <Bar states={states} before={statesFor(shown, before)} label={text(states)} className="h-3" />
        <div className="mt-3"><Legend states={states} lead={t(`summary.soFar.${scope}`)} /></div>
      </div>
    </RoundEnd>
  );
}
