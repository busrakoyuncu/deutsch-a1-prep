import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { answered, brokenWords, expectRight, inPart, pages, prepare, samples, withAnswers, withRound } from './helpers';

const rowOf = (page: Page, name: string) => page.getByRole('link', { name: new RegExp(`^${name}`) });
const row = (page: Page, name: string | RegExp) => page.getByRole('button', { name: typeof name === 'string' ? new RegExp(`^${name}`) : name });
const title = (page: Page) => page.getByRole('heading', { level: 1 });
const leave = (page: Page) => page.getByRole('link', { name: 'Leave exercise' }).click();
const signs = inPart('L3');

test('the first visit shows every part of the exam and where to start', async ({ page }) => {
  await page.goto('/exam');
  await expectRight(page, 0);
  await expect(page.getByText('The exam has 60 points, and you pass with 36.')).toBeVisible();
  // Each skill is named in German first, then in English.
  for (const skill of ['Hören Listening', 'Lesen Reading', 'Schreiben Writing', 'Sprechen Speaking']) await expect(page.getByRole('heading', { name: skill, exact: true })).toBeVisible();
  for (const part of ['Everyday conversations', 'Read signs', 'Fill in a form', 'Write a short message', 'Introduce yourself', 'Ask and answer', 'Make a request', 'Vocabulary', 'Grammar']) await expect(rowOf(page, part)).toBeVisible();
  await expect(rowOf(page, 'Read signs')).toContainText(`0 right, 0 tried, ${signs.length} open`);
  // Nothing was tried yet, so no bar is drawn: a page of empty tracks looks as if it were still loading.
  await expect(page.locator('.bar')).toHaveCount(0);
  const here = page.getByRole('region', { name: 'Start here' });
  await expect(here.getByRole('heading')).toHaveText('Everyday conversations');
  // The level check is offered in the same field, so the name has to match exactly.
  await here.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page).toHaveURL('/round');
  await expect(title(page)).toHaveText('Everyday conversations');
});

