import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { answered, pages, prepare, samples, withAnswers, withRound } from './helpers';

const station = (page: Page, name: string) => page.getByRole('link', { name: new RegExp(`^${name}`) });
const row = (page: Page, name: string | RegExp) => page.getByRole('button', { name: typeof name === 'string' ? new RegExp(`^${name}`) : name });
const title = (page: Page) => page.getByRole('heading', { level: 1 });
const leave = (page: Page) => page.getByRole('link', { name: 'Leave exercise' }).click();
const signs: { id: string; examPart: string }[] = (JSON.parse(readFileSync('content/a1/reading.json', 'utf8')) as { id: string; examPart: string }[]).filter((item) => item.examPart === 'L3');

test('the first visit shows the whole line and where to start', async ({ page }) => {
  await page.goto('/');
  await expect(title(page)).toHaveText(/^0\s*tiles laid$/);
  await expect(page.getByText('The exam has 60 points, and you pass with 36.')).toBeVisible();
  for (const skill of ['Hören', 'Lesen', 'Schreiben', 'Sprechen']) await expect(page.getByRole('heading', { name: new RegExp(`^${skill}`) })).toBeVisible();
  for (const part of ['Everyday conversations', 'Read signs', 'Fill in a form', 'Write a short message', 'Introduce yourself', 'Vocabulary', 'Word order']) await expect(station(page, part)).toBeVisible();
  await expect(station(page, 'Read signs').getByRole('img')).toHaveAccessibleName('0 right, 0 tried, 25 open');
  const here = page.getByRole('region', { name: 'Start here' });
  await expect(here.getByRole('heading')).toHaveText('Everyday conversations');
  await here.getByRole('button', { name: 'Start' }).click();
  await expect(page).toHaveURL('/session');
  await expect(title(page)).toHaveText('Everyday conversations');
});

