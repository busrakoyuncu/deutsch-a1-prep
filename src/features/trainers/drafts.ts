import { z } from 'zod';

/**
 * What was typed or chosen before leaving comes back from the browser's storage. It is taken over only when it looks
 * the way its exercise writes it. Anything else counts as nothing written, so a damaged value can never break an exercise.
 */
const fields = z.record(z.string(), z.string());
const listening = z.object({ plays: z.number().int().nonnegative(), choice: z.string().nullable().catch(null) });

export type ListeningDraft = z.infer<typeof listening>;

/** A form: the text of each field. */
export const formDraft = (draft: unknown): Record<string, string> => fields.safeParse(draft).data ?? {};

/** A recording: how often it was played, and the answer chosen so far. */
export const listeningDraft = (draft: unknown): ListeningDraft => listening.safeParse(draft).data ?? { plays: 0, choice: null };

/** A text: one answer per statement. */
export const textDraft = (draft: unknown, statements: number): (string | null)[] =>
  z.array(z.string().nullable()).length(statements).safeParse(draft).data ?? Array.from({ length: statements }, () => null);

/** A sentence: the tiles in the order they were placed, each of them once, after the tiles that are fixed at the start. */
export function orderDraft(draft: unknown, tiles: number, start: number[]): number[] {
  const placed = z.array(z.number().int().min(0).max(tiles - 1)).safeParse(draft).data;
  if (!placed || new Set(placed).size !== placed.length) return start;
  return start.every((tile, i) => placed[i] === tile) ? placed : start;
}

const turn = z.object({
  text: z.string(),
  /** How long it took to start, in milliseconds. Measured once, at the first try. */
  ms: z.number().nonnegative().optional(),
  /** True if any of it came through the microphone. */
  spoken: z.boolean().catch(false),
  /** The points the learner gave it. */
  level: z.number().nonnegative().optional(),
});
const speaking = z.object({ stage: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]), turns: z.tuple([turn, turn]) });

export type SpeakingTurn = z.infer<typeof turn>;
export type SpeakingDraft = z.infer<typeof speaking>;

/** A speaking card: where the little conversation stands, and what was said in each of its two turns. */
export const speakingDraft = (draft: unknown): SpeakingDraft =>
  speaking.safeParse(draft).data ?? { stage: 0, turns: [{ text: '', spoken: false }, { text: '', spoken: false }] };
