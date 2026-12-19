import { CheckIcon } from '@phosphor-icons/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { takeFocus } from './focus';
import type { Hue } from './hue';
import { Marker } from './Marker';
import { Sheet, usePageTitle } from './Page';
import { useKeys } from './useKeys';

/**
 * The end of a round or test on one tinted field: what it belonged to, the result as the headline,
 * the bar, and the ways on. What is left to repeat follows below it.
 */
export function RoundEnd({ page, where, title, result, hue, complete = false, children, main, more, below }: {
  page: string;
  /** What the round belonged to: a part, a topic, the test. */
  where?: ReactNode;
  /** The result in numbers. It is the headline. */
  title: string;
  /** One sentence about the result, when there is something to say. */
  result?: ReactNode;
  hue?: Hue;
  /** Everything here is answered right now: the mark arrives once. */
  complete?: boolean;
  /** The bar. */
  children: ReactNode;
  /** The one main way on. Enter takes it. */
  main: ReactNode;
  /** At most two quiet ways on. */
  more?: ReactNode;
  /** Fields below the first one: mistakes, results by part. */
  below?: ReactNode;
}) {
  usePageTitle(page);
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const mainRef = useRef<HTMLSpanElement>(null);
  useKeys({ Enter: () => mainRef.current?.querySelector<HTMLElement>('a, button')?.click() });
  return (
    <main data-hue={hue} className="pt-[env(safe-area-inset-top)] pb-24">
      <Sheet className="grid gap-4 pt-4 wide:gap-5 md:pt-12">
        <div className="card card-tint md:p-10">
          {where && (
            <p className="flex items-center gap-2 font-semibold">
              {complete ? <span aria-hidden className="dot-arrive flex size-5 items-center justify-center rounded-full bg-hue text-on-hue"><CheckIcon size={12} weight="bold" /></span> : <Marker hue={hue} />}
              <span>{where}</span>
            </p>
          )}
          {/* The result takes the focus, so a screen reader says it and Tab goes on to the ways on. */}
          <h1 ref={takeFocus} tabIndex={-1} className="mt-3 tabular-nums">{title}</h1>
          {result && <div className="mt-2 text-muted">{result}</div>}
          {children}
          <div className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span ref={mainRef} className="contents">{main}</span>
            {more}
          </div>
        </div>
        {below}
      </Sheet>
    </main>
  );
}
