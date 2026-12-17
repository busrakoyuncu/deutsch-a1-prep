import type { ExamPart } from '@/content/schema';
import { hueOf } from './hue';

/** A short label in the colour of the skill. The full name always stands next to it, so it is hidden from screen readers. */
export function PartBadge({ part }: { part: ExamPart }) {
  const short = part === 'grammar' ? 'G' : part === 'vocab' ? 'W' : part;
  return (
    <span aria-hidden data-hue={hueOf(part)} className="inline-flex h-7 w-10 shrink-0 items-center justify-center rounded-md bg-hue text-sm font-bold tabular-nums">
      {short}
    </span>
  );
}
