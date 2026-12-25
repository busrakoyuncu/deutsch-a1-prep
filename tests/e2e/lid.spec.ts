import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { brokenWords, expectRight, prepare } from './helpers';

// The official questions are not in git, so these tests read them from the local file and only run where it exists.
const file = 'content/lid/questions.json';
test.skip(!existsSync(file), 'content/lid is not there');
interface Official { id: string; question: string; options: string[]; translation: { en: { question: string } } }
const questions: Official[] = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
const official = (id: string) => questions.find((question) => question.id === id)!;

const answers: Record<string, { correct: number }> = JSON.parse(readFileSync('content/civics/answers.json', 'utf8'));
const items = [...Array.from({ length: 30 }, (_, i) => `lid-${i + 101}`), 'lid-berlin-1', 'lid-berlin-2', 'lid-berlin-3'];
const right = (id: string) => answers[id]!.correct;

/** A test with this many right answers. The rest is wrong, except the last one, which is open. */
const testRun = (count: number, change = {}) => ({
  id: 'test', items, position: 33, seconds: 0, finished: false,
  answers: Object.fromEntries(items.slice(0, 32).map((id, i) => [id, i < count ? right(id) : (right(id) + 1) % 4])),
  ...change,
});

test('practising explains mistakes and remembers them', async ({ page }) => {
  const [emblem, threshold] = [official('lid-21'), official('lid-127')];
  await prepare(page, { 'a1.lid-practice': { id: 'x', items: [emblem.id, threshold.id], answers: [] } });
  await page.goto('/lid/practice');
  // Picture questions keep their order, so the third key is "Bild 3".
  await expect(page.getByRole('img', { name: /Four emblems/ })).toBeVisible();
  await page.keyboard.press('3');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Not right')).toBeVisible();
  await expect(page.getByText('A black eagle on gold.')).toBeVisible();
  await page.getByRole('button', { name: 'Next' }).click();

  await expect(page.getByText(threshold.translation.en.question)).toBeHidden();
  await page.getByRole('button', { name: 'Translation' }).click();
  await expect(page.getByText(threshold.translation.en.question)).toBeVisible();
  await page.getByText(threshold.options[right(threshold.id)]!).click();
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(page.getByText('1 of 2 right')).toBeVisible();
  await expect(page.getByRole('heading', { name: emblem.question })).toBeVisible();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('1 of 2 right');
  await expect(page.getByRole('img', { name: '1 right, 1 tried, 0 open' })).toBeVisible();

  await page.getByRole('link', { name: 'Overview' }).click();
  await expectRight(page, 1);
  await expect(page.getByText('of 310 questions')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Where you left off' })).toBeVisible();
  await page.getByRole('button', { name: 'My mistakes (1)' }).click();
  await expect(page.getByRole('heading', { name: emblem.question })).toBeVisible();

  // The civics test has nothing to do with the A1 progress.
  await page.goto('/exam');
  await expectRight(page, 0);
});

test('the home page has the same two columns as the A1 one', async ({ page }) => {
  await page.goto('/lid');
  type Box = { x: number; y: number; width: number; height: number };
  const box = async (name: string): Promise<Box> => {
    const found = await page.getByRole('region', { name }).boundingBox();
    if (!found) throw new Error(`no field "${name}"`);
    return found;
  };
  const [here, overall, topics, simulation, facts] = await Promise.all(['Start here', 'Overall progress', 'The nine topics', 'Test simulation', 'The real test'].map(box));
  const under = (below: Box, above: Box) => expect(below.y).toBeGreaterThan(above.y + above.height - 1);
  under(overall!, here!);
  under(simulation!, topics!);
  if ((page.viewportSize()?.width ?? 0) >= 1280) {
    // Laptop: where you are and how far on the left, the topics beside them, the two neutral fields under the topics.
    expect(topics!.x).toBeGreaterThan(here!.x + here!.width);
    expect(Math.abs(topics!.y - here!.y)).toBeLessThan(2);
    expect(facts!.x).toBeGreaterThan(simulation!.x + simulation!.width);
    expect(Math.abs(facts!.y - simulation!.y)).toBeLessThan(2);
  } else {
    // Phone: one column, in reading order.
    under(topics!, overall!);
    under(facts!, simulation!);
  }
  // No topic name is broken inside a word, not even beside the "here" mark on the narrowest phone.
  await page.setViewportSize({ width: 320, height: 700 });
  for (const topic of ['Basic rights', 'Nazi era and responsibility']) expect(await brokenWords(page.getByRole('button', { name: new RegExp(`^${topic}`) }), topic), topic).toEqual([]);
});

test('leaving a round keeps the place and the choice', async ({ page }) => {
  await page.goto('/lid');
  await expectRight(page, 0);
  await expect(page.getByText('of 310 questions')).toBeVisible();
  const start = page.getByRole('region', { name: 'Start here' });
  await expect(start.getByRole('heading')).toHaveText('Basic rights');
  await start.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('radio')).toHaveCount(4);
  await page.keyboard.press('2');
  const chosen = await page.locator('input:checked').inputValue();
  await page.getByRole('link', { name: 'Leave exercise' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: /^Basic rights/ })).toContainText('round open');
  await page.getByRole('region', { name: 'Where you left off' }).getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.locator(`input[value="${chosen}"]`)).toBeChecked();
});

