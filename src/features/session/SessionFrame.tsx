import { XIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useBarColor, type Hue } from '@/ui/hue';

const MOST_STOPS = 12;

/** Stops on a line: done, current, still to come. */
function Stops({ done, total, className }: { done: number; total: number; className: string }) {
  return (
    <div aria-hidden className={`items-center ${className}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="flex items-center">
          {i > 0 && <span className={`h-0.5 w-2 sm:w-4 ${i <= done ? 'bg-ink' : 'bg-ink/35'}`} />}
          <span className={`size-2.5 rounded-full border-2 sm:size-3 ${i < done ? 'border-ink bg-ink' : i === done ? 'border-ink bg-surface' : 'border-ink/35'}`} />
        </span>
      ))}
    </div>
  );
}

/** Full-screen layout for a round of exercises: leave, title, how far you are. */
export function SessionFrame({ title, hue, closeTo, index, total, longTitle = false, aside, children }: {
  title: string;
  hue?: Hue;
  closeTo: string;
  index: number;
  total: number;
  /** On a phone there is no room for the stops next to a long title. */
  longTitle?: boolean;
  aside?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  useBarColor(hue);
  const stops = total <= MOST_STOPS;
  const stopsOnPhone = stops && !longTitle;
  return (
    <div data-hue={hue} className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 bg-hue pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-[66rem] items-center gap-3 px-2 py-1.5 sm:px-6">
          <Link to={closeTo} aria-label={t('common.close')} title={t('common.close')} className="inline-flex size-11 shrink-0 items-center justify-center press rounded-lg hover:bg-ink/10">
            <XIcon size={22} aria-hidden />
          </Link>
          <h1 className="min-w-0 flex-1 text-base">{title}</h1>
          {aside}
          {total > 1 && index < total && (
            <>
              <span className="sr-only">{t('common.itemOf', { current: index + 1, total })}</span>
              {stops && <Stops done={index} total={total} className={stopsOnPhone ? 'flex' : 'hidden sm:flex'} />}
              <span aria-hidden className={`w-14 shrink-0 text-right tabular-nums ${stopsOnPhone ? 'hidden sm:block' : ''}`}>{index + 1} / {total}</span>
            </>
          )}
        </div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
