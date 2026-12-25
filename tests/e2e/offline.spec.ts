import { expect, test } from '@playwright/test';
import { withRound } from './helpers';

// The one test with the service worker. All others block it, see playwright.config.ts.
test.use({ serviceWorkers: 'allow' });

test('the app starts without a network and plays the recordings it has kept', async ({ page, context }) => {
  test.setTimeout(180_000);
  await withRound(page, ['h2-flughafen']);
  await page.goto('/settings');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.getByRole('button', { name: 'Keep all recordings' }).click();
  await expect(page.getByText('All recordings are on this device.')).toBeVisible({ timeout: 120_000 });
  await expect(page.getByRole('button', { name: 'Keep all recordings' })).toHaveCount(0);

  await context.setOffline(true);
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('requestfailed', (request) => problems.push(`${request.url()} ${request.failure()?.errorText}`));
  await page.goto('/');
  await expect(page.getByRole('link', { name: /^Hello and goodbye/ })).toBeVisible();
  await page.goto('/exam');
  await expect(page.getByRole('link', { name: 'Phone messages' })).toBeVisible();
  expect(problems).toEqual([]);
  // A page that was never opened before is there, too: every page is the same file.
  await page.goto('/part/H3');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Phone messages');

  // A media element asks for a part of a file. It must get exactly that part, or Safari plays nothing.
  const part = await page.evaluate(async () => {
    const [first] = await (await caches.open('a1-recordings')).keys();
    const whole = (await (await fetch(first!.url)).arrayBuffer()).byteLength;
    const answer = await fetch(first!.url, { headers: { Range: 'bytes=100-199' } });
    const end = await fetch(first!.url, { headers: { Range: 'bytes=-50' } });
    return { status: answer.status, length: (await answer.arrayBuffer()).byteLength, range: answer.headers.get('Content-Range'), whole, end: end.headers.get('Content-Range') };
  });
  expect(part).toMatchObject({ status: 206, length: 100, range: `bytes 100-199/${part.whole}`, end: `bytes ${part.whole - 50}-${part.whole - 1}/${part.whole}` });

  await page.goto('/round');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Playing' })).toBeVisible();
});
