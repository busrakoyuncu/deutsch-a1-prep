import { XIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ShareBar } from '@/ui/Bar';
import type { Hue } from '@/ui/hue';
import { Marker } from '@/ui/Marker';
import { Sheet } from '@/ui/Page';

/** A longer round also says where you are in numbers. */
const MOST_WITHOUT_NUMBERS = 12;

/**
 * Full-screen layout for a round of exercises: leave, the part, how far you are.
 * A rounded bar under the header fills as the round goes on.
 */
export function RoundFrame({ title, hue, closeTo, index, total, numbers = false, aside, children }: {
  title: ReactNode;
  hue?: Hue;
  closeTo: string;
  index: number;
  total: number;
  /** Always show "3 / 33", as in a test. */
  numbers?: boolean;
  /** A few quiet words on the right, such as the time that is left. */
  aside?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const running = total > 1 && index < total;
  return (
    <div data-hue={hue} className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 bg-paper pt-[env(safe-area-inset-top)]">
        <Sheet width="home" className="flex min-h-16 items-center gap-3">
          <Link to={closeTo} aria-label={t('common.close')} title={t('common.close')} className="-ml-1 inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-surface press hover:bg-track">
            <XIcon size={20} weight="bold" aria-hidden />
          </Link>
          <h1 className="flex min-w-0 flex-1 items-center gap-2 font-sans text-base leading-snug font-semibold tracking-normal"><Marker hue={hue} /><span className="min-w-0">{title}</span></h1>
          {aside && <span className="shrink-0 text-right text-sm text-muted tabular-nums">{aside}</span>}
          {running && (
            <>
              {/* Always there, so a screen reader says it whenever the next exercise comes. */}
              <span aria-live="polite" className="sr-only">{t('common.itemOf', { current: index + 1, total })}</span>
              {(numbers || total > MOST_WITHOUT_NUMBERS) && <span aria-hidden className="shrink-0 text-right text-sm text-muted tabular-nums">{index + 1} / {total}</span>}
            </>
          )}
        </Sheet>
        {total > 1 && <Sheet width="home" className="pb-2"><ShareBar share={index / total} /></Sheet>}
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}
