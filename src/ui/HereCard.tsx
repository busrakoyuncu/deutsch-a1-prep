import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { TileState } from '@/core/tiles';
import type { Hue } from './hue';
import { RoundSquares } from './Tiles';

/**
 * Where you stopped, and the one button that goes on from there. No box and no fill: an ink rule above and below.
 * It never says when you were here last.
 */
export function HereCard({ label, title, round, hue, action, children }: {
  label: string;
  title: ReactNode;
  /** The open round, if there is one. */
  round?: { marks: TileState[]; total: number };
  /** The colour of the round's squares: the skill of its station. */
  hue?: Hue;
  /** The page's one primary button. */
  action: ReactNode;
  /** Other ways on, below the card. */
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <section aria-label={label}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-y-[1.5px] border-ink py-4">
        <div className="min-w-0">
          <p className="text-sm text-muted">{label}</p>
          <h2 className="mt-0.5">{title}</h2>
          {round && round.total > 1 && (
            <p data-hue={hue} className="mt-2.5 flex items-center">
              <RoundSquares marks={round.marks} total={round.total} current={round.marks.length} />
              <span className="sr-only">{t('line.done', { done: round.marks.length, total: round.total })}</span>
            </p>
          )}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** One muted line of links below the card: "Before that: Read signs, Vocabulary". */
export const HereLinks = ({ label, children }: { label: string; children: ReactNode }) => (
  <p className="flex flex-wrap items-center gap-x-4 text-sm text-muted"><span>{label}</span>{children}</p>
);

export const hereLink = 'inline-flex min-h-11 items-center text-ink underline hover:decoration-2';