test('a part page explains its part and starts it with one click', async ({ page }) => {
  await page.goto('/exam');
  await rowOf(page, 'Phone messages').click();
  await expect(page).toHaveURL('/part/H3');
  await expect(title(page)).toHaveText('Phone messages');
  await expect(page.getByText('Hören Teil 3')).toBeVisible();
  // An untouched part says how it stands in words and draws no empty bar.
  await expect(page.getByText(`${inPart('H3').length} open`)).toBeVisible();
  await expect(page.locator('.bar')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Notes' })).toBeVisible();
  await page.getByRole('button', { name: 'Start a round' }).click();
  await expect(page).toHaveURL('/round');
  await expect(title(page)).toHaveText('Phone messages');

  // A topic or a rule opens its own page with its study material, and starts a round of only that.
  for (const [path, name, group, heading] of [['/part/vocab', 'Home', 'wohnen', 'Vocabulary'], ['/part/grammar', 'Separable verbs', 'separable', 'Grammar']] as const) {
    await page.goto(path);
    await rowOf(page, name).click();
    await expect(page).toHaveURL(`${path}/${group}`);
    await expect(title(page)).toHaveText(name);
    await page.getByRole('button', { name: 'Start a round' }).click();
    await expect(page).toHaveURL('/round');
    await expect(title(page)).toHaveText(heading);
  }
});

test('every part, topic and rule has study material to read', async ({ page }) => {
  await page.goto('/part/S2');
  await expect(page.getByRole('region', { name: 'Start and end' }).getByText('Mit freundlichen Grüßen')).toBeVisible();
  const table = page.getByRole('region', { name: 'du or Sie: keep one' });
  await expect(table.getByRole('columnheader', { name: 'To an office' })).toBeVisible();
  await expect(table.getByRole('cell', { name: 'Können Sie …?' })).toBeVisible();
  // A mistake shows the wrong form and the right one, and says which is which without colour.
  const mistakes = page.getByRole('region', { name: 'Common mistakes' });
  await expect(mistakes.getByText('Not right:')).toHaveCount(4);
  await expect(mistakes.locator('span[lang="de"]', { hasText: 'Sehr geehrter Herr Weber,' })).toBeVisible();

  await page.goto('/part/grammar/modal');
  await expect(title(page)).toHaveText('können, möchten, müssen');
  await expect(page.locator('span[lang="de"]', { hasText: 'Modalverben' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Two verbs, two places' }).getByRole('cell', { name: 'kommen.' })).toBeVisible();
  await expect(page).toHaveTitle(/können, möchten, müssen/);

  await page.goto('/part/vocab/gesundheit');
  await expect(page.getByRole('region', { name: 'The body' }).getByText('der Zahn, die Zähne')).toBeVisible();
  // An unknown topic leads back to the part.
  await page.goto('/part/vocab/nothing');
  await expect(page).toHaveURL('/part/vocab');
});

test('the home page keeps every part name whole and leads to the exam guide', async ({ page }) => {
  await page.goto('/exam');
  // No name of a part is broken inside a word, at any width.
  for (const part of ['Announcements', 'Vocabulary']) expect(await brokenWords(rowOf(page, part), part), part).toEqual([]);
  // The title of the dark field is as large as the field allows and never wider.
  const title = page.getByRole('region', { name: 'Start here' }).getByRole('heading');
  expect(await title.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  await page.getByRole('link', { name: 'How the exam works' }).click();
  await expect(page).toHaveURL('/guide');
});

test('on the narrowest phone no row name is broken inside a word', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/exam');
  await expect(rowOf(page, 'Everyday conversations')).toContainText('current');
  for (const name of ['Everyday conversations', 'Announcements', 'Phone messages', 'Read emails and notes', 'Choose the right website', 'Read signs', 'Fill in a form', 'Write a short message', 'Introduce yourself', 'Vocabulary', 'Grammar']) {
    expect(await brokenWords(rowOf(page, name), name), name).toEqual([]);
  }
});

test('old addresses lead to the new ones', async ({ page }) => {
  for (const path of ['/welcome', '/practice', '/progress', '/part/nothing']) {
    await page.goto(path);
    await expect(page).toHaveURL('/exam');
    await expect(page.getByText('answered right')).toBeVisible();
  }
  await page.goto('/practice/S1');
  await expect(page).toHaveURL('/part/S1');
  await expect(title(page)).toHaveText('Fill in a form');
});

test('the introduction turns details into sentences and counts them', async ({ page }) => {
  await page.goto('/exam');
  await rowOf(page, 'Introduce yourself').click();
  await page.getByLabel('First name').fill('Elif');
  await page.getByLabel('Country, in German').fill('der Türkei');
  await expect(page.getByRole('region', { name: 'Your sentences' }).getByText('Ich komme aus der Türkei.')).toBeVisible();
  await expect(page.getByText('2 written')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('First name')).toHaveValue('Elif');
  await page.getByRole('link', { name: 'Overview' }).click();
  await expect(rowOf(page, 'Introduce yourself')).toContainText('2 right, 0 tried, 5 open');
  await expectRight(page, 2);
});

test('something else in between loses neither a round nor a message', async ({ page }) => {
  await page.goto('/part/L3');
  await page.getByRole('button', { name: 'Start a round' }).click();
  await page.getByText('richtig').click();
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await leave(page);

  await page.goto('/part/S2');
  await row(page, 'Die Heizung ist kaputt').click();
  await page.getByLabel('Your message').fill('Sehr geehrter Herr');
  await leave(page);
  await page.goto('/part/vocab/wohnen');
  await page.getByRole('button', { name: 'Start a round' }).click();
  await expect(title(page)).toHaveText('Vocabulary');
  await leave(page);

  // The home page shows where everything was left, without saying when.
  const leftOff = page.getByRole('region', { name: 'Where you left off' });
  await expect(leftOff.getByRole('heading')).toHaveText('Write a short message');
  await expect(leftOff.getByRole('button', { name: 'Read signs' })).toBeVisible();
  await expect(rowOf(page, 'Read signs')).toContainText('round open');
  await page.reload();
  await page.goto('/part/S2');
  await row(page, /^Die Heizung ist kaputt.*not finished yet/).click();
  await expect(page.getByLabel('Your message')).toHaveValue('Sehr geehrter Herr');
  await leave(page);
  await page.goto('/part/L3');
  await expect(page.getByText('1 of 5 done')).toBeAttached();
  await page.getByRole('button', { name: 'Continue the round' }).click();
  await expect(page.getByText('Exercise 2 of 5')).toBeAttached();
});

test('a round fills the bar, a mistake stays "tried", and the home page knows where you are', async ({ page }) => {
  await withRound(page, ['l3-baeckerei', 'l3-praxis']);
  await page.goto('/round');
  await expect(title(page)).toHaveText('Read signs');
  for (const key of ['2', '1']) {
    await page.keyboard.press(key);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
  }
  // The result is the headline. The bar counts the whole part and says so.
  await expect(title(page)).toHaveText('1 of 2 points');
  await expect(page.getByText('This part so far')).toBeVisible();
  await expect(page.getByRole('img', { name: `1 right, 1 tried, ${signs.length - 2} open` })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'To repeat' })).toBeVisible();
  // One main way on and two quiet ones. The next part waits while there are mistakes.
  await expect(page.getByRole('button', { name: 'Practise the mistakes' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Another round' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Next:/ })).toHaveCount(0);

  // Enter takes the main way on.
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText('Read signs');
  await page.keyboard.press('2');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText('1 of 1 points');
  await expect(page.getByText('Everything was right.')).toBeVisible();
  await expect(page.getByRole('img', { name: `2 right, 0 tried, ${signs.length - 2} open` })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Another round' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next: Fill in a form' })).toBeVisible();

  await page.getByRole('link', { name: 'Overview' }).click();
  await expectRight(page, 2);
  // Bars are there where something was done: the part, its skill, the whole exam and the field that says where you left off.
  await expect(rowOf(page, 'Read signs').locator('.bar')).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'Lesen Reading' }).getByRole('img', { name: /^2 right/ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Hören Listening' }).locator('.bar')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Overall progress' }).locator('.bar')).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'Where you left off' }).getByRole('heading')).toHaveText('Read signs');
  await expect(rowOf(page, 'Read signs')).toContainText('current');
});

