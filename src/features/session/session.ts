import type { ExamPart, Exercise } from '@/content/schema';
import { pickCards } from '@/core/srs';
import { pickItems, rounds } from '@/core/suggest';
import type { Attempt, Mode, Review } from '@/core/types';

export interface Session {
  id: string;
  /** Practice, if nothing else is said. */
  mode?: Mode;
  /** Exercise ids in order. */
  items: string[];
  results: { exerciseId: string; points: number; maxPoints: number }[];
  /** The unfinished answer to the current exercise. */
  draft: unknown;
}

export const isOpen = (session: Session | null): session is Session => session !== null && session.results.length < session.items.length;

/** Takes one item per kind in turn, so a round of drills does not repeat the same pattern. */
export function mixKinds(items: Exercise[]): Exercise[] {
  const groups = new Map<string, Exercise[]>();
  for (const item of items) {
    const kind = item.type === 'drill_order' || item.type === 'drill_choice' ? `${item.rule} ${item.type}` : item.type;
    groups.set(kind, [...(groups.get(kind) ?? []), item]);
  }
  const queues = [...groups.values()];
  const longest = Math.max(0, ...queues.map((queue) => queue.length));
  return Array.from({ length: longest }, (_, i) => queues.flatMap((queue) => queue[i] ?? [])).flat();
}

/** Chooses the exercises for one or more rounds. */
export function buildItems(options: {
  /** `items` overrides how many exercises a normal round of this part has. */
  steps: { part: ExamPart; items?: number }[];
  itemsOf: (part: ExamPart) => Exercise[];
  attempts: Attempt[];
  reviews: Review[];
  now: number;
}): string[] {
  const { steps, itemsOf, attempts, reviews, now } = options;
  return steps.flatMap(({ part, items: wanted }) => {
    const count = wanted ?? rounds[part]?.items ?? 5;
    const items = itemsOf(part);
    const picked = part === 'vocab' ? pickCards(items, reviews, now, count) : pickItems(part === 'grammar' ? mixKinds(items) : items, attempts, count);
    return picked.map((item) => item.id);
  });
}
