import type { ReactNode } from 'react';
import { Band, usePageTitle } from './Page';

const percent = (share: number) => `${Math.round(share * 1000) / 10}%`;

/** How far you are, out of everything. Decoration for screen readers: the same numbers stand next to it as text. */
export function Line({ low, high = low, total, mark }: { low: number; high?: number; total: number; mark?: { at: number; label: string } }) {
  return (
    <div aria-hidden className={mark && 'pb-7'}>
      <div className="relative h-4 rounded-sm bg-bg">
        <span className="absolute inset-y-0 left-0 rounded-l-sm bg-ink" style={{ width: percent(low / total) }} />
        <span className="absolute inset-y-0 bg-ink/45" style={{ left: percent(low / total), width: percent((high - low) / total) }} />
        {mark && (
          <span className="absolute -top-1 h-6 border-l-2 border-ink" style={{ left: percent(mark.at / total) }}>
            <span className="absolute top-full left-0 -translate-x-1/2 text-sm font-bold whitespace-nowrap">{mark.label}</span>
          </span>
        )}
      </div>
    </div>
  );
}

/** Where you stand on the left, the one next step on the right. */
export function Opening({ page, title, lead, line, next }: { page: string; title: string; lead: ReactNode; line?: ReactNode; next?: ReactNode }) {
  usePageTitle(page);
  return (
    <Band className="pt-4 pb-5 lg:pt-8 lg:pb-9">
      <div className="grid items-center gap-x-12 gap-y-4 lg:grid-cols-[1fr_24rem]">
        <div className="max-w-[44rem]">
          <h1 className="text-[1.5rem] sm:text-[2.25rem]">{title}</h1>
          <p className="mt-1 mb-3 leading-snug lg:mt-2 lg:mb-5 lg:text-lg">{lead}</p>
          {line}
        </div>
        {next && <div className="rounded-lg bg-surface px-4 py-3 lg:p-5">{next}</div>}
      </div>
    </Band>
  );
}

/** Heading and one line of text with the main button. Side by side on a phone, so that the map stays in view. */
export function NextStep({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 *:last:shrink-0 lg:block lg:*:last:mt-3 lg:*:last:w-full">
      <div>
        <h2>{title}</h2>
        <p className="leading-snug text-muted">{text}</p>
      </div>
      {children}
    </div>
  );
}
