import type { ReactNode } from 'react';
import { isBegun, type ExerciseState } from '@/core/states';
import { Bar, RoundBar, useCountText } from './Bar';
import type { Hue } from './hue';
import { Marker } from './Marker';

/**
 * Where you stopped, and the one button that goes on from there: the one field in ink on the page.
 * It never says when you were here last.
 */
export function HereCard({ label, title, tag, states, round, hue, action, className = '', children }: {
  label: string;
  title: ReactNode;
  /** What the part belongs to, such as "Lesen". */
  tag?: ReactNode;
  /** How far the part is. Shown while no round is open. */
  states?: ExerciseState[];
  /** The open round, if there is one. */
  round?: { done: number; total: number };
  /** The skill of the part. */
  hue?: Hue;
  /** The page's one primary button. */
  action: ReactNode;
  className?: string;
  /** Other ways on, below the button. */
  children?: ReactNode;
}) {
  const text = useCountText();
  return (
    <section aria-label={label} data-hue={hue} className={`inverse @container flex flex-col rounded-card p-6 md:p-8 ${className}`}>
      <p className="label">{label}</p>
      {/* As large as the field allows: the longest word of a title, "Announcements", still fits on one line. */}
      <h2 className="mt-2 font-display text-[clamp(1.875rem,14.5cqi,3.25rem)] leading-[0.98] font-bold tracking-[-0.04em]">{title}</h2>
      {tag && <p className="mt-4 flex items-center gap-2 text-aside text-muted"><Marker hue={hue} />{tag}</p>}
      {/* The bar comes with the first answer. Until then the field is only the name and the button. */}
      {round && round.total > 1
        ? <div className={round.done > 0 ? 'mt-5 flex' : ''}><RoundBar done={round.done} total={round.total} className="h-2 w-full" /></div>
        : states && isBegun(states) && <div className="mt-5"><Bar states={states} label={text(states)} className="h-2" /></div>}
      <div className="mt-auto flex flex-wrap items-center gap-3 pt-8">{action}</div>
      {children && <div className="mt-5 grid gap-2">{children}</div>}
    </section>
  );
}

/** One line of small ways on: "Go back to: Read signs, Vocabulary". */
export const HereLinks = ({ label, children }: { label: string; children: ReactNode }) => (
  <p className="flex flex-wrap items-center gap-2 text-sm text-muted"><span className="mr-1">{label}</span>{children}</p>
);

/** A small way on that is not the main one. */
export const hereLink = 'chip';
