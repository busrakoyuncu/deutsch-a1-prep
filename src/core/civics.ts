import { z } from 'zod';
import { civicsAnswer, civicsText, type CivicsQuestion } from '../content/schema';
import { shuffled } from './shuffle';
import type { CivicsAttempt } from './types';

/** The real test: 30 general questions and 3 about the state. 15 right answers pass, citizenship needs 17. */
export const civicsTest = { general: 30, state: 3, total: 33, minutes: 60, pass: 15, citizenship: 17 } as const;

/** Puts the official text and our answers together. Throws when an answer is missing, so no question appears without one. */
export function joinCivics(text: unknown, answerFile: unknown): CivicsQuestion[] {
  const answers = z.record(z.string(), civicsAnswer).parse(answerFile);
  return z.array(civicsText).parse(text).map((question) => {
    const answer = answers[question.id];
    if (!answer) throw new Error(`${question.id} has no answer`);
    return { ...question, ...answer };
  });
}

export type Verdict = 'citizenship' | 'passed' | 'notYet';
/** An answer is right only if it was given and its question still exists. A question that was left open is never right. */
export const isRight = (answer: number | undefined, question: Pick<CivicsQuestion, 'correct'> | undefined): boolean =>
  answer !== undefined && question !== undefined && answer === question.correct;

/** How many of a test's questions would be right at this share, rounded down: an estimate must not be rounded up onto a pass mark. */
export const expectedRight = (known: number, answered: number): number => (answered > 0 ? Math.floor((known / answered) * civicsTest.total) : 0);

export const verdictOf = (right: number): Verdict => (right >= civicsTest.citizenship ? 'citizenship' : right >= civicsTest.pass ? 'passed' : 'notYet');

export interface Standing {
  right: boolean;
  at: number;
}

/** The latest answer to every question. A question counts as known when that answer was right. */
export function standings(attempts: CivicsAttempt[]): Map<string, Standing> {
  const latest = new Map<string, Standing>();
  for (const { exerciseId, at, points } of attempts) {
    const known = latest.get(exerciseId);
    if (!known || at >= known.at) latest.set(exerciseId, { right: points > 0, at });
  }
  return latest;
}

export const knownOf = (questions: CivicsQuestion[], standing: Map<string, Standing>) => questions.filter((question) => standing.get(question.id)?.right);
export const mistakesOf = (questions: CivicsQuestion[], standing: Map<string, Standing>) => questions.filter((question) => standing.get(question.id)?.right === false);

/** At most this share of a round repeats earlier mistakes, so there is always something new as well. */
const MISTAKE_SHARE = 0.3;

/** A round of practice: some earlier mistakes, then new questions, then the ones not seen for longest. In mixed order. */
export function pickQuestions(questions: CivicsQuestion[], attempts: CivicsAttempt[], count: number, seed: string): string[] {
  const standing = standings(attempts);
  const mixed = shuffled(questions, seed);
  const oldestFirst = (a: CivicsQuestion, b: CivicsQuestion) => (standing.get(a.id)?.at ?? 0) - (standing.get(b.id)?.at ?? 0);
  const mistakes = mistakesOf(mixed, standing).sort(oldestFirst);
  const fresh = mixed.filter((question) => !standing.has(question.id));
  const known = knownOf(mixed, standing).sort(oldestFirst);

  const share = Math.round(count * MISTAKE_SHARE);
  const ranked = [...mistakes.slice(0, share), ...fresh, ...mistakes.slice(share), ...known];
  return shuffled(ranked.slice(0, count), seed).map((question) => question.id);
}

/** Draws the questions for a test simulation. The ones about the state come last, like in the real test. */
export function drawTest(questions: CivicsQuestion[], seed: string): string[] {
  const draw = (pool: CivicsQuestion[], count: number) => shuffled(pool, seed).slice(0, count);
  return [...draw(questions.filter((q) => !q.state), civicsTest.general), ...draw(questions.filter((q) => q.state), civicsTest.state)].map((q) => q.id);
}

/** Order in which the options appear. Mixed, so nobody learns positions by heart, but years, amounts and picture numbers stay in order. */
export function optionOrder(question: CivicsQuestion, seed: string): number[] {
  const order = question.options.map((_, i) => i);
  return question.options.every((option) => /^(Bild )?\d/.test(option)) ? order : shuffled(order, `${seed}${question.id}`);
}

export interface PastTest {
  at: number;
  right: number;
  total: number;
}

/** Finished test simulations, newest first. */
export function pastTests(attempts: CivicsAttempt[]): PastTest[] {
  const tests = new Map<string, PastTest>();
  for (const { mode, deviceId, at, points } of attempts) {
    if (mode !== 'mock') continue;
    const key = `${deviceId} ${at}`;
    const test = tests.get(key) ?? { at, right: 0, total: 0 };
    tests.set(key, { at, right: test.right + points, total: test.total + 1 });
  }
  return [...tests.values()].sort((a, b) => b.at - a.at);
}