test('the last exercise completes a part and points to the next one', async ({ page }) => {
  await withAnswers(page, signs.filter(({ id }) => id !== 'l3-baeckerei').map(({ id }) => answered(id, 'L3')), { 'a1.session': { id: 'test', items: ['l3-baeckerei'], results: [], draft: null } });
  await page.goto('/round');
  await expect(title(page)).toHaveText('Read signs');
  await page.keyboard.press('2');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText('1 of 1 points');
  await expect(page.getByText('Everything was right. This part is complete.')).toBeVisible();
  await expect(page.getByRole('img', { name: `${signs.length} right, 0 tried, 0 open` })).toBeVisible();
  await page.getByRole('button', { name: 'Next: Fill in a form' }).click();
  await expect(title(page)).toHaveText('Fill in a form');
});

test('a form names the swapped field and forgives spelling', async ({ page }) => {
  await withRound(page, ['form-fitness']);
  await page.goto('/round');
  await page.getByLabel('Geburtsdatum').fill('1.2.');
  await page.getByLabel('Straße, Hausnummer').fill('Lindenstrase 24');
  await page.getByLabel('Postleitzahl').fill('10996');
  await page.getByLabel('abends').check();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('This belongs in "Beginn". Here: 5.3.1994')).toBeVisible();
  await expect(page.getByText('Exact spelling: Lindenstraße 24')).toBeVisible();
  await expect(page.getByText('Check the digits. Right answer: 10969')).toBeVisible();
  await expect(page.getByText('Left empty. Right answer: 1.2.')).toBeVisible();
  await expect(page.getByText('2 of 5 right')).toBeVisible();
});

