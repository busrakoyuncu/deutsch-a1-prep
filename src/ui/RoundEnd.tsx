import { useEffect, type ReactNode } from 'react';
import type { Hue } from './hue';
import { Dot } from './Line';
import { Marker } from './Marker';
import { Sheet, usePageTitle } from './Page';

/** The end of a round or test: where it was, how it went, then what to do next. */
export function RoundEnd({ page, station, title, result, hue, complete = false, children }: {
  page: string;
  /** The station the round belonged to. */
  station?: ReactNode;
  title: string;
  result?: ReactNode;
  hue?: Hue;
  /** The station is complete: its dot arrives once. */
  complete?: boolean;
  children: ReactNode;
}) {
  usePageTitle(page);
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return (
    <main data-hue={hue} className="pt-[env(safe-area-inset-top)] pb-24">
      <Sheet className="pt-10 md:pt-16">
        {station && (
          <p className="flex items-center gap-2 font-semibold">
            {complete ? <span aria-hidden className="dot-arrive flex"><Dot kind="complete" /></span> : <Marker hue={hue} />}
            <span>{station}</span>
          </p>
        )}
        <h1 className="mt-2 font-display">{title}</h1>
        {result && <div className="mt-2 text-muted tabular-nums">{result}</div>}
        {children}
      </Sheet>
    </main>
  );
}
