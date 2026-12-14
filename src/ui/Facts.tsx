import type { ReactNode } from 'react';

/** Label and value in two columns, separated by thin lines. */
export const Facts = ({ rows }: { rows: { label: ReactNode; value: ReactNode }[] }) => (
  <dl className="divide-y divide-line border-y border-line">
    {rows.map((row, i) => (
      <div key={i} className="grid gap-x-6 py-3 sm:grid-cols-[10rem_1fr]">
        <dt className="font-semibold">{row.label}</dt>
        <dd>{row.value}</dd>
      </div>
    ))}
  </dl>
);