test('Enter hands in a form once it is filled, never a half-filled one', async ({ page }) => {
  await withRound(page, ['form-fitness']);
  await page.goto('/round');
  await page.getByLabel('abends').check();
  await page.getByLabel('Geburtsdatum').fill('5.3.1994');
  await page.getByLabel('Geburtsdatum').press('Enter');
  // Not everything is filled yet: Enter only moves on to the next empty field.
  await expect(page.getByLabel('Straße, Hausnummer')).toBeFocused();
  await expect(page.getByRole('button', { name: 'Check' })).toBeVisible();
  await page.getByLabel('Straße, Hausnummer').fill('Lindenstraße 24');
  await page.getByLabel('Postleitzahl').fill('10969');
  await page.getByLabel('Beginn').fill('1.2.');
  await page.getByLabel('Beginn').press('Enter');
  await expect(page.getByRole('button', { name: 'Finish' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Check' })).toHaveCount(0);
  // The next Enter goes on, as in every other exercise.
  await page.keyboard.press('Enter');
  await expect(page.getByText('Everything was right.')).toBeVisible();
});

test('extra letters are typed where the cursor is', async ({ page }) => {
  await withRound(page, ['form-fitness']);
  await page.goto('/round');
  const street = page.getByLabel('Straße, Hausnummer');
  await street.fill('Strae');
  await street.press('End');
  await street.press('ArrowLeft');
  await page.getByRole('button', { name: 'ß' }).click();
  await expect(street).toHaveValue('Straße');
  await expect(street).toBeFocused();
});

test('a form that comes back has other details, and the round keeps them', async ({ page }) => {
  await withRound(page, ['form-fitness']);
  await page.goto('/round');
  const text = page.getByText(/^Ihre Freundin .* möchte im Fitnessstudio trainieren\./);
  const notice = page.getByText('You know this form, but this time the details are new.');
  const fill = async () => {
    await page.getByLabel('abends').check();
    await page.getByLabel('Geburtsdatum').fill('5.3.1994');
    await page.getByLabel('Straße, Hausnummer').fill('Lindenstraße 24');
    await page.getByLabel('Postleitzahl').fill('10996');
    await page.getByLabel('Beginn').fill('1.2.');
    await page.getByRole('button', { name: 'Check' }).click();
  };
  await expect(text).toContainText('Sie ist am 5. März 1994 in Ankara geboren.');
  await expect(notice).toHaveCount(0);
  await fill();
  await expect(page.getByText('4 of 5 right')).toBeVisible();
  await page.getByRole('button', { name: 'Finish' }).click();
  await page.getByRole('button', { name: 'Practise the mistakes' }).click();

  // The same form again, with other dates at least: what was right a minute ago is not right now.
  await expect(notice).toBeVisible();
  await expect(text).toBeVisible();
  await expect(text).not.toContainText('am 5. März 1994');
  await expect(text).not.toContainText('am 1. Februar beginnen');
  const again = await text.innerText();
  expect(await page.evaluate(() => (JSON.parse(localStorage.getItem('a1.session') ?? '{}') as { times?: unknown }).times)).toEqual({ 'form-fitness': 1 });

  // Left and opened again, the round reads the same.
  await page.reload();
  await expect(text).toHaveText(again);
  await expect(notice).toBeVisible();
  await fill();
  await expect(page.getByText(/^[0-2] of 5 right$/)).toBeVisible();
});

test('a message is checked, self-scored and saved', async ({ page }) => {
  await withRound(page, ['msg-geburtstag']);
  await page.goto('/round');
  // The phrases to learn are on the page, not behind a click.
  await expect(page.getByRole('region', { name: 'Useful phrases' })).toContainText('Ich freue mich!');
  await page.getByLabel('Your message').fill('Liebe Lena,\nam Samstag ich habe Geburtstag. Die Party ist um 19 Uhr bei mir zu Hause. Kannst du einen Salat mitbringen?\nViele Grüße\nElif');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('The verb must be in position 2.')).toBeVisible();
  // The result is a new screen and takes the focus. Going back puts the cursor into the text again.
  expect(await page.evaluate(() => !!document.activeElement?.closest('main'))).toBe(true);
  await page.getByRole('button', { name: 'Change my text' }).click();
  await expect(page.getByLabel('Your message')).toBeFocused();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText(/am Samstag habe ich Geburtstag/i).first()).toBeVisible();
  const save = page.getByRole('button', { name: 'Save points' });
  await expect(save).toBeDisabled();
  for (const row of ['Warum schreiben Sie?', 'Wann und wo ist die Party?', 'Was soll Lena mitbringen?']) await page.getByRole('group', { name: row }).getByText('3', { exact: true }).click();
  await page.getByRole('group', { name: 'Greeting and closing' }).getByText('0.5', { exact: true }).click();
  await expect(page.getByText('9.5 of 10 points')).toBeVisible();
  await save.click();
  await expect(title(page)).toHaveText('9.5 of 10 points');
});

test('the tip above a drill is the reason of its own rule', async ({ page }) => {
  await withRound(page, ['num-uhr-12-30']);
  await page.goto('/round');
  await expect(page.getByText('The ones come before the tens')).toBeVisible();
  await expect(page.getByText('In a normal sentence the verb is always in position 2.')).toHaveCount(0);
});

test('one right answer among more than a thousand exercises still shows on the bar', async ({ page }) => {
  await withAnswers(page, [answered('l3-baeckerei', 'L3')]);
  await page.goto('/exam');
  await expectRight(page, 1);
  const fill = page.getByRole('region', { name: 'Overall progress' }).locator('.bar-fill').first();
  const [share, least] = await fill.evaluate((element) => [Number(getComputedStyle(element).getPropertyValue('--to')), getComputedStyle(element).getPropertyValue('--least')]);
  // The share alone would be less than a pixel wide.
  expect(share).toBeGreaterThan(0);
  expect(share).toBeLessThan(0.002);
  expect(least).toBe('0.75rem');
});

test('a round can be done with the keyboard alone', async ({ page }) => {
  await withRound(page, ['l3-baeckerei', 'choice-v2-freizeit']);
  await page.goto('/round');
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

test('the focus follows the round: a new exercise, the checked answer, the result', async ({ page }) => {
  await withRound(page, ['l3-baeckerei', 'choice-v2-freizeit']);
  await page.goto('/round');
  const inExercise = () => page.evaluate(() => !!document.activeElement?.closest('main') && !document.activeElement.matches('button, a'));
  await expect(page.getByRole('button', { name: 'Check' })).toBeVisible();
  expect(await inExercise()).toBe(true);
  await page.keyboard.press('2');
  await page.keyboard.press('Enter');
  // Checking switches the options off. The focus goes to the button that leads on.
  await expect(page.getByRole('button', { name: 'Next' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Check' })).toBeVisible();
  expect(await inExercise()).toBe(true);
  await page.keyboard.press('2');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Finish' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(title(page)).toBeFocused();
  await expect(title(page)).toHaveText('2 of 2 points');
});

test('German words inside English sentences are marked as German', async ({ page }) => {
  await page.goto('/guide');
  await expect(page.locator('span[lang="de"]', { hasText: 'Geben Sie mir bitte …' })).toBeVisible();
  await page.goto('/part/grammar');
  await expect(page.getByRole('link', { name: /^können, möchten, müssen/ }).locator('span[lang="de"]').first()).toHaveText('können, möchten, müssen');
  await withRound(page, ['form-fitness']);
  await page.goto('/round');
  await page.getByLabel('Geburtsdatum').fill('1.2.');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('span[lang="de"]', { hasText: /^Beginn$/ }).first()).toBeVisible();
  expect(await page.locator('body').innerText()).not.toMatch(/<\/?de>/);
});

test('leaving keeps the half-written answer', async ({ page }) => {
  await withRound(page, ['msg-geburtstag']);
  await page.goto('/round');
  await page.getByLabel('Your message').fill('Liebe Lena,');
  await page.getByRole('link', { name: 'Leave exercise' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page.getByLabel('Your message')).toHaveValue('Liebe Lena,');
});

test('an answer is kept when the page is closed while it is being saved', async ({ page }) => {
  const answer = { id: 'late', deviceId: 'd', at: 1, track: 'a1', exerciseId: 'l3-baeckerei', examPart: 'L3', mode: 'practice', points: 1, maxPoints: 1, responses: 'falsch', errorTags: [], durationMs: 1, selfRated: false };
  await prepare(page, { 'a1.unsaved': { attempts: [answer], reviews: [] } });
  await page.goto('/exam');
  await expect(rowOf(page, 'Read signs')).toContainText(`1 right, 0 tried, ${signs.length - 1} open`);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('a1.unsaved')!) as unknown)).toEqual({ attempts: [], reviews: [] });
  await page.reload();
  await expect(rowOf(page, 'Read signs')).toContainText(`1 right, 0 tried, ${signs.length - 1} open`);
  await expectRight(page, 1);
});

test('progress moves to another device through a file', async ({ browser, page }) => {
  await withRound(page, ['l3-baeckerei']);
  await page.goto('/round');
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

test('starting from zero asks once, deletes the progress and keeps the settings', async ({ page }) => {
  await prepare(page, { 'a1.session': { id: 'test', items: ['l3-baeckerei', 'l3-kasse'], results: [], draft: null }, 'a1.settings': { provider: 'goethe' } });
  await page.goto('/round');
  await expect(page.getByRole('heading', { name: 'Read signs' })).toBeVisible();
  await page.keyboard.press('2');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Right', { exact: true }).last()).toBeVisible();
  await page.goto('/exam');
  await expectRight(page, 1);
  await expect(page.getByRole('region', { name: 'Where you left off' })).toBeVisible();

  await page.goto('/settings');
  const start = page.getByRole('button', { name: 'Delete my progress' });
  await start.click();
  // The safe answer has the focus, and it changes nothing.
  await expect(page.getByRole('button', { name: 'Keep them' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(start).toBeFocused();
  await start.click();
  await page.getByRole('button', { name: 'Yes, delete them' }).click();
  await expect(page.getByText('Done. This device starts from zero.')).toBeVisible();

  // The app knows at once, without being loaded anew, and nothing comes back when it is.
  await page.getByRole('link', { name: 'A1 exam', exact: true }).click();
  await expectRight(page, 0);
  await expect(page.getByRole('region', { name: 'Start here' })).toBeVisible();
  await page.reload();
  await expectRight(page, 0);
  await expect(page.getByRole('region', { name: 'Start here' })).toBeVisible();
  await page.goto('/settings');
  await expect(page.getByRole('radio', { name: 'Goethe-Zertifikat A1' })).toBeChecked();
});

test('very long input does not break a narrow phone', async ({ page }) => {
  const long = 'Donaudampfschifffahrtsgesellschaftskapitänswitwenrente'.repeat(2);
  await page.setViewportSize({ width: 320, height: 640 });
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  await withRound(page, ['msg-geburtstag']);
  await page.goto('/part/P1');
  await expect(page.getByRole('textbox').first()).toBeVisible();
  for (const field of await page.getByRole('textbox').all()) await field.fill(long);
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.goto('/round');
  await page.getByRole('textbox').fill(`Liebe Lena,\nam Samstag ich habe ${long}.\nViele Grüße\n${long}`);
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('button', { name: 'Change my text' })).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(0);
});

/** Some of everything: right and tried answers in every colour, a finished part, an open round and a weak spot. */
/** The time limit of the two tests that visit everything, in milliseconds. */
const LONG_WALK = 180_000;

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
    // It walks through every page, so it grows with the app. The limit leaves room for a busy machine.
    test.setTimeout(LONG_WALK);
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
      const words = await page.locator('body').innerText();
      expect(words).not.toMatch(/streak|overdue|days? left|daily|days? ago|last (visit|time you)|welcome back/i);
      // The marks around German words are for the code, never for the screen.
      expect(words, path).not.toMatch(/<\/?de>/);
    }
    expect(errors).toEqual([]);
  });
}

test(`every exercise type is accessible and fits a narrow phone`, async ({ page }) => {
  test.setTimeout(LONG_WALK);
  await page.goto('/exam');
  for (const id of samples) {
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await page.evaluate((item) => localStorage.setItem('a1.session', JSON.stringify({ id: 'test', items: [item, item], results: [], draft: null })), id);
      await page.goto('/round');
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
