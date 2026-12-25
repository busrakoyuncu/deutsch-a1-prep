import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { prepare } from './helpers';

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const next = (page: Page) => page.getByRole('button', { name: 'Next', exact: true });
const at = (page: Page, step: number, total: number) => expect(page.getByText(`${step} / ${total}`, { exact: true })).toBeVisible();
const handIn = (page: Page) => page.getByRole('heading', { name: 'Hand in this section?' });

/** A browser that cannot turn speech into text, so the speaking cards are typed. */
const withoutMicrophone = (page: Page) =>
  page.addInitScript(() => {
    for (const name of ['webkitSpeechRecognition', 'SpeechRecognition']) Object.defineProperty(window, name, { value: undefined, configurable: true });
  });

/** A mock exam that was begun, as the app keeps it. */
const run = (more: Record<string, unknown> = {}) => ({ id: 'run', mock: 'mock-1', section: 0, position: 0, stage: 'running', drafts: {}, results: {}, seconds: [0, 0, 0], finished: false, ...more });

test('a mock exam is sat section by section, to a score out of 60', async ({ page }) => {
  test.slow();
  await withoutMicrophone(page);
  await page.goto('/exam');
  await page.getByRole('link', { name: 'Mock exam 1' }).click();
  await expect(title(page)).toHaveText('Mock exam 1');
  const sections = page.getByRole('listitem').filter({ hasText: /points, (\d+ minutes|no clock)/ });
  await expect(sections).toHaveText([/Hören.*15 points, 20 minutes/, /Lesen und Schreiben.*30 points, 45 minutes/, /Sprechen.*15 points, no clock/]);
  await page.getByRole('button', { name: 'Start the exam' }).click();

  // Hören: fifteen recordings. An answer is kept, never checked.
  await expect(title(page)).toHaveText('Hören Teil 1');
  await expect(page.getByRole('timer')).toHaveText('20 min left');
  for (let step = 1; step <= 15; step++) {
    await at(page, step, 15);
    await expect(page.getByRole('button', { name: 'Check' })).toHaveCount(0);
    await page.keyboard.press('1');
    await next(page).click();
    await expect(page.getByText(/^(Right|Not right)$/)).toHaveCount(0);
  }
  await expect(handIn(page)).toBeVisible();
  await expect(page.getByText('Every exercise has an answer.')).toBeVisible();
  // Enter never hands a section in.
  await page.keyboard.press('Enter');
  await expect(handIn(page)).toBeVisible();
  await page.getByRole('button', { name: 'Hand in' }).click();

  // Between two sections the exam rests on its page.
  await expect(page).toHaveURL(/\/mock\/mock-1$/);
  await expect(sections.nth(0)).toContainText('handed in');
  await expect(sections.nth(1)).toContainText('next');
  await page.getByRole('link', { name: 'Continue the exam' }).click();

  // Lesen und Schreiben on one clock. The form stays empty, the message is written.
  await expect(page.getByRole('timer')).toHaveText('45 min left');
  for (let step = 1; step <= 14; step++) {
    await at(page, step, 14);
    const part = await title(page).innerText();
    if (part === 'Schreiben Teil 2') {
      // An exam gives no help: no phrases, no English.
      await expect(page.getByText('Useful phrases')).toHaveCount(0);
      await page.getByLabel('Your message').fill('Liebe Frau Weber,\nich komme am Montag.\nViele Grüße\nAnna');
    } else if (part.startsWith('Lesen')) {
      for (let i = 0; i < 3; i++) await page.keyboard.press('1');
    }
    await next(page).click();
  }
  await expect(handIn(page)).toBeVisible();
  await expect(page.getByText('One exercise has no answer yet.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Exercise 13' })).toBeVisible();
  await page.getByRole('button', { name: 'Hand in' }).click();

  // The message gets its points from the learner, next to the samples.
  await expect(title(page)).toHaveText('Schreiben Teil 2');
  await expect(page.getByText('The section is handed in.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Change my text' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Compare with these messages' })).toBeVisible();
  for (const row of await page.getByRole('group').filter({ hasText: 'partly clear' }).all()) await row.getByText('clear', { exact: true }).click();
  await page.getByText('both fit', { exact: true }).click();
  await page.getByRole('button', { name: 'Save points' }).click();
  await expect(page).toHaveURL(/\/mock\/mock-1$/);
  await expect(sections.nth(2)).toContainText('next');
  await page.getByRole('link', { name: 'Continue the exam' }).click();

  // Sprechen: the introduction, then four cards. No clock.
  await expect(title(page)).toHaveText('Sprechen Teil 1');
  await expect(page.getByRole('timer')).toHaveCount(0);
  await expect(page.getByText('Wohnort?')).toBeVisible();
  await page.getByRole('button', { name: 'I have said it' }).click();
  await page.getByText('clear and fitting', { exact: true }).click();
  await next(page).click();
  for (let card = 2; card <= 5; card++) {
    await at(page, card, 5);
    for (const onward of ["Partner's turn", card === 5 ? 'Finish' : 'Next']) {
      await page.getByRole('textbox').fill('Wann kommen Sie?');
      await page.getByRole('button', { name: 'Check' }).click();
      await expect(page.getByRole('button', { name: 'Say it again' })).toHaveCount(0);
      await page.getByText('partly', { exact: true }).click();
      await page.getByRole('button', { name: onward, exact: true }).click();
    }
  }

  // The result: the total, the pass mark, the four skills, the time, and what to repeat.
  await expect(title(page)).toHaveText(/^\d+(\.5)? of 60 points$/);
  await expect(page.getByText(/pass mark of 36 points|The pass mark is 36 points/)).toBeVisible();
  await expect(page.getByText('are your own rating')).toBeVisible();
  const skills = page.getByRole('region', { name: 'By skill' });
  await expect(skills.getByRole('listitem').filter({ hasText: 'Sprechen' }).first()).toContainText('9 of 15 points');
  await expect(skills.getByRole('listitem').filter({ hasText: 'Schreiben' }).first()).toContainText('10 of 15 points');
  await expect(page.getByRole('region', { name: 'Time' })).toContainText(/\d+ of 45 min/);
  await expect(page.getByRole('region', { name: 'To repeat' })).toBeVisible();
  await expect(page.getByText(/^Most points were lost in: /)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Practise this part' })).toBeVisible();
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.reload();
    await expect(title(page)).toHaveText(/of 60 points$/);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${scheme}: ${v.id} ${v.nodes[0]?.html}`)).toEqual([]);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'the result fits the screen').toBe(true);

  // The result stays: on the page of the exam and on the home page.
  await page.goto('/mock/mock-1');
  await expect(page.getByRole('region', { name: 'Your results' })).toContainText(/of 60 points/);
  await expect(page.getByRole('link', { name: 'See the result' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sit it again' })).toBeVisible();
  await page.goto('/exam');
  await expect(page.getByRole('link', { name: /Mock exam 1/ })).toContainText(/of 60 points/);
  // An exam is not practice: no part counts as practised because of it.
  await expect(page.getByText(/^0\s*answered right$/)).toBeVisible();
});

test('inside a section the way back keeps every answer, and leaving keeps the place', async ({ page }) => {
  await prepare(page, { 'a1.mock': [run({ section: 1 })] });
  await page.goto('/mock/mock-1/run');
  await expect(title(page)).toHaveText('Lesen Teil 1');
  await expect(page.getByRole('button', { name: 'Back' })).toHaveCount(0);
  await page.keyboard.press('1');
  await expect(page.getByRole('radio').first()).toBeChecked();
  await next(page).click();
  await at(page, 2, 14);
  await page.getByRole('button', { name: 'Back' }).click();
  await at(page, 1, 14);
  await expect(page.getByRole('radio').first()).toBeChecked();

  await next(page).click();
  await at(page, 2, 14);
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.reload();
    await at(page, 2, 14);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${scheme}: ${v.id} ${v.nodes[0]?.html}`)).toEqual([]);
  }
  await page.getByRole('link', { name: 'Leave exercise' }).click();
  await expect(page).toHaveURL(/\/mock\/mock-1$/);
  await expect(page.getByRole('link', { name: 'Continue the exam' })).toBeVisible();
  // The home page offers the open exam next to the other open rounds.
  await page.goto('/exam');
  await expect(page.getByRole('link', { name: /Mock exam 1/ }).last()).toContainText('begun');
  await page.getByRole('link', { name: 'Mock exam 1', exact: true }).first().click();
  await page.getByRole('link', { name: 'Continue the exam' }).click();
  await at(page, 2, 14);
});

