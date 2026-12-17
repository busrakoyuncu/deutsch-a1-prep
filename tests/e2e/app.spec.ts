import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { pages, prepare, samples, withRound } from './helpers';

const block = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(`^${name}`) });
const leave = (page: Page) => page.getByRole('link', { name: 'Leave exercise' }).click();

test('the first visit shows the whole exam and suggests a start', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('60 points. You pass with 36.');
  for (const skill of ['Hören', 'Lesen', 'Schreiben', 'Sprechen']) await expect(page.getByRole('heading', { name: skill, exact: true })).toBeVisible();
  for (const part of ['Everyday conversations', 'Read signs', 'Fill in a form', 'Write a short message']) await expect(block(page, part)).toBeVisible();
  await expect(page.getByText('not practised yet').first()).toBeVisible();
  await page.getByRole('button', { name: 'Start, 12 min' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Write a short message');
});

test('one click starts a part, a topic or a rule', async ({ page }) => {
  for (const [name, title] of [['Phone messages', 'Phone messages'], ['Home', 'Vocabulary'], ['Separable verbs', 'Word order']] as const) {
    await page.goto('/');
    await block(page, name).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  }
});

test('old addresses lead to the start', async ({ page }) => {
  for (const path of ['/welcome', '/practice', '/progress']) {
    await page.goto(path);
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('60 points. You pass with 36.');
  }
});

test('the introduction turns details into sentences', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /^Introduce yourself/ }).click();
  await page.getByLabel('First name').fill('Elif');
  await page.getByLabel('Country, in German').fill('der Türkei');
  await expect(page.getByText('Ich komme aus der Türkei.')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('First name')).toHaveValue('Elif');
});

test('something else in between loses neither a round nor a message', async ({ page }) => {
  await page.goto('/');
  await block(page, 'Read signs').click();
  await page.getByText('richtig').click();
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await leave(page);

  await page.getByRole('link', { name: 'Choose from 10 messages' }).click();
  await page.getByRole('button', { name: /^Die Heizung ist kaputt/ }).click();
  await page.getByLabel('Your message').fill('Sehr geehrter Herr');
  await leave(page);
  await block(page, 'Home').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vocabulary');
  await leave(page);

  await expect(block(page, 'Read signs')).toContainText('1 of 5 done. Continue');
  await page.reload();
  await page.getByRole('link', { name: 'Choose from 10 messages' }).click();
  await page.getByRole('button', { name: /^Die Heizung ist kaputt.*not finished yet/ }).click();
  await expect(page.getByLabel('Your message')).toHaveValue('Sehr geehrter Herr');
  await leave(page);
  await block(page, 'Read signs').click();
  await expect(page.getByText('Exercise 2 of 5')).toBeAttached();
});

test('a form names the swapped field and forgives spelling', async ({ page }) => {
  await withRound(page, ['form-fitness']);
  await page.goto('/session');
  await page.getByLabel('Geburtsdatum').fill('1.2.');
  await page.getByLabel('Straße, Hausnummer').fill('Lindenstrase 24');
  await page.getByLabel('Postleitzahl').fill('10996');
  await page.getByLabel('abends').check();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('This belongs in "Beginn". Here: 5.3.1994')).toBeVisible();
  await expect(page.getByText('Exact spelling: Lindenstraße 24')).toBeVisible();
  await expect(page.getByText('Check the digits. Right: 10969')).toBeVisible();
  await expect(page.getByText('Left empty. Right: 1.2.')).toBeVisible();
  await expect(page.getByText('2 of 5 right')).toBeVisible();
});

test('extra letters are typed where the cursor is', async ({ page }) => {
  await withRound(page, ['form-fitness']);
  await page.goto('/session');
  const street = page.getByLabel('Straße, Hausnummer');
  await street.fill('Strae');
  await street.press('End');
  await street.press('ArrowLeft');
  await page.getByRole('button', { name: 'ß' }).click();
  await expect(street).toHaveValue('Straße');
  await expect(street).toBeFocused();
});

test('a message is checked, self-scored and saved', async ({ page }) => {
  await withRound(page, ['msg-geburtstag']);
  await page.goto('/session');
  await page.getByLabel('Your message').fill('Liebe Lena,\nam Samstag ich habe Geburtstag. Die Party ist um 19 Uhr bei mir zu Hause. Kannst du einen Salat mitbringen?\nViele Grüße\nElif');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('The verb must be in position 2.')).toBeVisible();
  await expect(page.getByText(/am Samstag habe ich Geburtstag/i).first()).toBeVisible();
  const save = page.getByRole('button', { name: 'Save points' });
  await expect(save).toBeDisabled();
  for (const row of ['Warum schreiben Sie?', 'Wann und wo ist die Party?', 'Was soll Lena mitbringen?']) await page.getByRole('group', { name: row }).getByText('3', { exact: true }).click();
  await page.getByRole('group', { name: 'Greeting and closing' }).getByText('0.5', { exact: true }).click();
  await expect(page.getByText('9.5 of 10 points')).toBeVisible();
  await save.click();
  await expect(page.getByRole('heading', { name: 'Round finished' })).toBeVisible();
});

