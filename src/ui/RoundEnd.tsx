import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useBarColor, type Hue } from './hue';
import { usePageTitle } from './Page';

const narrow = 'mx-auto max-w-[44rem] px-4 sm:px-8';

/** The way out, below the buttons. */
export const BackLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <p className="basis-full"><Link to={to} className="inline-flex min-h-11 items-center font-medium underline decoration-edge hover:decoration-ink">{children}</Link></p>
);

/** The end of a round or test: the result in the colour of the round, then what to do next. */
export function RoundEnd({ page, title, result, hue, children }: { page: string; title: string; result: ReactNode; hue?: Hue; children: ReactNode }) {
  usePageTitle(page);
  useBarColor(hue);
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return (
    <main data-hue={hue}>
      <div className="bg-hue pt-[env(safe-area-inset-top)]">
        <div className={`${narrow} pt-10 pb-8 sm:pt-14`}>
          <h1 className="sm:text-[2.25rem]">{title}</h1>
          <div className="mt-2 text-xl tabular-nums">{result}</div>
        </div>
      </div>
      <div className={`${narrow} pt-8 pb-20`}>{children}</div>
    </main>
  );
}
