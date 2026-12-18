import { XIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { TileState } from '@/core/tiles';
import type { Hue } from '@/ui/hue';
import { Marker } from '@/ui/Marker';
import { RoundSquares } from '@/ui/Tiles';

const MOST_SQUARES = 12;

/** Full-screen layout for a round of exercises: leave, station, how far you are. Paper like every page, no colour band. */
export function SessionFrame({ title, hue, closeTo, index, total, marks, longTitle = false, aside, children }: {
  title: ReactNode;
  hue?: Hue;
  closeTo: string;
  index: number;
  total: number;
  /** One tile for every finished exercise. Without them the round shows as numbers, as in a test that tells nothing before its end. */
  marks?: TileState[];
  /** On a phone there is no room for the squares next to a long title. */
  longTitle?: boolean;
  aside?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const squares = marks !== undefined && total <= MOST_SQUARES;
  const squaresOnPhone = squares && !longTitle;
  return (
    <div data-hue={hue} className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 bg-paper pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex min-h-14 max-w-[68rem] items-center gap-3 px-2 md:px-5 desk:px-9">
          <Link to={closeTo} aria-label={t('common.close')} title={t('common.close')} className="inline-flex size-11 shrink-0 items-center justify-center press hover:bg-track">
            <XIcon size={22} aria-hidden />
          </Link>
          <h1 className="flex min-w-0 flex-1 items-center gap-2 font-sans text-base"><Marker hue={hue} /><span className="min-w-0">{title}</span></h1>
          {aside}
          {total > 1 && index < total && (
            <>
              <span className="sr-only">{t('common.itemOf', { current: index + 1, total })}</span>
              {squares && <span className={`pr-2 ${squaresOnPhone ? '' : 'hidden md:block'}`}><RoundSquares marks={marks} total={total} current={index} /></span>}
              {!squaresOnPhone && <span aria-hidden className={`shrink-0 pr-2 text-right text-sm text-muted tabular-nums ${squares ? 'md:hidden' : ''}`}>{index + 1} / {total}</span>}
            </>
          )}
        </div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
