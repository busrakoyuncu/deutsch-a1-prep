import type { DrillChoice, DrillOrder } from '@/content/schema';
import { shuffled } from './shuffle';

/** The first letter as a capital, by German rules. */
export const capital = (text: string): string => text.charAt(0).toLocaleUpperCase('de') + text.slice(1);
const small = (text: string) => text.charAt(0).toLocaleLowerCase('de') + text.slice(1);

const ruleTags: Record<DrillOrder['rule'], string> = {
  verbs: 'grammar.verb-form',
  articles: 'grammar.article',
  accusative: 'grammar.accusative',
  negation: 'grammar.negation',
  possessive: 'grammar.possessive',
  prepositions: 'grammar.preposition',
  numbers: 'grammar.numbers',
  past: 'grammar.past',
  statement: 'order.verb-second',
  inversion: 'order.verb-second',
  'w-question': 'order.question-order',
  'yes-no': 'order.question-order',
  modal: 'order.infinitive-end',
  separable: 'order.infinitive-end',
  request: 'order.infinitive-end',
};
export const drillTag = (drill: DrillOrder | DrillChoice): string => ruleTags[drill.rule];

/** The German sentence of a choice drill: its gap ("…" in the German line of the prompt) filled with the right option, or else the right option. */
export function choiceSentence(drill: DrillChoice): string {
  const right = drill.options[drill.correct] ?? '';
  const [, ...german] = drill.prompt.en.split('\n');
  const line = german.join('\n');
  if (!line.includes('…')) return right;
  const filled = line.replace('…', right);
  return line.startsWith('…') ? capital(filled) : filled;
}

/**
 * Tiles as shown on screen. A capital letter would give away the first word of a question, so that tile gets a small one.
 * The content check makes sure this only ever happens to a verb, a question word or a preposition: a noun or "Sie" keeps its capital.
 */
export const tileLabels = (drill: DrillOrder): string[] => drill.tiles.map((tile, i) => (i === 0 && !drill.fixedStart ? small(tile) : tile));

export const sentenceFrom = (drill: DrillOrder, order: number[]): string => `${capital(order.map((i) => tileLabels(drill)[i]).join(' '))}${drill.end}`;

export const solution = (drill: DrillOrder): string => sentenceFrom(drill, drill.tiles.map((_, i) => i));

/** Two tiles with the same text are interchangeable, so sentences are compared and not tile numbers. */
export function checkOrder(drill: DrillOrder, order: number[]): 'right' | 'alternative' | 'wrong' {
  const typed = sentenceFrom(drill, order);
  if (typed === solution(drill)) return 'right';
  return drill.alternatives.some((alternative) => sentenceFrom(drill, alternative) === typed) ? 'alternative' : 'wrong';
}

/** Tile numbers in a mixed order that is never already the right sentence. */
export function mixedTiles(drill: DrillOrder, seed: string): number[] {
  const open = drill.tiles.map((_, i) => i).slice(drill.fixedStart ? 1 : 0);
  const start = drill.fixedStart ? [0] : [];
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const mixed = shuffled(open, `${seed}${attempt}`);
    if (checkOrder(drill, [...start, ...mixed]) === 'wrong') return mixed;
  }
  return [...open].reverse();
}
