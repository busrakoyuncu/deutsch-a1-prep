import { useId, type ReactNode } from 'react';
import type { Hue } from './hue';

/**
 * A field: one group of things on its own rounded patch, with at most one quiet label.
 * `tint` gives it the soft colour of its skill.
 */
export function Card({ label, aside, hue, tint = false, className = '', children }: {
  label?: ReactNode;
  /** On the right of the label: a few muted words, or one small switch. */
  aside?: ReactNode;
  hue?: Hue;
  tint?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section data-hue={hue} aria-labelledby={label ? id : undefined} className={`card ${tint ? 'card-tint' : ''} ${className}`}>
      {label && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id={id} className="label">{label}</h2>
          {aside && <span className="text-sm text-muted tabular-nums">{aside}</span>}
        </div>
      )}
      {children}
    </section>
  );
}
