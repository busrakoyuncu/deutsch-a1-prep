import { CheckIcon } from '@phosphor-icons/react';
import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { countStates, type ExerciseState } from '@/core/states';

/** "11 right, 1 tried, 8 open": what a bar or a row says to a screen reader. */
export function useCountText() {
  const { t } = useTranslation();
  return (states: ExerciseState[]) => {
    return t('states.count', { ...countStates(states) });
  };
}

/** How much is answered right, and how much is at least tried, each from 0 to 1. */
export function sharesOf(states: ExerciseState[]): { right: number; tried: number } {
  const { right, tried, total } = countStates(states);
  return total === 0 ? { right: 0, tried: 0 } : { right: right / total, tried: (right + tried) / total };
}

/**
 * A fill that stands for something is never too thin to see: one right answer among a thousand exercises still shows
 * as a short pill. A share of nothing stays nothing.
 */
const fill = (share: number): CSSProperties => ({ '--to': Math.min(1, Math.max(0, share)), '--least': share > 0 ? '0.75rem' : '0px' }) as CSSProperties;

/**
 * Progress as one solid bar: the skill colour for everything answered right, a pale tone of it for what was tried.
 * With `before`, the bar starts where it stood before the round and grows to where it stands now.
 * `className` sets its height.
 *
 * A bar is only drawn once something was tried. An empty track says nothing, and a page full of them
 * looks as if it were still loading. Then only the words for a screen reader are left.
 */
export function Bar({ states, before, label, decor = false, className = 'h-1.5' }: { states: ExerciseState[]; before?: ExerciseState[]; label?: string; /** The same is said in words next to it. */ decor?: boolean; className?: string }) {
  const now = sharesOf(states);
  const was = before && sharesOf(before);
  if (now.tried === 0) return decor || !label ? null : <span className="sr-only">{label}</span>;
  const layer = (kind: 'tried' | 'right') => {
    const grows = was !== undefined && was[kind] !== now[kind];
    const style = { ...fill(now[kind]), ...(grows && { '--from': was[kind] }) } as CSSProperties;
    return <span className={`bar-fill ${kind === 'tried' ? 'bar-tried' : ''}`} data-grow={grows ? '' : undefined} style={style} />;
  };
  return <span role={decor ? undefined : 'img'} aria-hidden={decor || undefined} aria-label={decor ? undefined : label} className={`bar ${className}`}>{layer('tried')}{layer('right')}</span>;
}

/** A plain bar, filled to a share from 0 to 1. It is decoration: the same is always said in words next to it. */
export const ShareBar = ({ share, className = 'h-1.5' }: { share: number; className?: string }) => (
  <span aria-hidden className={`bar ${className}`}><span className="bar-fill" style={fill(share)} /></span>
);

/** How far an open round is: a short bar, and the same in words for a screen reader. */
export function RoundBar({ done, total, className = 'h-1.5 w-24' }: { done: number; total: number; className?: string }) {
  const { t } = useTranslation();
  return (
    <>
      {/* A round that was opened but not begun has nothing to draw yet. */}
      {done > 0 && total > 0 && <ShareBar share={done / total} className={className} />}
      <span className="sr-only">{t('common.done', { done, total })}</span>
    </>
  );
}

/** What became of one exercise: a ring while it is open, pale once tried, solid with a check once right. */
export const StateMark = ({ state, small = false }: { state: ExerciseState; small?: boolean }) => (
  <span aria-hidden className={`mark ${small ? 'size-2.5' : 'size-4'}`} data-state={state}>
    {state === 'right' && !small && <CheckIcon size={10} weight="bold" />}
  </span>
);

/** The same counts as words, each next to the colour it has in the bar. `lead` says what is counted, where that is not obvious. */
export function Legend({ states, right, lead }: { states: ExerciseState[]; /** Another word for "right", such as "written". */ right?: string; lead?: string }) {
  const { t } = useTranslation();
  const count = countStates(states);
  const entries = [
    { state: 'right', number: count.right, word: right ?? t('states.right') },
    { state: 'tried', number: count.tried, word: t('states.tried') },
    { state: 'open', number: count.open, word: t('states.open') },
  ] as const;
  const list = (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
      {entries.filter(({ state, number }) => state !== 'tried' || number > 0).map(({ state, number, word }) => (
        <li key={state} className="flex items-center gap-2">
          <StateMark state={state} small />
          <span className="tabular-nums">{number} {word}</span>
        </li>
      ))}
    </ul>
  );
  if (!lead) return list;
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
      <span className="text-muted">{lead}</span>
      {list}
    </div>
  );
}
