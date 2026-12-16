/** Gap between two fills, in the colour of the page. */
const gap = 'border-r-2 border-bg';
/** Nothing is known here, so the box stays empty. */
const empty = 'rounded-sm border border-edge';

/**
 * Expected points as a range: surely reached, possible, lost, and not known yet at the end.
 * Decoration for screen readers: the same numbers always stand next to it as text.
 */
export function RangeBar({ low, high, outOf, total, mark }: { low: number; high: number; outOf: number; total: number; mark?: number }) {
  const percent = (value: number) => `${(value / total) * 100}%`;
  const fill = (from: number, to: number, look: string) => to > from && <span className={`absolute inset-y-0 ${look}`} style={{ left: percent(from), width: percent(to - from) }} />;
  return (
    <div aria-hidden className="relative">
      <div className={`relative overflow-hidden rounded ${mark === undefined ? 'h-2.5' : 'h-4'}`}>
        {fill(0, low, `bg-ink ${gap}`)}
        {fill(low, high, `bg-edge ${gap}`)}
        {fill(high, outOf, `bg-line ${outOf < total ? gap : ''}`)}
        {fill(outOf, total, empty)}
      </div>
      {mark !== undefined && <span className="absolute -inset-y-1.5 w-0.5 -translate-x-1/2 bg-ink ring-2 ring-bg" style={{ left: percent(mark) }} />}
    </div>
  );
}

export function RangeKey({ look, children }: { look: 'sure' | 'possible' | 'unknown'; children: string }) {
  const looks = { sure: 'bg-ink', possible: 'bg-edge', unknown: empty };
  return <li className="flex items-center gap-2"><span aria-hidden className={`h-3 w-5 rounded-sm ${looks[look]}`} />{children}</li>;
}
