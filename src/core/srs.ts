import { createEmptyCard, fsrs, Rating, type Card } from 'ts-fsrs';
import type { Review, VocabRating } from './types';

const scheduler = fsrs({ enable_fuzz: false });
const ratings = { 1: Rating.Again, 2: Rating.Hard, 3: Rating.Good } as const satisfies Record<VocabRating, Rating>;

/** Rebuilds every card from the review log, so merged logs from two devices give the same result on both. */
export function cardsFrom(reviews: Review[]): Map<string, Card> {
  const cards = new Map<string, Card>();
  for (const review of [...reviews].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))) {
    const at = new Date(review.at);
    const card = cards.get(review.exerciseId) ?? createEmptyCard(at);
    cards.set(review.exerciseId, scheduler.next(card, at, ratings[review.rating]).card);
  }
  return cards;
}

/** A small set: words about to be forgotten first, then new words in teaching order. The backlog is never reported. */
export function pickCards<T extends { id: string }>(items: T[], reviews: Review[], now: number, count: number): T[] {
  const cards = cardsFrom(reviews);
  /** Overdue time compared with memory strength: the higher, the closer the word is to being forgotten. */
  const risk = (card: Card) => (now - card.due.getTime()) / Math.max(card.stability, 0.1);
  const due = items
    .flatMap((item) => {
      const card = cards.get(item.id);
      return card && card.due.getTime() <= now ? [{ item, risk: risk(card) }] : [];
    })
    .sort((a, b) => b.risk - a.risk)
    .map(({ item }) => item);
  const fresh = items.filter((item) => !cards.has(item.id));
  const picked = [...due.slice(0, count), ...fresh].slice(0, count);
  if (picked.length === count) return picked;
  const rest = items
    .filter((item) => !picked.includes(item))
    .sort((a, b) => cards.get(a.id)!.due.getTime() - cards.get(b.id)!.due.getTime());
  return [...picked, ...rest].slice(0, count);
}
