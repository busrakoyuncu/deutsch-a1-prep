import { createContext, useContext, type ReactNode } from 'react';
import { piecesOf } from '@/core/dictionary';

/** Shows what a word means. There only on pages with a word list. */
export const LookUp = createContext<((word: string, starts: boolean) => void) | undefined>(undefined);

/**
 * A German text in which every word can be tapped for its meaning. Without a word list it is plain text.
 * The words are no buttons: a screen reader would read a sentence in pieces, and every line would be ten stops for the
 * Tab key. With a keyboard the same words are found with the search on the page of Learn A1.
 */
export function Words({ text, passages = [] }: { text: string; passages?: string[] }): ReactNode {
  const lookUp = useContext(LookUp);
  const marks = passages.map((passage) => ({ from: text.indexOf(passage), to: text.indexOf(passage) + passage.length })).filter(({ from }) => from >= 0);
  return piecesOf(text).map(({ text: piece, word, starts, at }) => {
    const inner = word && lookUp ? <span data-word className="cursor-pointer rounded-sm hover:bg-track" onClick={() => lookUp(piece, starts)}>{piece}</span> : piece;
    return marks.some(({ from, to }) => at < to && at + piece.length > from && piece.trim() !== '') ? <mark key={at}>{inner}</mark> : <span key={at}>{inner}</span>;
  });
}
