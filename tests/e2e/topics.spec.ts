import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { prepare } from './helpers';

type Item = { id: string; type: 'fill' | 'build' | 'write' | 'hear'; text?: string; answers?: string[]; tiles?: string[]; meaning: { en: string } };
type Topic = { id: string; title: { en: string }; match: { id: string; de: string; meaning: { en: string } }[] } & Record<'fill' | 'build' | 'hear' | 'write' | 'mixed', Item[]>;
const order = JSON.parse(readFileSync('content/course/order.json', 'utf8')) as string[];
const topic = (id: string) => JSON.parse(readFileSync(`content/course/${id}.json`, 'utf8')) as Topic;

const group = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const given = (id: string, right = true) => ({ id: `a-${id}`, deviceId: 'd', at: 1, track: 'course', examPart: 'course', exerciseId: id, mode: 'practice', points: right ? 1 : 0, maxPoints: 1, responses: '', errorTags: [], durationMs: 0, selfRated: false });
const idsOf = (one: Topic) => [...one.match, ...one.fill, ...one.build, ...one.hear, ...one.write, ...one.mixed].map(({ id }) => id);
const withCourse = (page: Page, ids: string[]) => prepare(page, { 'a1.unsaved': { attempts: ids.map((id) => given(id)), reviews: [] } });

async function solve(box: Locator, items: Item[]) {
  for (const item of items) {
    if (item.type === 'build') {
      const pool = box.locator('[data-pool]').first();
      for (const tile of item.tiles!) await pool.getByRole('button', { name: tile, exact: true }).first().click();
    } else {
      const field = box.locator('input[data-answer]').first();
      await field.fill(item.answers![0]!);
      await field.press('Enter');
    }
  }
}

