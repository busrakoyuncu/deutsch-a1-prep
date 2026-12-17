/** Several rounds can be open at once: the one on screen, and others that wait until someone comes back to them. */
export interface Desk<T> {
  current: T | null;
  /** Newest first. */
  waiting: T[];
}

interface Rules<T> {
  /** Says what a round is about. There is at most one open round per key. */
  keyOf: (round: T) => string;
  /** False for finished rounds and for rounds nobody has answered anything in. */
  worthKeeping: (round: T) => boolean;
}

/** Goes to the open round with this key, or starts a new one. Whatever was begun before stays open. */
export function switchRound<T>({ current, waiting }: Desk<T>, key: string, create: () => T, { keyOf, worthKeeping }: Rules<T>, fresh = false): Desk<T> {
  const same = (round: T) => keyOf(round) === key;
  if (current && same(current) && worthKeeping(current) && !fresh) return { current, waiting };
  const others = waiting.filter((round) => !same(round));
  return {
    current: (fresh ? undefined : waiting.find(same)) ?? create(),
    waiting: current && !same(current) && worthKeeping(current) ? [current, ...others] : others,
  };
}
