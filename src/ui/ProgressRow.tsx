import { CaretRightIcon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { isComplete, type ExerciseState } from '@/core/states';
import { Bar, StateMark, useCountText } from './Bar';

/** On the narrowest phones the row marked "here" drops its short bar, so its name is never broken inside a word. The dark field above shows the same bar. */
const narrowHidden = 'max-[22.5rem]:hidden!';

/**
 * One part of the exam, one topic or one rule, as a row on a field: its name, how far it is as a short bar, and the way in.
 * The whole row is one link or button.
 */
export function ProgressRow({ name, states, here = false, aside, to, go, barClass = 'w-8 min-[22.5rem]:w-12 md:w-20 wide:w-12 desk:w-20' }: {
  name: ReactNode;
  /** What became of every exercise behind the row. */
  states: ExerciseState[];
  /** The row you stopped at. */
  here?: boolean;
  /** A few muted words under the name, such as "round open". */
  aside?: ReactNode;
  to?: string;
  go?: () => void;
  /** How wide the short bar is, where the row has less or more room than usual. */
  barClass?: string;
}) {
  const { t } = useTranslation();
  const text = useCountText();
  const inner = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block leading-snug font-semibold">{name}<span className="sr-only">{here && `. ${t('home.here')}`}. {text(states)}.</span></span>
        {aside && <span className="block text-sm text-muted">{aside}</span>}
      </span>
      {here && <span aria-hidden className="shrink-0 rounded-full bg-ink px-2.5 py-1 text-xs leading-none font-semibold text-paper">{t('home.hereShort')}</span>}
      {isComplete(states) ? <StateMark state="right" /> : <Bar decor states={states} className={`h-1.5 shrink-0 ${barClass} ${here ? narrowHidden : ''}`} />}
      <CaretRightIcon size={16} weight="bold" className="shrink-0 text-muted" aria-hidden />
    </>
  );
  return to ? <Link to={to} className="row no-underline">{inner}</Link> : <button type="button" onClick={go} className="row">{inner}</button>;
}
