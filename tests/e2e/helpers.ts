import { expect, type Locator, type Page } from '@playwright/test';
import { readdirSync, readFileSync } from 'node:fs';

type Listed = { id: string; examPart: string; pool?: string };
const exercises = readdirSync('content/a1')
  .filter((file) => file.endsWith('.json') && file !== 'lexicon.json')
  .flatMap((file) => JSON.parse(readFileSync(`content/a1/${file}`, 'utf8')) as Listed[]);

/** The practice exercises of one exam part. The tests count with the content, so a new exercise breaks none of them. */
export const inPart = (part: string) => exercises.filter((item) => item.examPart === part && item.pool !== 'mock');

export const pages = ['/', '/exam', '/part/H1', '/part/L3', '/part/S1', '/part/S2', '/part/P1', '/part/P2', '/part/P3', '/part/vocab', '/part/vocab/person', '/part/grammar', '/part/grammar/numbers', '/mock/mock-1', '/lid', '/learn-a1', '/learn-a1/review', '/learn-a1/words', '/learn-a1/hello', '/learn-a1/things', '/learn-a1/rules', '/guide', '/settings', '/nowhere'];

/** One exercise of every type. */
export const samples = ['form-fitness', 'msg-geburtstag', 'l1-mail-umzug', 'l2-fahrrad', 'l3-baeckerei', 'h1-geburtstag', 'h1-kino', 'h2-flughafen', 'h3-sofa', 'order-freizeit-schach', 'choice-v2-freizeit', 'v-wohnung', 'p2-fruehstueck', 'p3-stift'];

/** The big number on a home page: how many exercises or questions were answered right. */
export const expectRight = (page: Page, count: number, message?: string) =>
  expect(page.getByText(new RegExp(`^${count}\\s*answered right$`)), message).toBeVisible();

/** Puts values into the browser's storage before the app starts. */
export const prepare = (page: Page, values: Record<string, unknown>) =>
  page.addInitScript((entries) => {
    if (sessionStorage.getItem('filled')) return;
    sessionStorage.setItem('filled', 'yes');
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, JSON.stringify(value));
  }, values);

/** Opens the app with a round that has just begun. */
export const withRound = (page: Page, items: string[]) => prepare(page, { 'a1.session': { id: 'test', items, results: [], draft: null } });

/** An answer as the app keeps it until it is saved. */
export const answered = (exerciseId: string, examPart: string, points = 1, maxPoints = 1) => ({
  id: `a-${exerciseId}-${points}`, deviceId: 'd', at: 1, track: 'a1', exerciseId, examPart, mode: 'practice', points, maxPoints, responses: '', errorTags: [] as string[], durationMs: 1, selfRated: false,
});

/** Opens the app with these answers already given. */
export const withAnswers = (page: Page, attempts: ReturnType<typeof answered>[], more: Record<string, unknown> = {}) =>
  prepare(page, { 'a1.unsaved': { attempts, reviews: [] }, ...more });

/** The words of a row's name that are broken over two lines. A name may wrap between words, never inside one. */
export const brokenWords = (row: Locator, name: string) => row.evaluate((element, text) => {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node && !node.textContent?.startsWith(text)) node = walker.nextNode();
  if (!node) return [`"${text}" is not in the row`];
  const found = node;
  return [...text.matchAll(/\S+/g)].filter((word) => {
    const range = document.createRange();
    range.setStart(found, word.index);
    range.setEnd(found, word.index + word[0].length);
    return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1;
  }).map((word) => word[0]);
}, name);