test('a whole topic: every answer is checked, and the title gets its check', async ({ page }) => {
  test.setTimeout(90_000);
  const hello = topic('hello');
  await page.goto('/learn-a1');
  await page.getByRole('link', { name: /^Hello and goodbye/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hello and goodbye');

  const match = group(page, 'Match the meanings');
  for (const pair of hello.match) {
    await match.getByRole('button', { name: pair.de, exact: true }).click();
    await match.getByRole('button', { name: pair.meaning.en, exact: true }).click();
  }
  await expect(match.locator('button[data-tile]')).toHaveCount(0);
  await solve(group(page, 'Write the missing word'), hello.fill);
  await solve(group(page, 'Put the words in order'), hello.build);
  await solve(group(page, 'Listen and write'), hello.hear);
  await solve(group(page, 'Write it in German'), hello.write);
  await expect(page.getByRole('heading', { level: 1 })).not.toContainText('Everything');
  await solve(group(page, 'Mixed questions'), hello.mixed);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Everything in this topic was right.');

  // It is saved, and the list shows it.
  await page.goto('/learn-a1');
  await expect(page.getByRole('link', { name: new RegExp(`^Hello and goodbye.*${idsOf(hello).length} right, 0 tried, 0 open`) })).toBeVisible();
  await expect(page.getByText('1 topic complete')).toBeVisible();
  // Practising again opens the exercises, and the check stays.
  await page.goto('/learn-a1/hello');
  await page.getByRole('button', { name: 'Practise again' }).click();
  await expect(page.locator('input[data-answer]').first()).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Everything in this topic was right.');
});

test('a wrong answer says where to look, shows the answer on request and stays open until it is right', async ({ page }) => {
  await page.goto('/learn-a1/introducing');
  const box = group(page, 'Write the missing word');
  const field = box.locator('input[data-answer]').first();
  await field.fill('heißt');
  await field.press('Enter');
  await expect(box.getByText('Almost. Look at the letters in heißt.')).toBeVisible();
  await expect(box.getByText('With ich the verb ends in e.')).toBeVisible();
  await box.getByRole('button', { name: 'Show the answer' }).click();
  await expect(box.getByText('Ich heiße Tom.')).toBeVisible();
  await expect(field).toBeFocused();
  // It goes as soon as typing starts, and a right word is seen without pressing anything.
  await field.pressSequentially('heiss');
  await expect(box.getByText('Ich heiße Tom.')).toBeHidden();
  await field.pressSequentially('e');
  await expect(box.getByText('Right. This is how it looks with German letters.')).toBeVisible();
  await expect(box.locator('input[data-answer]').first()).toBeFocused();
});

test('leaving a gap checks it, and a pause does not call a half-written word wrong', async ({ page }) => {
  await page.goto('/learn-a1/accusative');
  const box = group(page, 'Write the missing word');
  const field = box.locator('input[data-answer]').first();
  await field.fill('ein');
  await page.waitForTimeout(1200);
  await expect(box.getByRole('button', { name: 'Show the answer' })).toBeHidden();
  await box.locator('input[data-answer]').nth(1).focus();
  await expect(box.getByText(/Look at ein\./)).toBeVisible();
});

test('a small letter at the start of a sentence is fine, and the same wrong word is answered every time', async ({ page }) => {
  await page.goto('/learn-a1/articles');
  const box = group(page, 'Write the missing word');
  const first = box.locator('input[data-answer]').first();
  for (let time = 0; time < 2; time += 1) {
    await first.fill('Die');
    await first.press('Enter');
    await expect(box.getByText('Look at Die.')).toBeVisible();
    await first.fill('D');
    await expect(box.getByText('Look at Die.')).toBeHidden();
  }
  const clock = box.locator('input[data-answer]').nth(4);
  await clock.fill('sie');
  await clock.press('Enter');
  await expect(box.getByText('Die Uhr ist neu. Sie ist teuer.')).toBeVisible();
});

test('a wrong pair and a wrong order can be tried again', async ({ page }) => {
  await page.goto('/learn-a1/questions');
  const match = group(page, 'Match the meanings');
  await match.getByRole('button', { name: 'was?', exact: true }).click();
  await match.getByRole('button', { name: 'when?', exact: true }).click();
  await expect(match.getByText('was? does not mean "when?". Try another one.')).toBeVisible();

  const build = group(page, 'Put the words in order');
  const [first] = topic('questions').build;
  const pool = build.locator('[data-pool]').first();
  for (const tile of [...first!.tiles!].reverse()) await pool.getByRole('button', { name: tile, exact: true }).click();
  await expect(build.getByText('All the words are there, but the order is not right yet.')).toBeVisible();
  await build.getByRole('button', { name: 'Try again' }).click();
  await solve(build, [first!]);
  await expect(build.getByText('Kommst du aus Spanien?', { exact: true })).toBeVisible();
});

test('the extra letters go into the gap and do not count as leaving it', async ({ page }) => {
  await page.goto('/learn-a1/alphabet');
  const box = group(page, 'Write the missing word');
  const field = box.locator('input[data-answer]').nth(5);
  await field.click();
  await box.getByRole('button', { name: 'ö', exact: true }).click();
  await expect(box.getByText('schön', { exact: true })).toBeVisible();
});

test('answers given before are there again, and exam progress does not change', async ({ page }) => {
  const letters = idsOf(topic('alphabet'));
  await withCourse(page, letters);
  await page.goto('/learn-a1');
  await expect(page.getByRole('region', { name: 'Overall progress' }).getByText(String(letters.length), { exact: true })).toBeVisible();
  await page.goto('/exam');
  await expect(page.getByText(/^0\s*answered right$/)).toBeVisible();
});

// In parts, so that they run side by side.
const PARTS = 4;
for (let part = 0; part < PARTS; part += 1) {
  test(`every topic opens and fits a narrow phone (${part + 1} of ${PARTS})`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.setViewportSize({ width: 320, height: 640 });
    for (const id of order.filter((_, i) => i % PARTS === part)) {
      await page.goto(`/learn-a1/${id}`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(topic(id).title.en);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${id} is wider than 320px`).toBeLessThanOrEqual(0);
      const words = await page.locator('main').innerText();
      expect(words, id).not.toMatch(/<\/?de>|\bcourse\.\w|undefined/);
    }
    expect(errors).toEqual([]);
  });
}

test('the app opens on Learn A1, and its name leads back there', async ({ page }) => {
  await page.goto('/');
  const tab = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Learn A1' });
  await expect(page).toHaveURL('/');
  await expect(tab).toHaveAttribute('aria-current', 'page');
  for (const path of ['/exam', '/lid', '/part/H1', '/settings']) {
    await page.goto(path);
    await expect(tab).not.toHaveAttribute('aria-current');
    await page.getByRole('banner').getByRole('link', { name: 'Deutsch A1' }).click();
    await expect(page).toHaveURL('/');
  }
  await tab.click();
  await expect(page).toHaveURL('/learn-a1');
  await expect(tab).toHaveAttribute('aria-current', 'page');
  await page.goto('/topics/hello');
  await expect(page).toHaveURL('/learn-a1/hello');
});