test('the clock only tells: after the time the section goes on', async ({ page }) => {
  await prepare(page, { 'a1.mock': [run({ seconds: [20 * 60, 0, 0], position: 14 })] });
  await page.goto('/mock/mock-1/run');
  await expect(page.getByRole('timer')).toHaveText('Time is over');
  await at(page, 15, 15);
  await page.keyboard.press('2');
  await next(page).click();
  await expect(handIn(page)).toBeVisible();
  await expect(page.getByText('14 exercises have no answer yet.')).toBeVisible();
  await page.getByRole('button', { name: 'Go on at exercise 1' }).click();
  await at(page, 1, 15);
});

test('a recording plays as often as in the exam, also after coming back to it', async ({ page }) => {
  await page.goto('/mock/mock-1');
  await page.getByRole('button', { name: 'Start the exam' }).click();
  await at(page, 1, 15);
  await expect(page.getByText('You hear it up to 2 times, as in the exam.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play' })).toBeEnabled();

  // The same conversation after both plays are used: leaving and coming back gives no third one.
  const [first] = (JSON.parse(readFileSync('content/mocks.json', 'utf8')) as { parts: { H1: string[] } }[])[0]!.parts.H1;
  await page.evaluate((id) => {
    const runs = JSON.parse(localStorage.getItem('a1.mock') ?? '[]') as { drafts: Record<string, unknown> }[];
    runs[0]!.drafts[id] = { plays: 2, choice: null };
    localStorage.setItem('a1.mock', JSON.stringify(runs));
  }, first!);
  await page.reload();
  await at(page, 1, 15);
  await expect(page.getByRole('button', { name: 'Play' })).toBeDisabled();
});

test('an exam that is not there leads home, and one that was not begun leads to its page', async ({ page }) => {
  await page.goto('/mock/nothing');
  await expect(page).toHaveURL(/\/exam$/);
  await page.goto('/mock/mock-2/run');
  await expect(page).toHaveURL(/\/mock\/mock-2$/);
  await expect(page.getByRole('button', { name: 'Start the exam' })).toBeVisible();
});
