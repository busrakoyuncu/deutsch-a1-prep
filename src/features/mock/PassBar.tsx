import type { ExamResult } from '@/core/scoring';
import { ShareBar } from '@/ui/Bar';

/** A result as one bar, with a small mark where the pass mark is. The same is always said in words next to it. */
export function PassBar({ result, pass, className = 'h-3' }: { result: ExamResult; pass: number; className?: string }) {
  // A bar with nothing in it says nothing. The words carry a result of zero.
  if (result.reported <= 0) return null;
  return (
    <div aria-hidden className="relative pb-8">
      <ShareBar share={result.reported / result.reportedTotal} className={className} />
      <span style={{ left: `${(pass / result.reportedTotal) * 100}%` }} className="absolute top-4 flex -translate-x-1/2 flex-col items-center text-sm tabular-nums">
        <span className="h-2 w-0.5 rounded-full bg-ink" />
        <span>{pass}</span>
      </span>
    </div>
  );
}