test('a round can be done with the keyboard alone', async ({ page }) => {
  await withRound(page, ['l3-baeckerei', 'choice-v2-freizeit']);
  await page.goto('/session');
  await expect(page.getByRole('heading', { name: 'Read signs' })).toBeVisible();
  await page.keyboard.press('2');
  await page.keyboard.press('Enter');
  await expect(page.getByText('It is closed (geschlossen) from 1 to 14 August.')).toBeVisible();
  await page.keyboard.press('Enter');
  await page.keyboard.press('2');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Everything was right.')).toBeVisible();
});

test('leaving keeps the half-written answer', async ({ page }) => {
  await withRound(page, ['msg-geburtstag']);
  await page.goto('/session');
  await page.getByLabel('Your message').fill('Liebe Lena,');
  await page.getByRole('link', { name: 'Leave exercise' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByLabel('Your message')).toHaveValue('Liebe Lena,');
});

test('an answer is kept when the page is closed while it is being saved', async ({ page }) => {
  const answer = { id: 'late', deviceId: 'd', at: 1, track: 'a1', exerciseId: 'l3-baeckerei', examPart: 'L3', mode: 'practice', points: 1, maxPoints: 1, responses: 'falsch', errorTags: [], durationMs: 1, selfRated: false };
  await prepare(page, { 'a1.unsaved': { attempts: [answer], reviews: [] } });
  await page.goto('/');
  await expect(block(page, 'Read signs')).toContainText('too few answers for an estimate');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('a1.unsaved')!) as unknown)).toEqual({ attempts: [], reviews: [] });
  await page.reload();
  await expect(block(page, 'Read signs')).toContainText('too few answers for an estimate');
});

test('progress moves to another device through a file', async ({ browser, page }) => {
  await withRound(page, ['l3-baeckerei']);
  await page.goto('/session');
  await expect(page.getByRole('heading', { name: 'Read signs' })).toBeVisible();
  await page.keyboard.press('2');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Right', { exact: true }).last()).toBeVisible();
  await page.goto('/settings');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save progress as a file' }).click()]);
  const buffer = await readFile(await download.path());

  const other = await (await browser.newContext({ locale: 'en-US' })).newPage();
  await other.goto('/settings');
  const input = other.getByLabel('Open a progress file');
  await input.setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer });
  await expect(other.getByText('1 new entry added.')).toBeVisible();
  await input.setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer });
  await expect(other.getByText('Everything in this file was already here.')).toBeVisible();
  await input.setInputFiles({ name: 'wrong.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(other.getByText('This file could not be read.')).toBeVisible();
});

test('very long input does not break a narrow phone', async ({ page }) => {
  const long = 'Donaudampfschifffahrtsgesellschaftskapitänswitwenrente'.repeat(2);
  await page.setViewportSize({ width: 320, height: 640 });
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await withRound(page, ['msg-geburtstag']);
  await page.goto('/practice/P1');
  await expect(page.getByRole('textbox').first()).toBeVisible();
  for (const field of await page.getByRole('textbox').all()) await field.fill(long);
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.goto('/session');
  await page.getByRole('textbox').fill(`Liebe Lena,\nam Samstag ich habe ${long}.\nViele Grüße\n${long}`);
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('button', { name: 'Change my text' })).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(0);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`every page is accessible, fits the screen and puts no pressure on (${scheme})`, async ({ page }) => {
    test.slow();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    for (const path of pages) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${path}: ${v.id} ${v.nodes[0]?.html}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} is wider than the screen`).toBeLessThanOrEqual(0);
      expect(await page.locator('body').innerText()).not.toMatch(/streak|overdue|days? left|daily/i);
    }
    expect(errors).toEqual([]);
  });
}

test(`every exercise type is accessible and fits a narrow phone`, async ({ page }) => {
  test.slow();
  await page.goto('/');
  for (const id of samples) {
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.evaluate((item) => localStorage.setItem('a1.session', JSON.stringify({ id: 'test', items: [item, item], results: [], draft: null })), id);
      await page.goto('/session');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${id} ${scheme}: ${v.id} ${v.nodes[0]?.html}`)).toEqual([]);
    }
    const size = page.viewportSize()!;
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${id} is wider than 320px`).toBeLessThanOrEqual(0);
    await page.setViewportSize(size);
  }
});
