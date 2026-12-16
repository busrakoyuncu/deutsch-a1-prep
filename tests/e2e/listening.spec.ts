import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { prepare, returning } from './helpers';

const play = (page: Page) => page.getByRole('button', { name: 'Play', exact: true });
/** Gives the test access to the audio element, which is not part of the page. */
const watchAudio = (page: Page) =>
  page.addInitScript(() => {
    const Original = window.Audio;
    window.Audio = function (src?: string) {
      return ((window as unknown as { recording: HTMLAudioElement }).recording = new Original(src));
    } as unknown as typeof Audio;
  });
const onAudio = (page: Page, act: 'pause' | 'skip') =>
  page.evaluate((act) => {
    const { recording } = window as unknown as { recording: HTMLAudioElement };
    if (act === 'pause') recording.pause();
    else recording.currentTime = recording.duration - 0.5;
  }, act);
const draft = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem('a1.session')!) as { draft: { plays: number } | null }).draft);

test('an announcement is heard once, even after a reload', async ({ page }) => {
  await returning(page, 'en', ['h2-flughafen']);
  await page.goto('/session');
  await expect(page.getByText('You hear it once, as in the exam.')).toBeVisible();
  await page.getByText('falsch').click();
  await expect(page.getByRole('button', { name: 'Check' })).toBeDisabled();
  await play(page).click();
  await expect(page.getByRole('button', { name: 'Playing' })).toBeDisabled();
  await expect(page.getByText('After checking you can listen again.')).toBeVisible();
  expect(await draft(page)).toMatchObject({ plays: 1 });

  await page.reload();
  await expect(play(page)).toBeDisabled();
  await expect(page.getByText('Ihr Flugzeug wartet.')).toBeHidden();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('Ihr Flugzeug wartet.')).toBeVisible();
  await page.getByLabel('Slower').check();
  await page.getByRole('button', { name: 'Listen again' }).first().click();
  await expect(page.getByRole('button', { name: 'Pause' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Pause' }).last().click();
  await expect(page.getByRole('button', { name: 'Listen again' }).first()).toBeVisible();
});

test('a conversation is heard twice and answered with the keyboard', async ({ page }) => {
  await returning(page, 'en', ['h1-zum-bahnhof']);
  await watchAudio(page);
  await page.goto('/session');
  await expect(page.getByText('You hear it up to 2 times, as in the exam.')).toBeVisible();
  // The pictures have names, the German words only appear after the answer.
  await expect(page.getByRole('radio', { name: 'by taxi' })).toBeVisible();
  await expect(page.getByText('mit dem Taxi')).toBeHidden();
  await page.keyboard.press('p');
  await expect(page.getByText('You can play it once more.')).toBeVisible();
  await onAudio(page, 'skip');
  await expect(play(page)).toBeEnabled();
  await page.keyboard.press('p');
  await expect(page.getByText('After checking you can listen again.')).toBeVisible();
  await page.keyboard.press('1');
  await page.keyboard.press('Enter');
  await expect(page.getByText('mit dem Taxi')).toBeVisible();
  await expect(page.locator('mark')).toHaveText('dann gehe ich zu Fuß');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id} ${v.nodes[0]?.html}`)).toEqual([]);
  await page.keyboard.press('Enter');
  await expect(page.getByText('Everything was right.')).toBeVisible();
});

test('an interruption can be continued and is not a second play', async ({ page }) => {
  await returning(page, 'en', ['h2-flughafen']);
  await watchAudio(page);
  await page.goto('/session');
  await play(page).click();
  await expect(page.getByRole('button', { name: 'Playing' })).toBeVisible();
  await onAudio(page, 'pause');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('button', { name: 'Playing' })).toBeVisible();
  expect(await draft(page)).toMatchObject({ plays: 1 });
  await onAudio(page, 'skip');
  await expect(play(page)).toBeDisabled();
});

test('pressing play right after the end counts as the second play', async ({ page }) => {
  await returning(page, 'en', ['h1-zum-bahnhof']);
  await watchAudio(page);
  await page.goto('/session');
  await play(page).click();
  await expect(page.getByText('You can play it once more.')).toBeVisible();
  await page.evaluate(() => {
    // Presses the button in the same moment in which it becomes active again.
    const button = document.querySelector('kbd')!.closest('button')!;
    new MutationObserver((_, observer) => {
      if (button.disabled) return;
      observer.disconnect();
      button.click();
    }).observe(button, { attributes: true });
  });
  await onAudio(page, 'skip');
  await expect(page.getByText('After checking you can listen again.')).toBeVisible();
  expect(await draft(page)).toMatchObject({ plays: 2 });
});

test('a recording that cannot be loaded does not count and blocks nobody', async ({ page }) => {
  await page.route(/\.mp3/, (route) => route.abort());
  await returning(page, 'en', ['h3-praxis']);
  await page.goto('/session');
  await play(page).click();
  await expect(page.getByText('The recording could not be played.')).toBeVisible();
  expect(await draft(page)).toBeNull();
  await page.getByText('Am Donnerstag um 11 Uhr.').click();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('Right', { exact: true })).toBeVisible();
});

test('the level check leads to a first estimate', async ({ page }) => {
  await returning(page);
  // Six reading answers are enough for an estimate of this module.
  await prepare(page, { 'a1.session': { id: 'check', mode: 'check', items: ['l3-baeckerei', 'l3-praxis', 'l3-bahnhof', 'l2-fahrrad', 'l2-kochen', 'l2-job'], results: [], draft: null } });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Level check');
  await page.getByRole('button', { name: 'Continue' }).click();
  for (let i = 1; i <= 6; i++) {
    await expect(page.getByText(`Exercise ${i} of 6`)).toBeAttached();
    await page.getByRole('radio').first().check({ force: true });
    await page.getByRole('button', { name: 'Check' }).click();
    await page.getByRole('button', { name: i === 6 ? 'Finish' : 'Next' }).click();
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Level check finished');
  await expect(page.getByText(/\d of 3 right/)).toHaveCount(2);
  await page.getByRole('link', { name: 'See my estimate' }).click();
  await expect(page.getByText(/of 10 points in the parts you have practised/)).toBeVisible();
  await expect(page.getByText('36 to pass')).toBeVisible();
  await page.getByRole('link', { name: /Phone messages/ }).click();
  await expect(page).toHaveURL(/practice\/H3/);
});

test('the level check starts from the empty progress page and covers almost every part', async ({ page }) => {
  await returning(page);
  await page.goto('/progress');
  await page.getByRole('button', { name: 'Start the level check' }).click();
  await expect(page.getByText('Exercise 1 of 16')).toBeAttached();
  const session = await page.evaluate(() => JSON.parse(localStorage.getItem('a1.session')!) as { mode: string; items: string[] });
  expect(session.mode).toBe('check');
  expect(new Set(session.items).size).toBe(16);
});
