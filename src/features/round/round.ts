import { z } from 'zod';
import type { ExamPart, Exercise } from '@/content/schema';
import { pickCards } from '@/core/srs';
import { pickItems, rounds } from '@/core/suggest';
import type { Attempt, Mode, Review } from '@/core/types';

export interface Round {
  id: string;
  /** What the round is about, see `keyOf`. Missing in rounds from older versions. */
  key?: string;
  /** Practice, if nothing else is said. */
  mode?: Mode;
  /** Exercise ids in order. */
  items: string[];
  /** Forms that were answered before, and how often. They are shown with other details, see `exerciseShown`. */
  times?: Record<string, number>;
  results: { exerciseId: string; points: number; maxPoints: number }[];
  /** The unfinished answer to the current exercise. */
  draft: unknown;
}

/** What a stored round must look like to be continued. */
export const roundShape: z.ZodType<Round> = z.object({
  id: z.string(),
  key: z.string().optional(),
  mode: z.enum(['practice', 'mock', 'check']).optional(),
  items: z.array(z.string()),
  times: z.record(z.string(), z.number()).optional(),
  results: z.array(z.object({ exerciseId: z.string(), points: z.number(), maxPoints: z.number() })),
  draft: z.unknown().transform((draft) => draft ?? null),
});

export const isOpen = (round: Round | null): round is Round => round !== null && round.results.length < round.items.length;

/** Forms and messages are practised one at a time, so each of them is a round of its own. */
export const isSingle = (part: ExamPart) => part === 'S1' || part === 'S2';

/**
 * Names a round, so that it can be continued where it was started:
 * a part (`L3`), a topic or rule (`vocab:wohnen`, `grammar:modal`), one form or message (`S2:msg-kurs`), or `check`.
 */
export function keyOf(round: Round, partOf: (id: string) => ExamPart | undefined): string {
  if (round.key) return round.key;
  if (round.mode === 'check') return 'check';
  const [first = ''] = round.items;
  const part = partOf(first);
  return part === undefined ? '' : isSingle(part) ? `${part}:${first}` : part;
}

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
