import type { ReactNode } from 'react';

/** Marks German text, so screen readers switch to German pronunciation. */
export const German = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span lang="de" className={className}>
    {children}
  </span>
);

/** Text with some exact passages highlighted. */
export function Highlighted({ text, passages }: { text: string; passages: string[] }) {
  const found = passages
    .map((passage) => ({ start: text.indexOf(passage), end: text.indexOf(passage) + passage.length }))
    .filter(({ start }) => start >= 0)
    .sort((a, b) => a.start - b.start);
  const parts: ReactNode[] = [];
  let position = 0;
  for (const { start, end } of found) {
    if (start < position) continue;
    parts.push(text.slice(position, start), <mark key={start}>{text.slice(start, end)}</mark>);
    position = end;
  }
  return (
    <>
      {parts}
      {text.slice(position)}
    </>
  );
}