test('a test shows no answers before the end, and the open questions at the end', async ({ page }) => {
  await page.goto('/lid');
  await page.getByRole('button', { name: 'Start a test' }).click();
  await expect(page.getByRole('radio')).toHaveCount(4);
  await page.keyboard.press('1');
  await page.keyboard.press('Enter');
  await expect(page.locator('header')).toContainText('2 / 33');
  await expect(page.getByText(/^(Right|Not right)$/)).toHaveCount(0);
  // Every new question takes the focus, so a screen reader reads it and Tab goes on from it.
  await expect(page.getByRole('heading', { level: 2 })).toBeFocused();

  await page.getByRole('button', { name: 'Go to the end' }).click();
  await expect(page.getByRole('heading', { name: 'Finish the test?' })).toBeFocused();
  // Much is still open: one sentence and one way on, never a wall of numbered boxes.
  await expect(page.getByText('32 questions are still open.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Question \d+$/ })).toHaveCount(0);
  await checkScreen(page, 'end with many open questions');
  await page.getByRole('button', { name: 'Go on at question 2' }).click();
  await expect(page.locator('header')).toContainText('2 / 33');

  // On the overview the open test says how far it is.
  await page.getByRole('link', { name: 'Leave exercise' }).click();
  await expect(page.getByText('1 of 33 answered')).toBeVisible();
});

for (const [count, verdict, short] of [
  [14, 'You pass with 15 right answers.', 'not passed yet'],
  [16, 'In the real test this is a pass. For citizenship you need 17.', 'passed'],
  [17, 'In the real test this is a pass, and it is enough for citizenship, too.', 'passed, enough for citizenship'],
] as const) {
  test(`${count} right answers: ${short}`, async ({ page }) => {
    await prepare(page, { 'a1.lid-test': testRun(count) });
    await page.goto('/lid/test');
    await page.getByRole('button', { name: 'Show my result' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(`${count} of 33 right`);
    await expect(page.getByText(verdict)).toBeVisible();
    await expect(page.getByText('No answer')).toHaveCount(1);
    await page.getByRole('link', { name: 'Overview' }).click();
    await expect(page.getByText(short, { exact: true })).toBeVisible();
    await expectRight(page, count);
    await expect(page.getByText(/^Estimate today: about \d+ of 33 right in a test\./)).toBeVisible();
    await expect(page.getByRole('button', { name: `My mistakes (${33 - count})` })).toBeVisible();
  });
}

test('a few open questions are named at the end, each with its way back', async ({ page }) => {
  await prepare(page, { 'a1.lid-test': testRun(10, { answers: Object.fromEntries(items.slice(0, 30).map((id) => [id, right(id)])) }) });
  await page.goto('/lid/test');
  await expect(page.getByRole('heading', { name: 'Finish the test?' })).toBeFocused();
  await expect(page.getByRole('button', { name: /^Question \d+$/ })).toHaveText(['Question 31', 'Question 32', 'Question 33']);
  await checkScreen(page, 'end with a few open questions');
  await page.getByRole('button', { name: 'Question 32' }).click();
  await expect(page.locator('header')).toContainText('32 / 33');
  await page.keyboard.press('1');
  await page.getByRole('button', { name: 'Go to the end' }).click();
  await expect(page.getByRole('button', { name: /^Question \d+$/ })).toHaveText(['Question 31', 'Question 33']);
});

test('a test has no clock, however long it takes', async ({ page }) => {
  // A timer that someone switched on in an older version stays off.
  await prepare(page, { 'a1.lid-test': testRun(10, { position: 4, seconds: 3600 }), 'a1.lid-timer': true });
  await page.goto('/lid/test');
  await expect(page.getByRole('radio')).toHaveCount(4);
  await expect(page.getByRole('timer')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Timer' })).toHaveCount(0);
  expect(await page.locator('body').innerText()).not.toMatch(/\d{1,2}:\d{2}|minutes|time/i);
  await page.keyboard.press('1');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.locator('header')).toContainText('6 / 33');
});

async function checkScreen(page: Page, name: string) {
  // Colours that are still changing have no meaningful contrast.
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map((animation) => animation.finished)));
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${name}: ${v.id} ${v.nodes[0]?.html}`)).toEqual([]);
  const size = page.viewportSize()!;
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name} is wider than 320px`).toBeLessThanOrEqual(0);
  await page.setViewportSize(size);
}

for (const scheme of ['light', 'dark'] as const) {
  test(`civics screens are accessible and fit a narrow phone (${scheme})`, async ({ page }) => {
    test.slow();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    // A picture with a credit, the longest options, and a long German word.
    await prepare(page, {
      'a1.lid-practice': { id: 'x', items: ['lid-70', 'lid-201', 'lid-262'], answers: [] },
      'a1.lid-test': testRun(16, { position: 30 }), 'a1.lid-translation': true,
    });
    await page.goto('/lid/practice');
    for (let i = 0; i < 3; i += 1) {
      await expect(page.getByRole('radio')).toHaveCount(4);
      await page.keyboard.press('1');
      await checkScreen(page, `question ${i}`);
      await page.keyboard.press('Enter');
      await expect(page.getByRole('radio').first()).toBeDisabled();
      await checkScreen(page, `answer ${i}`);
      await page.keyboard.press('Enter');
    }
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await checkScreen(page, 'round summary');
    await page.goto('/lid/test');
    await expect(page.getByRole('radio')).toHaveCount(4);
    await checkScreen(page, 'test');
    for (const position of [31, 32, 33]) {
      await expect(page.locator('header')).toContainText(`${position} / 33`);
      await page.keyboard.press('1');
      await page.keyboard.press('Enter');
    }
    await expect(page.getByRole('radio')).toHaveCount(0);
    await checkScreen(page, 'end of the test');
    await page.getByRole('button').last().click();
    await expect(page.getByRole('heading', { level: 3 })).toHaveCount(17);
    await checkScreen(page, 'result');
    await page.goto('/lid');
    await expect(page.getByRole('region', { name: 'Your last tests' })).toBeVisible();
    await checkScreen(page, 'overview');
    expect(errors).toEqual([]);
  });
}
