import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { countTiles, type TileState } from '@/core/tiles';

/** "11 right, 1 tried, 8 open": what a row or wall of tiles says to a screen reader. */
export function useTileText() {
  const { t } = useTranslation();
  return (tiles: TileState[]) => {
    const { whole, half, open } = countTiles(tiles);
    return t('tiles.count', { whole, half, open });
  };
}

/** One row of small tiles. For a screen reader it is one picture, and `label` says what it shows. */
export function TileRow({ tiles, label, className = '' }: { tiles: TileState[]; label: string; className?: string }) {
  return (
    <span role="img" aria-label={label} className={`tile-row ${className}`}>
      {tiles.map((state, i) => <span key={i} className="tile" data-state={state} />)}
    </span>
  );
}

/** At most this many tiles fill in one after another. The rest are simply there. */
const MOST_MOVING = 8;

/** Every tile of a station. With `before`, the tiles that changed fill in with a short wipe. */
export function TileWall({ tiles, before, label }: { tiles: TileState[]; before?: TileState[]; label: string }) {
  let moving = 0;
  return (
    <div role="img" aria-label={label} className="tile-wall">
      {tiles.map((state, i) => {
        const was = before?.[i] ?? state;
        const fresh = was !== state && moving < MOST_MOVING;
        const style = fresh ? ({ '--i': moving++, '--from': was === 'half' ? '100%' : '0%' } as CSSProperties) : undefined;
        return <span key={i} className="tile" data-state={state} data-new={fresh ? '' : undefined} style={style} />;
      })}
    </div>
  );
}

/** The same counts as words, each next to the tile it stands for. */
export function Legend({ tiles, whole }: { tiles: TileState[]; whole?: string }) {
  const { t } = useTranslation();
  const count = countTiles(tiles);
  const entries = [
    { state: 'whole', number: count.whole, word: whole ?? t('tiles.whole') },
    { state: 'half', number: count.half, word: t('tiles.half') },
    { state: 'open', number: count.open, word: t('tiles.open') },
  ] as const;
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
      {entries.filter(({ state, number }) => state !== 'half' || number > 0).map(({ state, number, word }) => (
        <li key={state} className="flex items-center gap-2">
          <span aria-hidden className="tile size-3.5" data-state={state} />
          <span className="tabular-nums">{number} {word}</span>
        </li>
      ))}
    </ul>
  );
}

/** A round as small squares: what is done, where you are, what is still to come. */
export function RoundSquares({ marks, total, current }: { marks: TileState[]; total: number; current?: number }) {
  return (
    <span aria-hidden className="flex items-center gap-1.5">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`tile size-2.5 ${i === current ? 'outline-[1.5px] outline-offset-1 outline-ink' : ''}`} data-state={marks[i] ?? 'open'} />
      ))}
    </span>
  );
}
