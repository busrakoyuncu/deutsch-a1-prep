import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { prepare, withAnswers } from './helpers';

const read = <T,>(file: string) => JSON.parse(readFileSync(`content/${file}`, 'utf8')) as T;
type Item = { id: string; answers?: string[]; tiles?: string[]; end?: string; type?: string };
const accusative = read<{ fill: Item[]; match: { id: string }[] }>('course/accusative.json');
const hello = read<{ match: { id: string }[]; write: Item[] }>('course/hello.json');
const talk = read<Record<string, { lines: { de: string; meaning: { en: string } }[] }>>('course-more/dialogues.json').hello!.lines;

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const card = (page: Page) => page.getByRole('region', { name: 'Meaning of the word' });
const group = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const accessible = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id} ${v.nodes[0]?.html}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
};
const answer = (exerciseId: string, at: number, points: number) => ({ id: `a-${exerciseId}-${at}`, deviceId: 'd', at, track: 'course', exerciseId, examPart: 'course', mode: 'practice', points, maxPoints: 1, responses: '', errorTags: [] as string[], durationMs: 0, selfRated: false });

test('a tap on a German word shows its meaning, and a saved word can be practised', async ({ page }) => {
  await page.goto('/learn-a1/articles');
  await page.locator('[data-word]', { hasText: /^Tisch$/ }).first().click();
  await expect(card(page)).toContainText('der Tisch');
  await expect(card(page)).toContainText('table');
  await card(page).getByRole('button', { name: 'Save der Tisch' }).click();
  await expect(card(page).getByRole('button', { name: 'Save der Tisch' })).toHaveAttribute('aria-pressed', 'true');
  await accessible(page);
  await page.keyboard.press('Escape');
  await expect(card(page)).toHaveCount(0);
  await page.locator('[data-word]', { hasText: /^Lampe$/ }).first().click();
  await card(page).getByRole('button', { name: 'Save die Lampe' }).click();

  await page.goto('/learn-a1/words');
  await expect(group(page, 'Saved words').getByRole('listitem')).toHaveCount(2);
  await accessible(page);
  const pairs = group(page, 'Match the meanings');
  for (const [word, meaning] of [['der Tisch', 'table'], ['die Lampe', 'lamp']] as const) {
    await pairs.getByRole('button', { name: word, exact: true }).click();
    await pairs.getByRole('button', { name: meaning, exact: true }).click();
  }
  await expect(pairs.locator('button[data-tile]')).toHaveCount(0);
  const write = group(page, 'Write it in German');
  // With its article or without it.
  const table = write.locator('form', { hasText: 'table' }).locator('input');
  await table.fill('Tisch');
  await table.press('Enter');
  await expect(write.getByText('lamp')).toBeVisible();
  await expect(write.locator('input[data-answer]')).toHaveCount(1);
  // Taken off the list, the word can be put back until the next round.
  await group(page, 'Saved words').getByRole('button', { name: 'Save der Tisch' }).click();
  await page.reload();
  await expect(group(page, 'Saved words').getByRole('listitem')).toHaveCount(1);
});

test('without saved words the page says how to save one', async ({ page }) => {
  await page.goto('/learn-a1/words');
  await expect(page.getByText('No words yet.')).toBeVisible();
});

test('the review brings back what was answered, the wrong ones first', async ({ page }) => {
  await page.goto('/learn-a1');
  await expect(page.getByRole('link', { name: 'Mixed review' })).toHaveCount(0);
  const wrong = accusative.fill[0]!;
  await withAnswers(page, [answer(wrong.id, 5, 0), answer(hello.write[0]!.id, 1, 1), ...hello.match.slice(0, 4).map(({ id }, i) => answer(id, 2 + i, 1))]);
  await page.evaluate(() => sessionStorage.clear());
  await page.goto('/learn-a1');
  await page.getByRole('link', { name: 'Mixed review' }).click();
  await expect(title(page)).toHaveText('Mixed review');
  await accessible(page);
  const sentences = group(page, 'Mixed questions');
  const fields = sentences.locator('input[data-answer]');
  await expect(fields).toHaveCount(2);
  await fields.first().fill(wrong.answers![0]!);
  await fields.first().press('Enter');
  await expect(fields).toHaveCount(1);
  await fields.first().fill(hello.write[0]!.answers![0]!);
  await fields.first().press('Enter');
  await expect(fields).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'What you have, need and look for' })).toBeVisible();
  await page.getByRole('button', { name: 'Another round' }).click();
  await expect(fields).toHaveCount(2);
});

