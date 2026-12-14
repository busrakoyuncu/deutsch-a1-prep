import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DrillOrder } from '@/content/schema';
import { checkOrder, drillTag, mixedTiles, sentenceFrom, solution, tileLabels } from '@/core/drill';
import { useLanguage } from '@/i18n';
import { Button } from '@/ui/Button';
import { Highlighted } from '@/ui/German';
import { Listen } from '@/ui/Listen';
import { useKeys } from '@/ui/useKeys';
import { Explanation, Frame } from './Frame';
import type { TrainerProps } from './types';

const tileLook = 'inline-flex min-h-12 items-center gap-2 rounded-lg border px-3.5 py-2 text-lg';

export function OrderTrainer({ exercise, seed, draft, onDraft, onResult, next }: TrainerProps<DrillOrder>) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  const start = exercise.fixedStart ? [0] : [];
  const pool = useMemo(() => mixedTiles(exercise, seed), [exercise, seed]);
  const labels = tileLabels(exercise);
  const [placed, setPlaced] = useState<number[]>(() => (Array.isArray(draft) && draft.length >= start.length ? (draft as number[]) : start));
  const [checked, setChecked] = useState(false);
  const complete = placed.length === exercise.tiles.length;
  const outcome = checkOrder(exercise, placed);
  const right = outcome !== 'wrong';

  const change = (order: number[]) => {
    if (checked) return;
    setPlaced(order);
    onDraft(order);
  };
  const place = (tile: number | undefined) => {
    if (tile !== undefined && !placed.includes(tile)) change([...placed, tile]);
  };
  const remove = (tile: number) => change(placed.filter((i) => i !== tile));
  const check = () => {
    if (!complete || checked) return;
    setChecked(true);
    onResult({ points: right ? 1 : 0, maxPoints: 1, responses: sentenceFrom(exercise, placed), errorTags: right ? [] : [drillTag(exercise)] });
  };
  const act = checked ? next.go : check;
  useKeys({
    Enter: act,
    Backspace: () => placed.length > start.length && change(placed.slice(0, -1)),
    ...Object.fromEntries(pool.map((tile, i) => [String(i + 1), () => place(tile)])),
  });

  const correct = right && checked ? sentenceFrom(exercise, placed) : solution(exercise);
  const verb = exercise.tiles[exercise.verb] ?? '';
  const shownVerb = exercise.verb === 0 ? verb.charAt(0).toLocaleUpperCase('de') + verb.slice(1) : verb;

  return (
    <Frame
      verdict={checked ? { tone: right ? 'right' : 'wrong', text: outcome === 'alternative' ? t('drill.alsoRight') : t(right ? 'common.right' : 'common.wrong') } : undefined}
      action={<Button look="primary" onClick={act} disabled={!complete}>{checked ? next.label : t('common.check')}</Button>}
    >
      <h2 className="text-muted">{t('drill.build')}</h2>
      <p className="mt-2 text-xl font-semibold">{pick(exercise.meaning)}</p>

      <div role="group" aria-label={t('drill.sentence')} lang="de" className="mt-8 flex min-h-20 flex-wrap items-center gap-2 border-y border-line py-4">
        {placed.map((tile, i) => {
          const text = i === 0 ? (labels[tile] ?? '').charAt(0).toLocaleUpperCase('de') + (labels[tile] ?? '').slice(1) : labels[tile];
          const fixed = exercise.fixedStart && i === 0;
          return fixed || checked ? (
            <span key={tile} className={`${tileLook} border-transparent ${fixed && !checked ? 'text-muted' : ''}`}>{text}</span>
          ) : (
            <button key={tile} type="button" onClick={() => remove(tile)} aria-label={t('drill.remove', { word: text })} className={`${tileLook} press border-ink bg-accent-soft`}>{text}</button>
          );
        })}
        {complete ? <span className="text-xl">{exercise.end}</span> : placed.length === 0 && <span className="text-muted">{t('drill.emptySentence')}</span>}
      </div>

      {!checked && (
        <div role="group" aria-label={t('drill.words')} className="mt-6 flex flex-wrap gap-2">
          {pool.map((tile, i) => {
            const used = placed.includes(tile);
            return (
              <button key={tile} type="button" disabled={used} onClick={() => place(tile)} className={`${tileLook} press ${used ? 'border-dashed border-line text-transparent select-none' : 'border-edge bg-surface hover:border-ink'}`}>
                <kbd aria-hidden className={`hidden size-6 items-center justify-center rounded border font-sans text-sm pointer-fine:inline-flex ${used ? 'border-transparent' : 'border-line text-muted'}`}>{i + 1}</kbd>
                <span lang="de">{labels[tile]}</span>
              </button>
            );
          })}
        </div>
      )}

      {checked && (
        <Explanation>
          <div className="flex items-center gap-2">
            <p lang="de" className="text-lg font-semibold">
              <Highlighted text={correct} passages={[shownVerb]} />
            </p>
            <Listen text={correct} />
          </div>
          <p className="mt-1">{t(`rules.${exercise.rule}.why`)}</p>
        </Explanation>
      )}
    </Frame>
  );
}
