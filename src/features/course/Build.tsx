import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { BuildItem } from '@/content/course-schema';
import { checkBuild, lineOf } from '@/core/writing';
import { shuffled } from '@/core/shuffle';
import { useLanguage } from '@/i18n';
import { German, Mixed } from '@/ui/German';
import { Note } from '@/ui/Note';
import { Solved } from './Solved';
import type { Answered } from './types';

const tileLook = 'inline-flex min-h-11 items-center rounded-xl border-[1.5px] px-3 py-1.5 text-lg press';

/** Words as tiles. The sentence is checked the moment its last word is placed. */
export function Build({ item, solvedAtFirst, seed, onAnswer }: { item: BuildItem; solvedAtFirst: boolean; seed: string; onAnswer: Answered }) {
  const { t } = useTranslation();
  const { pick } = useLanguage();
  const answer = lineOf(item.tiles, item.end);
  const [solved, setSolved] = useState(solvedAtFirst ? answer : undefined);
  const [placed, setPlaced] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const pool = useMemo(() => {
    const tiles = item.tiles.map((_, i) => i);
    for (let i = 0; i < 10; i += 1) {
      const mixed = shuffled(tiles, `${seed}${item.id}${i}`);
      if (!checkBuild(item, mixed.map((tile) => item.tiles[tile]!))) return mixed;
    }
    return tiles.reverse();
  }, [item, seed]);
  const words = placed.map((tile) => item.tiles[tile]!);
  const wrong = placed.length === item.tiles.length;

  const refocus = () => requestAnimationFrame(() => (box.current?.querySelector<HTMLElement>('[data-pool] button') ?? box.current)?.focus({ preventScroll: true }));
  const place = (tile: number) => {
    const next = [...placed, tile];
    const said = next.map((one) => item.tiles[one]!);
    setPlaced(next);
    setShown(false);
    refocus();
    if (next.length < item.tiles.length) return;
    const right = checkBuild(item, said);
    onAnswer(item.id, right, lineOf(said, item.end));
    if (right) setSolved(lineOf(said, item.end));
  };
  const remove = (tile: number) => {
    setPlaced(placed.filter((one) => one !== tile));
    refocus();
  };

  if (solved) return <div ref={box} tabIndex={-1} className="rounded-row bg-inset py-3 pr-2 pl-4"><Solved line={solved} meaning={pick(item.meaning)} why={item.why && pick(item.why)} /></div>;
  return (
    <div ref={box} tabIndex={-1} className="grid gap-3 rounded-row bg-inset px-4 py-3">
      <p className="text-lg font-semibold"><Mixed text={pick(item.meaning)} /></p>
      <div role="group" aria-label={t('drill.sentence')} className="flex min-h-15 flex-wrap items-center gap-1.5 rounded-xl bg-wash p-2">
        {placed.length === 0 && <span className="px-1.5 text-muted">{t('drill.emptySentence')}</span>}
        {placed.map((tile, i) => {
          const word = i === 0 ? lineOf([words[0]!], '') : item.tiles[tile]!;
          return <button key={tile} type="button" onClick={() => remove(tile)} aria-label={t('drill.remove', { word })} className={`${tileLook} border-ink bg-raised font-semibold hover:bg-track`}><German>{word}</German></button>;
        })}
        {wrong && <German className="text-xl">{item.end}</German>}
      </div>
      {!wrong && (
        <div data-pool className="flex flex-wrap gap-1.5">
          {pool.filter((tile) => !placed.includes(tile)).map((tile) => (
            <button key={tile} type="button" onClick={() => place(tile)} className={`${tileLook} border-edge bg-raised hover:border-ink`}><German>{item.tiles[tile]}</German></button>
          ))}
        </div>
      )}
      <div aria-live="polite" className="empty:hidden">
        {wrong && (
          <div className="grid gap-2">
            <Note tone="wrong">{t('course.wrong.order')}{item.why && <span className="mt-1 block text-muted"><Mixed text={pick(item.why)} /></span>}</Note>
            <p className="flex flex-wrap gap-2">
              <button type="button" className="chip" onClick={() => { setPlaced([]); refocus(); }}>{t('course.again')}</button>
              <button type="button" className="chip" onClick={() => { setPlaced([]); setShown(true); refocus(); }}>{t('course.showAnswer')}</button>
            </p>
          </div>
        )}
        {shown && <Note tone="info"><span className="text-lg font-semibold"><German>{answer}</German></span><span className="block text-sm text-muted">{t('course.nowYou')}</span></Note>}
      </div>
    </div>
  );
}
