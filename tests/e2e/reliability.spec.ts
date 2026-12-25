import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { answered, expectRight, inPart, prepare, withRound } from './helpers';

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const rowOf = (page: Page, name: string) => page.getByRole('link', { name: new RegExp(`^${name}`) });
const broken = (page: Page) => page.getByText('Something went wrong here');

test('damaged values in storage count as not there', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('a1.session', '{"id": "x", "items"');
    localStorage.setItem('a1.sessions-waiting', JSON.stringify([{ id: 'y' }, 'nothing']));
    localStorage.setItem('a1.settings', JSON.stringify({ provider: 'another', introduction: 'none' }));
    localStorage.setItem('a1.unsaved', JSON.stringify({ attempts: [{ id: 'broken' }], reviews: 'none' }));
    localStorage.setItem('a1.lid-practice', JSON.stringify({ items: 5 }));
    localStorage.setItem('a1.lid-waiting', JSON.stringify({ not: 'a list' }));
    localStorage.setItem('a1.lid-test', JSON.stringify('a test'));
    localStorage.setItem('a1.lid-timer', JSON.stringify('yes'));
  });
  for (const path of ['/', '/exam', '/round', '/part/P1', '/part/L3', '/lid', '/lid/practice', '/lid/test', '/settings']) {
    await page.goto(path);
    await expect(title(page), path).toBeVisible();
    await expect(broken(page), path).toHaveCount(0);
  }
  await page.goto('/exam');
  await expectRight(page, 0);
  await expect(page.getByRole('region', { name: 'Start here' })).toBeVisible();
});

// What was written before leaving is stored with the round. Each exercise takes it over only in the shape it writes itself.
const damagedDrafts: Record<string, unknown> = {
  'form-fitness': { nachname: 5, vorname: 5, geburt: 5, strasse: 5, plz: 5, zeit: 5, beginn: 5 },
  'order-freizeit-schach': [0, 99, 'ich'],
  'l1-mail-umzug': [true, 1, null],
  'h1-geburtstag': { plays: 'often', choice: 7 },
};
for (const [id, draft] of Object.entries(damagedDrafts)) {
  test(`a damaged half-finished answer counts as nothing written (${id})`, async ({ page }) => {
    await prepare(page, { 'a1.session': { id: 'test', items: [id], results: [], draft } });
    await page.goto('/round');
    await expect(page.getByRole('button', { name: 'Check' })).toBeVisible();
    await expect(broken(page)).toHaveCount(0);
  });
}

test('a round that is open in two tabs loses no exercise and counts none twice', async ({ page }) => {
  const items = ['l3-baeckerei', 'l3-praxis', 'l3-bahnhof'];
  const inRound = () => page.evaluate(() => (JSON.parse(localStorage.getItem('a1.session') ?? '{}') as { results: { exerciseId: string }[] }).results.map((one) => one.exerciseId));
  const answer = async (tab: Page, then: 'Next' | 'Finish') => {
    await expect(tab.getByRole('button', { name: 'Check' })).toBeVisible();
    await tab.keyboard.press('1');
    await tab.keyboard.press('Enter');
    await expect(tab.getByRole('button', { name: then })).toBeVisible();
  };
  await withRound(page, items);
  await page.goto('/round');
  const second = await page.context().newPage();
  await second.goto('/round');
  // The page of a round is loaded on its own, so the second tab needs a moment until it shows the first exercise.
  await expect(second.getByRole('button', { name: 'Check' })).toBeVisible();

  // The first tab goes two exercises ahead. The second tab still shows the first exercise.
  for (let i = 0; i < 2; i += 1) {
    await answer(page, 'Next');
    await page.keyboard.press('Enter');
  }
  await answer(second, 'Next');
  expect(await inRound()).toEqual(items.slice(0, 2));
  // "Next" in the second tab leads to where the round is now, and its answer there moves the round on.
  await second.keyboard.press('Enter');
  await answer(second, 'Finish');
  expect(await inRound()).toEqual(items);
  // The first tab answers the same exercise. It counts as practice, and the round stays as it is.
  await answer(page, 'Finish');
  expect(await inRound()).toEqual(items);
  await page.keyboard.press('Enter');
  await expect(title(page)).toHaveText(/ of 3 points$/);
});

