import { CheckIcon } from '@phosphor-icons/react';
import { Fragment, useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { groupTiles, isComplete, shareOf, type TileState } from '@/core/tiles';
import type { Hue } from './hue';
import { TileRow, useTileText } from './Tiles';

/** One station: a part of the exam, a topic, a rule. */
export interface Stop {
  id: string;
  name: string;
  /** Every tile of the station. Long stations are grouped for the row. */
  tiles: TileState[];
  here?: boolean;
  /** Where the row leads, or what it starts. */
  to?: string;
  go?: () => void;
  /** A few muted words after the name, such as "round open". */
  aside?: string;
}

/** A stretch of the line in one colour: a skill with its stations. */
export interface Stretch {
  id: string;
  hue: Hue;
  /** Missing where the stations need no heading. */
  name?: ReactNode;
  stops: Stop[];
}

type DotKind = 'station' | 'complete' | 'here' | 'end';
const kindOf = (stop: Stop): DotKind => (stop.here ? 'here' : isComplete(stop.tiles) ? 'complete' : 'station');

/** Stations are the only round things in the app. */
export function Dot({ kind, className = '' }: { kind: DotKind; className?: string }) {
  switch (kind) {
    case 'complete': return <span className={`keyline flex size-5 shrink-0 items-center justify-center rounded-full bg-hue text-on-hue ${className}`}><CheckIcon size={12} weight="bold" /></span>;
    case 'here': return <span className={`flex size-[22px] shrink-0 items-center justify-center rounded-full border-[2.5px] border-ink bg-paper ${className}`}><span className="size-1.5 rounded-full bg-ink" /></span>;
    case 'end': return <span className={`flex size-6 shrink-0 items-center justify-center rounded-full border-[2.5px] border-ink bg-paper ${className}`}><span className="size-2.5 rounded-full border-[2.5px] border-ink" /></span>;
    case 'station': return <span className={`size-4 shrink-0 rounded-full border-[2.5px] border-ink bg-paper ${className}`} />;
  }
}

/** A piece of line. `fill` is the share of it that has been travelled, from where it starts. */
function Rail({ hue, fill, across = false, hidden = false, short = false }: { hue: Hue; fill: number; across?: boolean; hidden?: boolean; short?: boolean }) {
  return (
    <span data-hue={hue} className={`rail ${across ? 'h-2' : 'min-h-2 w-2'} ${hidden ? 'invisible' : ''}`} style={short ? { flex: 'none', height: 8 } : undefined}>
      <span className={`rail-fill ${across ? 'across origin-left' : 'origin-top'}`} style={{ transform: across ? `scaleX(${fill})` : `scaleY(${fill})` }} />
    </span>
  );
}

/** Name and tiles of a station. The whole row is one link or button. */
function StopRow({ stop, stacked }: { stop: Stop; stacked: boolean }) {
  const { t } = useTranslation();
  const text = useTileText();
  const look = `-mx-2 flex min-h-14 w-[calc(100%+1rem)] flex-col justify-center gap-1.5 px-2 py-2 text-left press-row ${stacked ? '' : 'md:flex-row md:items-center md:gap-6'}`;
  const inner = (
    <>
      <span className={`leading-snug font-semibold ${stacked ? '' : 'md:w-64 md:shrink-0'}`}>
        {stop.name}
        {stop.aside && <span className="block text-sm font-normal text-muted">{stop.aside}</span>}
        {stop.here && <span className="sr-only">. {t('line.here')}</span>}
      </span>
      <TileRow tiles={groupTiles(stop.tiles)} label={text(stop.tiles)} className={stacked ? '' : 'md:flex-1'} />
    </>
  );
  return stop.to ? <Link to={stop.to} className={look}>{inner}</Link> : <button type="button" onClick={stop.go} className={look}>{inner}</button>;
}

const StretchName = ({ id, hue, children }: { id: string; hue: Hue; children: ReactNode }) => (
  <h2 id={id} className="flex items-start gap-2 text-base leading-6">
    <span aria-hidden className="flex h-6 shrink-0 items-center"><span data-hue={hue} className="keyline size-2.5 bg-hue" /></span>
    <span className="min-w-0">{children}</span>
  </h2>
);

/**
 * The stretch from a station to the next one is made of up to three pieces: the lower half of its own row,
 * the row with the next heading, and the upper half of the next row. This says how full each piece is.
 */
function pieces(share: number, weights: number[]): number[] {
  const whole = weights.reduce((sum, weight) => sum + weight, 0);
  let before = 0;
  return weights.map((weight) => {
    const fill = Math.min(1, Math.max(0, (share * whole - before) / weight));
    before += weight;
    return fill;
  });
}

const gutter = 'grid grid-cols-[24px_minmax(0,1fr)] gap-x-4';

/** The line running down the page: phone and tablet. `end` is the last station, where the line stops. */
export function LineDown({ stretches, end }: { stretches: Stretch[]; end?: ReactNode }) {
  const id = useId();
  const stops = stretches.flatMap((stretch, s) => stretch.stops.map((stop, i) => ({ stop, hue: stretch.hue, heads: i === 0 && s > 0 && stretch.name !== undefined })));
  const fills = stops.map(({ stop }, n) => {
    const next = stops[n + 1];
    const [own = 0, ...rest] = pieces(shareOf(stop.tiles), [1, ...(next?.heads ? [2] : []), ...(next || end ? [1] : [])]);
    return { own, head: next?.heads ? rest[0]! : 0, into: rest.at(-1) ?? 0 };
  });
  let n = 0;
  return (
    <div>
      {stretches.map((stretch, s) => {
        const before = n - 1;
        return (
          <section key={stretch.id} data-hue={stretch.hue} aria-labelledby={stretch.name ? `${id}${stretch.id}` : undefined}>
            {stretch.name && (
              <div className={gutter}>
                <span aria-hidden className="flex flex-col items-center">{s > 0 && stops[before] && <Rail hue={stops[before].hue} fill={fills[before]!.head} />}</span>
                <div className={s > 0 ? 'pt-7 pb-1' : 'pb-1'}><StretchName id={`${id}${stretch.id}`} hue={stretch.hue}>{stretch.name}</StretchName></div>
              </div>
            )}
            <ol>
              {stretch.stops.map((stop) => {
                const index = n++;
                const last = index === stops.length - 1;
                return (
                  <li key={stop.id} className={gutter}>
                    <span aria-hidden className="flex flex-col items-center">
                      <Rail hue={stops[index - 1]?.hue ?? stretch.hue} fill={fills[index - 1]?.into ?? 0} hidden={index === 0} />
                      <Dot kind={kindOf(stop)} />
                      <Rail hue={stretch.hue} fill={fills[index]!.own} hidden={last && !end} />
                    </span>
                    <StopRow stop={stop} stacked={false} />
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
      {end && (
        <div className={gutter}>
          <span aria-hidden className="flex flex-col items-center">
            <Rail hue={stops.at(-1)?.hue ?? 'sprechen'} fill={fills.at(-1)?.into ?? 0} short />
            <Dot kind="end" />
            <span className="flex-1" />
          </span>
          <div className="flex min-h-14 flex-col justify-center py-2">{end}</div>
        </div>
      )}
    </div>
  );
}

/** The line running across the page: desktop. Under each stretch stand its stations. */
export function LineAcross({ stretches, end }: { stretches: Stretch[]; end?: ReactNode }) {
  const id = useId();
  return (
    <div className="grid" style={{ gridTemplateColumns: `repeat(${stretches.length}, minmax(0, 1fr))${end ? ' 8rem' : ''}` }}>
      {stretches.map((stretch) => (
        <section key={stretch.id} data-hue={stretch.hue} aria-labelledby={stretch.name ? `${id}${stretch.id}` : undefined}>
          <div aria-hidden className="flex h-6 items-center">
            {stretch.stops.map((stop) => <Fragment key={stop.id}><Dot kind={kindOf(stop)} /><Rail hue={stretch.hue} fill={shareOf(stop.tiles)} across /></Fragment>)}
          </div>
          <div className="pt-4 pr-6">
            {stretch.name && <StretchName id={`${id}${stretch.id}`} hue={stretch.hue}>{stretch.name}</StretchName>}
            <ol className="mt-1">
              {stretch.stops.map((stop) => <li key={stop.id}><StopRow stop={stop} stacked /></li>)}
            </ol>
          </div>
        </section>
      ))}
      {end && (
        <div>
          <div aria-hidden className="flex h-6 items-center"><Dot kind="end" /></div>
          <div className="pt-4">{end}</div>
        </div>
      )}
    </div>
  );
}