test('a conversation can be read, and one part of it taken', async ({ page }) => {
  await page.goto('/learn-a1/hello');
  const box = group(page, 'A short conversation');
  await expect(box.getByRole('listitem')).toHaveCount(talk.length);
  await box.getByRole('button', { name: 'Take the second part' }).click();
  // The other person has begun, and what I say stands there in English only.
  await expect(box.getByRole('listitem')).toHaveCount(1);
  await expect(box.getByText(talk[1]!.meaning.en)).toBeVisible();
  const field = box.getByLabel('What you said');
  await field.fill('Hallo');
  await box.getByRole('button', { name: 'Check' }).click();
  await expect(box.getByText('That was different.')).toBeVisible();
  await field.fill(talk[1]!.de.toLowerCase());
  await box.getByRole('button', { name: 'Check' }).click();
  await expect(box.getByRole('listitem')).toHaveCount(3);
  await box.getByRole('button', { name: 'Show the answer' }).click();
  await expect(box.getByText(talk[3]!.de)).toBeVisible();
  await box.getByRole('button', { name: 'Go on' }).click();
  await expect(box.getByRole('listitem')).toHaveCount(5);
  await expect(box.getByText('That was the whole conversation.')).toBeVisible();
  await box.getByRole('button', { name: 'Show all lines' }).click();
  await expect(box.getByRole('listitem')).toHaveCount(talk.length);
});

test('the search finds topics and words, in German and in English', async ({ page }) => {
  await page.goto('/');
  const field = page.getByRole('searchbox', { name: 'Search' });
  await field.fill('dative');
  await expect(group(page, 'Topics').getByRole('link', { name: /^The dative/ })).toBeVisible();
  await expect(group(page, 'A1.1')).toHaveCount(0);
  // Back from a result, the search is still there.
  await group(page, 'Topics').getByRole('link', { name: /^The dative/ }).click();
  await expect(title(page)).toHaveText('The dative: me, you, him');
  await page.goBack();
  await expect(field).toHaveValue('dative');
  await field.fill('gemuese');
  await expect(group(page, 'Words')).toContainText('das Gemüse');
  await accessible(page);
  await field.fill('qqqq');
  await expect(page.getByText('Nothing found.')).toBeVisible();
  await field.fill('');
  await expect(group(page, 'A1.1')).toBeVisible();
});

test('a topic leads to the exam, and the exam back to the topic', async ({ page }) => {
  await page.goto('/learn-a1/past-haben');
  await group(page, 'Use it in the A1 exam').getByRole('link').first().click();
  await expect(page).toHaveURL('/part/grammar/past');
  await group(page, 'Explained in Learn A1').getByRole('link', { name: 'Talking about the past', exact: true }).click();
  await expect(page).toHaveURL('/learn-a1/past-haben');
});

test('saved words move with the progress file and go with "Start from zero"', async ({ browser, page }) => {
  await prepare(page, { 'a1.words': ['der Tisch', 'gehen'] });
  await page.goto('/settings');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save progress as a file' }).click()]);
  const other = await (await browser.newContext()).newPage();
  await other.goto('http://localhost:4179/settings');
  const count = () => other.evaluate(() => (JSON.parse(localStorage.getItem('a1.words') ?? '[]') as string[]).length);
  await other.locator('input[type=file]').setInputFiles((await download.path())!);
  await expect.poll(count).toBe(2);
  await other.getByRole('button', { name: 'Delete my progress' }).click();
  await other.getByRole('button', { name: 'Yes, delete them' }).click();
  await expect.poll(count).toBe(0);
  await other.context().close();
});