test('a station explains its part and starts it with one click', async ({ page }) => {
  await page.goto('/');
  await station(page, 'Phone messages').click();
  await expect(page).toHaveURL('/station/H3');
  await expect(title(page)).toHaveText('Phone messages');
  await expect(page.getByText('Hören Teil 3')).toBeVisible();
  await expect(page.getByRole('img', { name: '0 right, 0 tried, 25 open' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible();
  await page.getByRole('button', { name: 'Start a round' }).click();
  await expect(page).toHaveURL('/session');
  await expect(title(page)).toHaveText('Phone messages');

  for (const [path, name, heading] of [['/station/vocab', 'Home', 'Vocabulary'], ['/station/grammar', 'Separable verbs', 'Word order']] as const) {
    await page.goto(path);
    await row(page, name).click();
    await expect(page).toHaveURL('/session');
    await expect(title(page)).toHaveText(heading);
  }
});

test('old addresses lead to the line', async ({ page }) => {
  for (const path of ['/welcome', '/practice', '/progress', '/station/P3', '/station/nothing']) {
    await page.goto(path);
    await expect(page).toHaveURL('/');
    await expect(title(page)).toContainText('tiles laid');
  }
  await page.goto('/practice/S1');
  await expect(page).toHaveURL('/station/S1');
  await expect(title(page)).toHaveText('Fill in a form');
});

test('the introduction turns details into sentences and lays its tiles', async ({ page }) => {
  await page.goto('/');
  await station(page, 'Introduce yourself').click();
  await page.getByLabel('First name').fill('Elif');
  await page.getByLabel('Country, in German').fill('der Türkei');
  await expect(page.getByText('Ich komme aus der Türkei.')).toBeVisible();
  await expect(page.getByText('2 written')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('First name')).toHaveValue('Elif');
  await page.getByRole('link', { name: 'The line' }).click();
  await expect(station(page, 'Introduce yourself').getByRole('img')).toHaveAccessibleName('2 right, 0 tried, 5 open');
  await expect(title(page)).toHaveText(/^2\s*tiles laid$/);
});

test('something else in between loses neither a round nor a message', async ({ page }) => {
  await page.goto('/station/L3');
  await page.getByRole('button', { name: 'Start a round' }).click();
  await page.getByText('richtig').click();
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await leave(page);

  await page.goto('/station/S2');
  await row(page, 'Die Heizung ist kaputt').click();
  await page.getByLabel('Your message').fill('Sehr geehrter Herr');
  await leave(page);
  await page.goto('/station/vocab');
  await row(page, 'Home').click();
  await expect(title(page)).toHaveText('Vocabulary');
  await leave(page);

  // The line shows where everything was left, without saying when.
  const here = page.getByRole('region', { name: 'You are here' });
  await expect(here.getByRole('heading')).toHaveText('Write a short message');
  await expect(here.getByRole('button', { name: 'Read signs' })).toBeVisible();
  await expect(station(page, 'Read signs')).toContainText('round open');
  await page.reload();
  await page.goto('/station/S2');
  await row(page, /^Die Heizung ist kaputt.*not finished yet/).click();
  await expect(page.getByLabel('Your message')).toHaveValue('Sehr geehrter Herr');
  await leave(page);
  await page.goto('/station/L3');
  await expect(page.getByText('1 of 5 done')).toBeAttached();
  await page.getByRole('button', { name: 'Continue the round' }).click();
  await expect(page.getByText('Exercise 2 of 5')).toBeAttached();
});

test('a round lays tiles, a mistake stays half, and the line knows where you are', async ({ page }) => {
  await withRound(page, ['l3-baeckerei', 'l3-praxis']);
  await page.goto('/session');
  await expect(title(page)).toHaveText('Read signs');
  for (const key of ['2', '1']) {
    await page.keyboard.press(key);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
  }
  await expect(title(page)).toHaveText('Round done');
  await expect(page.getByText('1 of 2 points')).toBeVisible();
  await expect(page.getByRole('img', { name: '1 right, 1 tried, 23 open' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'To repeat' })).toBeVisible();

  await page.getByRole('button', { name: 'Practise the mistakes' }).click();
  await page.keyboard.press('2');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Everything was right.')).toBeVisible();
  await expect(page.getByRole('img', { name: '2 right, 0 tried, 23 open' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Another round' })).toBeVisible();

  await page.getByRole('link', { name: 'The line' }).click();
  await expect(title(page)).toHaveText(/^2\s*tiles laid$/);
  await expect(page.getByRole('region', { name: 'You are here' }).getByRole('heading')).toHaveText('Read signs');
  await expect(station(page, 'Read signs')).toContainText('You are here');
});

test('the last tile completes a station and points to the next one', async ({ page }) => {
  await withAnswers(page, signs.filter(({ id }) => id !== 'l3-baeckerei').map(({ id }) => answered(id, 'L3')), { 'a1.session': { id: 'test', items: ['l3-baeckerei'], results: [], draft: null } });
  await page.goto('/session');
  await expect(title(page)).toHaveText('Read signs');
  await page.keyboard.press('2');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText('Station complete');
  await expect(page.getByRole('img', { name: '25 right, 0 tried, 0 open' })).toBeVisible();
  await page.getByRole('button', { name: 'Next station: Fill in a form' }).click();
  await expect(title(page)).toHaveText('Fill in a form');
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
  await expect(page.getByRole('heading', { name: 'Round done' })).toBeVisible();
  await expect(page.getByText('9.5 of 10 points').last()).toBeVisible();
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
  await expect(station(page, 'Read signs').getByRole('img')).toHaveAccessibleName('1 right, 0 tried, 24 open');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('a1.unsaved')!) as unknown)).toEqual({ attempts: [], reviews: [] });
  await page.reload();
  await expect(station(page, 'Read signs').getByRole('img')).toHaveAccessibleName('1 right, 0 tried, 24 open');
  await expect(title(page)).toHaveText(/^1\s*tile laid$/);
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
  await page.goto('/station/P1');
  await expect(page.getByRole('textbox').first()).toBeVisible();
  for (const field of await page.getByRole('textbox').all()) await field.fill(long);
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.goto('/session');
  await page.getByRole('textbox').fill(`Liebe Lena,\nam Samstag ich habe ${long}.\nViele Grüße\n${long}`);
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('button', { name: 'Change my text' })).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(0);
});

/** Some of everything: whole and half tiles in every colour, a finished station, an open round and a weak spot. */
const someProgress = {
  attempts: [
    ...signs.map(({ id }) => answered(id, 'L3')),
    answered('h1-geburtstag', 'H1'), answered('h1-kino', 'H1', 0), answered('h2-flughafen', 'H2'), answered('l2-fahrrad', 'L2', 0),
    { ...answered('form-fitness', 'S1', 3, 5), errorTags: ['form.number', 'form.wrong-field'] }, { ...answered('form-fitness', 'S1', 5, 5), id: 'again' },
    answered('msg-geburtstag', 'S2', 7, 10), answered('v-wohnung', 'vocab'), answered('order-freizeit-schach', 'grammar', 0),
  ],
  round: { id: 'test', items: ['h1-geburtstag', 'h1-kino', 'h1-zum-bahnhof'], results: [{ exerciseId: 'h1-geburtstag', points: 1, maxPoints: 1 }], draft: null },
};

for (const state of ['first visit', 'with progress'] as const) for (const scheme of ['light', 'dark'] as const) {
  test(`every page is accessible, fits the screen and puts no pressure on (${state}, ${scheme})`, async ({ page }) => {
    test.slow();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    if (state === 'with progress') await withAnswers(page, someProgress.attempts, { 'a1.session': someProgress.round, 'a1.settings': { provider: 'telc', introduction: { name: 'Elif', age: '', country: 'der Türkei', city: 'Berlin', languages: '', job: '', hobby: '' } } });
    for (const path of pages) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${path}: ${v.id} ${v.nodes[0]?.html}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} is wider than the screen`).toBeLessThanOrEqual(0);
      const size = page.viewportSize()!;
      await page.setViewportSize({ width: 320, height: 640 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} is wider than 320px`).toBeLessThanOrEqual(0);
      await page.setViewportSize(size);
      expect(await page.locator('body').innerText()).not.toMatch(/streak|overdue|days? left|daily|days? ago|last (visit|time you)|welcome back/i);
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