test('sentences that the browser refuses to keep are not called stored', async ({ page }) => {
  await page.goto('/part/P1');
  await expect(page.getByText('Stored only on this device.')).toBeVisible();
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('The storage is full.', 'QuotaExceededError');
    };
  });
  await page.getByLabel('First name').fill('Elif');
  await expect(page.getByText('Your sentences could not be stored in this browser.')).toBeVisible();
  await expect(page.getByText('Stored only on this device.')).toHaveCount(0);
  await expect(page.getByText('Ich heiße Elif.')).toBeVisible();
});

test('a progress file that the browser cannot store is not called unreadable', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('The database is switched off.', 'SecurityError');
    };
  });
  await page.goto('/settings');
  const file = { app: 'german-a1', version: 1, attempts: [answered('l3-baeckerei', 'L3')], reviews: [] };
  await page.getByLabel('Open a progress file').setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  await expect(page.getByText('The file is fine, but this browser could not store what is in it.')).toBeVisible();
});

test('the old address of a round leads to the round', async ({ page }) => {
  await withRound(page, ['l3-baeckerei']);
  await page.goto('/session');
  await expect(page).toHaveURL('/round');
  await expect(title(page)).toHaveText('Read signs');
});

test('extra letters can be typed with the keyboard alone', async ({ page }) => {
  await withRound(page, ['form-fitness']);
  await page.goto('/round');
  const street = page.getByLabel('Straße, Hausnummer');
  await street.fill('Stra');
  const key = page.getByRole('button', { name: 'ß' });
  await expect(key).not.toHaveAttribute('tabindex', '-1');
  await key.focus();
  await page.keyboard.press('Enter');
  await expect(street).toHaveValue('Straß');
  // The cursor is in the field again, so typing simply goes on.
  await expect(street).toBeFocused();
  await page.keyboard.type('e 5');
  await expect(street).toHaveValue('Straße 5');
});

test('without a database, answers still count and survive a reload', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('The database is switched off.', 'SecurityError');
    };
  });
  await withRound(page, ['l3-baeckerei']);
  await page.goto('/round');
  await expect(title(page)).toHaveText('Read signs');
  await page.keyboard.press('2');
  await page.keyboard.press('Enter');
  await expect(page.getByText('It is closed (geschlossen) from 1 to 14 August.')).toBeVisible();
  await expect(page.getByText('could not be saved')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(page.getByText('Everything was right.')).toBeVisible();
  for (const visit of ['first', 'after a reload']) {
    await page.goto('/exam');
    await expect(rowOf(page, 'Read signs'), visit).toContainText(`1 right, 0 tried, ${inPart('L3').length - 1} open`);
    await expectRight(page, 1, visit);
  }
  await page.goto('/settings');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save progress as a file' }).click();
  // The file is the only copy now, so it has to hold the answer. The page says that the database was not read.
  const file = JSON.parse(await readFile(await (await download).path(), 'utf8')) as { attempts: { exerciseId: string }[] };
  expect(file.attempts.map((one) => one.exerciseId)).toEqual(['l3-baeckerei']);
  await expect(page.getByText('The database of this browser could not be read.')).toBeVisible();
});

test('a page that cannot be loaded says so calmly and offers a way on', async ({ page }) => {
  await page.route(/\/assets\/lid-[^/]*\.js$/, (route) => route.abort());
  await page.goto('/exam');
  await page.getByRole('link', { name: 'Leben in Deutschland' }).first().click();
  await expect(page.getByRole('alert')).toContainText('Something went wrong here');
  await expect(page.getByRole('link', { name: 'Overview' })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id} ${v.nodes[0]?.html}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/error-${page.viewportSize()!.width}.png` });

  await page.unroute(/\/assets\/lid-[^/]*\.js$/);
  await page.getByRole('link', { name: 'Load the page again' }).click();
  await expect(page).toHaveURL('/lid');
  await expect(title(page)).toBeVisible();
  await expect(broken(page)).toHaveCount(0);
});
