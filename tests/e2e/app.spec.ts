import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { pages, returning, samples } from './helpers';

test('first start leads to one suggestion', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/welcome/);
  await page.getByText('Türkçe').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Almanca A1 sınavına hazırlan');
  await page.getByText('English').click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('First name').fill('Elif');
  await page.getByLabel('Country, in German').fill('der Türkei');
  await expect(page.getByText('Ich komme aus der Türkei.')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Write a short message');
  await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
});

test('a form names the swapped field and forgives spelling', async ({ page }) => {
  await returning(page, 'en', ['form-fitness']);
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
  await returning(page, 'en', ['form-fitness']);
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
  await returning(page, 'en', ['msg-geburtstag']);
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
  await returning(page, 'en', ['l3-baeckerei', 'choice-v2-freizeit']);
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
  await returning(page, 'en', ['msg-geburtstag']);
  await page.goto('/session');
  await page.getByLabel('Your message').fill('Liebe Lena,');
  await page.getByRole('link', { name: 'Leave exercise' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByLabel('Your message')).toHaveValue('Liebe Lena,');
});

test('progress moves to another device through a file', async ({ browser, page }) => {
  await returning(page, 'en', ['l3-baeckerei']);
  await page.goto('/session');
  await expect(page.getByRole('heading', { name: 'Read signs' })).toBeVisible();
  await page.keyboard.press('2');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Right', { exact: true }).last()).toBeVisible();
  await page.goto('/settings');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save progress as a file' }).click()]);
  const buffer = await readFile(await download.path());

  const other = await (await browser.newContext({ locale: 'en-US' })).newPage();
  await returning(other);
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
  await returning(page, 'tr', ['msg-geburtstag']);
  await page.goto('/practice/P1');
  await expect(page.getByRole('textbox').first()).toBeVisible();
  for (const field of await page.getByRole('textbox').all()) await field.fill(long);
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.goto('/session');
  await page.getByRole('textbox').fill(`Liebe Lena,\nam Samstag ich habe ${long}.\nViele Grüße\n${long}`);
  await page.getByRole('button', { name: 'Kontrol et' }).click();
  await expect(page.getByRole('button', { name: 'Metnimi değiştir' })).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(0);
});

for (const language of ['en', 'tr'] as const) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`every page is accessible, fits the screen and puts no pressure on (${language}, ${scheme})`, async ({ page }) => {
      test.slow();
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
      await returning(page, language);
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      for (const path of pages) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map((v) => `${path}: ${v.id} ${v.nodes[0]?.html}`)).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} is wider than the screen`).toBeLessThanOrEqual(0);
        expect(await page.locator('body').innerText()).not.toMatch(/streak|overdue|days? left|daily|gecik|kaçırd|günlük hedef/i);
      }
      expect(errors).toEqual([]);
    });
  }

  test(`every exercise type is accessible and fits a narrow phone (${language})`, async ({ page }) => {
    test.slow();
    await returning(page, language);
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
}
