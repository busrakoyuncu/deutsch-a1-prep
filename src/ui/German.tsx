import type { ReactNode } from 'react';

/** Marks German text, so screen readers switch to German pronunciation. */
export const German = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span lang="de" className={className}>
    {children}
  </span>
);

/** Marks a word that is put into an English sentence as German. The sentence is then shown with `Mixed`. */
export const de = (text: string): string => `<de>${text}</de>`;

/**
 * An English sentence with German words in it. What stands between <de> and </de> is marked as German,
 * so a screen reader says it the German way.
 */
export const Mixed = ({ text }: { text: string }) => text.split(/<de>(.*?)<\/de>/s).map((part, i) => (i % 2 === 1 ? <German key={i}>{part}</German> : part));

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
