import { AxeBuilder } from '@axe-core/playwright';
import { devices, expect, test, type Browser, type Page } from '@playwright/test';
import { prepare, withRound } from './helpers';

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const points = (page: Page, level: string) => page.getByRole('group', { name: 'Would your partner understand it, and does it fit?' }).getByText(level, { exact: true });

/**
 * A browser's speech recognition needs a microphone and the internet. The tests put this one in its place:
 * it "hears" the sentences in `window.heard`, one piece after the other, as soon as it is started.
 */
const withMicrophone = (page: Page, heard: string[]) =>
  page.addInitScript((pieces) => {
    class Recognition {
      onresult: ((event: unknown) => void) | null = null;
      onerror: ((event: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      onspeechstart: (() => void) | null = null;
      start() {
        setTimeout(() => this.onspeechstart?.(), 20);
        pieces.forEach((_, i) => setTimeout(() => this.onresult?.({ results: pieces.slice(0, i + 1).map((transcript) => [{ transcript }]) }), 40 + i * 20));
      }
      stop() {
        setTimeout(() => this.onend?.(), 0);
      }
      abort() {}
    }
    Object.defineProperty(window, 'webkitSpeechRecognition', { value: Recognition, configurable: true });
    Object.defineProperty(window, 'SpeechRecognition', { value: Recognition, configurable: true });
  }, heard);

/** A browser that cannot turn speech into text, like Firefox. */
const withoutMicrophone = (page: Page) =>
  page.addInitScript(() => {
    for (const name of ['webkitSpeechRecognition', 'SpeechRecognition']) Object.defineProperty(window, name, { value: undefined, configurable: true });
  });

test('part 2 is a small conversation: your question, the answer, their question, your answer', async ({ page }) => {
  await withoutMicrophone(page);
  await withRound(page, ['p2-fruehstueck']);
  await page.goto('/round');
  await expect(title(page)).toHaveText('Ask and answer');
  await expect(page.getByText('Thema: Essen und Trinken')).toBeVisible();
  await expect(page.getByText('Frühstück', { exact: true })).toBeVisible();
  await expect(page.getByText('This browser cannot turn speech into text.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Speak' })).toHaveCount(0);
  const check = page.getByRole('button', { name: 'Check' });
  await expect(check).toBeDisabled();

  await page.getByLabel('Your question').fill('Wann frühstücken Sie?');
  await page.keyboard.press('Enter');
  await expect(page.getByText('This has the form of a question.')).toBeVisible();
  await expect(page.getByText('Your sentence is about the card.')).toBeVisible();
  // The partner answers the question that was asked: "wann" gets a time.
  await expect(page.getByRole('region', { name: 'Your partner' })).toContainText('Ich frühstücke jeden Tag um sieben Uhr.');
  await expect(page.getByRole('region', { name: 'Good questions' })).toContainText('Was essen Sie zum Frühstück?');
  // The rules found nothing to ask about, so full points are suggested.
  await expect(page.getByText('2 of 2 points')).toBeVisible();
  for (const scheme of ['light', 'dark'] as const) {
    // A fresh load in each colour scheme, so no colour is caught in the middle of its change.
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.reload();
    await expect(page.getByText('2 of 2 points')).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${scheme}: ${v.id} ${v.nodes[0]?.html}`)).toEqual([]);
  }

  await page.getByRole('button', { name: "Partner's turn" }).click();
  const partner = page.getByRole('region', { name: 'Your partner' });
  await expect(partner).toContainText('Was essen Sie gern zum Mittagessen?');
  await expect(partner).toContainText('Their card: Mittagessen');
  await page.getByLabel('Your answer').fill('Ich esse gern Suppe.');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('You answered with a whole sentence.')).toBeVisible();
  await expect(page.getByText('3 of 3 points')).toBeVisible();
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(title(page)).toHaveText('3 of 3 points');
  // Nothing to repeat after a card that went well.
  await expect(page.getByRole('region', { name: 'To repeat' })).toHaveCount(0);
});

test('a statement instead of a question is pointed out, and the learner decides the points', async ({ page }) => {
  await withoutMicrophone(page);
  await withRound(page, ['p2-fruehstueck']);
  await page.goto('/round');
  await page.getByLabel('Your question').fill('Ich esse Brot.');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('This sounds like a statement.')).toBeVisible();
  await expect(page.getByText(/Is your sentence about the card\? Its word is\s*Frühstück\./)).toBeVisible();
  await expect(page.getByText('Choose your points.')).toBeVisible();
  const onward = page.getByRole('button', { name: "Partner's turn" });
  await expect(onward).toBeDisabled();

  // "Say it again" empties the field and puts the cursor back into it.
  await page.getByRole('button', { name: 'Say it again' }).click();
  await expect(page.getByLabel('Your question')).toHaveValue('');
  await page.getByLabel('Your question').fill('Ich esse Brot.');
  await page.getByRole('button', { name: 'Check' }).click();
  await points(page, 'not yet').click();
  await onward.click();
  await page.getByLabel('Your answer').fill('Suppe');
  await page.getByRole('button', { name: 'Check' }).click();
  await points(page, 'partly').click();
  await expect(page.getByText('0.5 of 3 points')).toBeVisible();
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect(title(page)).toHaveText('0.5 of 3 points');
  // The card comes back, with a sentence that would have worked.
  await expect(page.getByRole('region', { name: 'To repeat' })).toContainText('Was essen Sie zum Frühstück?');
});

test('part 3 asks for the pictured thing and reminds of "bitte"', async ({ page }) => {
  await withoutMicrophone(page);
  await withRound(page, ['p3-stift']);
  await page.goto('/round');
  await expect(title(page)).toHaveText('Make a request');
  await expect(page.getByRole('heading', { name: 'Ask your partner for this.' })).toBeVisible();
  // The picture has a name, and the German word is not given away before the try.
  await expect(page.getByText('the pen', { exact: true })).toBeVisible();
  await expect(page.getByText('der Kugelschreiber')).toHaveCount(0);

  await page.getByLabel('Your request').fill('Geben Sie mir den Stift.');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('This has the form of a request.')).toBeVisible();
  await expect(page.getByText('Without it a request sounds like an order.')).toBeVisible();
  await expect(page.getByText('Choose your points.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Good requests' })).toContainText('Your card: der Kugelschreiber');
  await expect(page.getByRole('region', { name: 'Your partner' })).toContainText('Ja, gern. Hier, bitte.');
  await points(page, 'partly').click();
  await page.getByRole('button', { name: "Partner's turn" }).click();
  await expect(page.getByRole('region', { name: 'Your partner' })).toContainText('Geben Sie mir bitte das Buch.');
  await page.getByLabel('Your reaction').fill('Ja, gern.');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('A clear reaction.')).toBeVisible();
  await expect(page.getByText('2 of 3 points')).toBeVisible();
});

test('the microphone writes what it hears into the field, and says once where the sound goes', async ({ page }) => {
  await withMicrophone(page, ['was essen Sie', 'was essen Sie zum Frühstück']);
  await withRound(page, ['p2-fruehstueck']);
  await page.goto('/round');
  const notice = page.getByText('Chrome sends the sound to Google for that.');
  await expect(notice).toBeVisible();
  const speak = page.getByRole('button', { name: 'Speak' });
  await expect(speak).toHaveAttribute('aria-pressed', 'false');
  await speak.click();
  const stop = page.getByRole('button', { name: 'Stop listening' });
  await expect(stop).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/^Listening\./)).toBeVisible();
  // A phone that repeats everything it heard so far does not double the sentence.
  await expect(page.getByLabel('Your question')).toHaveValue('was essen Sie zum Frühstück');
  await stop.click();
  await expect(speak).toHaveAttribute('aria-pressed', 'false');
  // What was heard can be corrected by hand before it is checked.
  await page.getByLabel('Your question').fill('Was essen Sie zum Frühstück');
  await page.getByRole('button', { name: 'Check' }).click();
  // Speech recognition writes no question mark. The form still counts.
  await expect(page.getByText('This has the form of a question.')).toBeVisible();
  await expect(page.getByText(/You started after \d+ seconds?\./)).toBeVisible();
  // Once the microphone was used, the notice stays in the settings only.
  await page.getByRole('button', { name: 'Say it again' }).click();
  await expect(page.getByRole('button', { name: 'Speak' })).toBeVisible();
  await expect(notice).toHaveCount(0);
  await page.goto('/settings');
  await expect(page.getByText('Chrome sends the sound to Google for that.')).toBeVisible();
});

test('a microphone that is not allowed says so, and typing still works', async ({ page }) => {
  await page.addInitScript(() => {
    class Blocked {
      onerror: ((event: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        setTimeout(() => {
          this.onerror?.({ error: 'not-allowed' });
          this.onend?.();
        }, 20);
      }
      stop() {}
      abort() {}
    }
    Object.defineProperty(window, 'webkitSpeechRecognition', { value: Blocked, configurable: true });
    Object.defineProperty(window, 'SpeechRecognition', { value: Blocked, configurable: true });
  });
  await withRound(page, ['p3-stift']);
  await page.goto('/round');
  // The key M does what the button does.
  await expect(page.getByRole('button', { name: 'Speak' })).toBeVisible();
  await page.keyboard.press('m');
  await expect(page.getByText('The microphone is not allowed on this page.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Speak' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByLabel('Your request').fill('Kann ich bitte einen Stift haben?');
  await page.keyboard.press('Enter');
  await expect(page.getByText('2 of 2 points')).toBeVisible();
});

test('a half-done card is kept, and settings saved before the microphone existed still load', async ({ page }) => {
  await withoutMicrophone(page);
  await prepare(page, { 'a1.settings': { provider: 'telc', introduction: {} }, 'a1.session': { id: 'test', items: ['p2-fruehstueck'], results: [], draft: null } });
  await page.goto('/round');
  await page.getByLabel('Your question').fill('Trinken Sie Kaffee zum Frühstück?');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('region', { name: 'Your partner' })).toContainText('Ja. Ich esse Brot und trinke Kaffee.');
  await page.reload();
  await expect(page.getByRole('region', { name: 'You said' })).toContainText('Trinken Sie Kaffee zum Frühstück?');
  await expect(page.getByText('2 of 2 points')).toBeVisible();
});

test('the two speaking parts are on the home page, with notes and study material', async ({ page }) => {
  await page.goto('/part/P2');
  await expect(title(page)).toHaveText('Ask and answer');
  await expect(page.getByText('Sprechen Teil 2')).toBeVisible();
  await expect(page.getByText('The question counts more than the answer.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Question words' }).getByRole('table')).toContainText('Wie oft gehen Sie ins Kino?');
  await page.getByRole('button', { name: 'Start a round' }).click();
  await expect(page).toHaveURL('/round');
  await expect(title(page)).toHaveText('Ask and answer');
  await expect(page.getByText('Exercise 1 of 4')).toBeVisible();

  await page.goto('/part/P3');
  await expect(page.getByText('Always say bitte.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Reacting' })).toContainText('Tut mir leid, das geht nicht.');
});

const introduction = { name: 'Elif', age: '30', country: 'der Türkei', city: 'Berlin', languages: '', job: '', hobby: '' };

test('the introduction can be said into the microphone and is compared with your own sentences', async ({ page }) => {
  await withMicrophone(page, ['ich heiße Elif ich bin 30 Jahre alt', 'ich wohne in Hamburg']);
  await prepare(page, { 'a1.settings': { provider: 'telc', introduction } });
  await page.goto('/part/P1');
  const say = page.getByRole('region', { name: 'Say it yourself' });
  await expect(say.getByText('Chrome sends the sound to Google for that.')).toBeVisible();
  await say.getByRole('button', { name: 'Speak' }).click();
  await expect(say.getByLabel('Your introduction')).toHaveValue('ich heiße Elif ich bin 30 Jahre alt ich wohne in Hamburg');
  await say.getByRole('button', { name: 'Stop listening' }).click();
  await say.getByRole('button', { name: 'Check' }).click();
  const row = (sentence: string) => say.getByRole('listitem').filter({ hasText: sentence });
  await expect(row('Ich heiße Elif.')).toContainText('Heard.');
  await expect(row('Ich bin 30 Jahre alt.')).toContainText('Heard.');
  await expect(row('Ich komme aus der Türkei.')).toContainText('Not heard.');
  await expect(row('Ich wohne in Berlin.')).toContainText('The app did not hear exactly this.');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // A changed text is checked anew, and typing does the same job.
  await say.getByLabel('Your introduction').fill('Ich heiße Elif. Ich bin 30 Jahre alt. Ich komme aus der Türkei. Ich wohne in Berlin.');
  await expect(say.getByRole('listitem')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(say.getByText('All your sentences were heard.')).toBeVisible();
});

test('the introduction says what to do first, and works without a microphone', async ({ page }) => {
  await withoutMicrophone(page);
  await page.goto('/part/P1');
  const say = page.getByRole('region', { name: 'Say it yourself' });
  await expect(say).toContainText('Write your details above.');
  await page.getByLabel('First name').fill('Elif');
  await expect(say.getByRole('button', { name: 'Speak' })).toHaveCount(0);
  await expect(say).toContainText('This browser cannot turn speech into text.');
  await say.getByLabel('Your introduction').fill('Ich heiße Elif.');
  await say.getByRole('button', { name: 'Check' }).click();
  await expect(say.getByText('All your sentences were heard.')).toBeVisible();
});

/** A phone. `way`: it hears one sentence, sends nothing at all, or sends the text and never says that it is done. */
const phone = async (browser: Browser, way: 'works' | 'nothing' | 'hangs') => {
  const context = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', baseURL: 'http://localhost:4179' });
  const page = await context.newPage();
  await page.addInitScript((way) => {
    const log = { starts: 0, continuous: [] as boolean[] };
    Object.assign(window, { log });
    class Recognition {
      continuous = false;
      onresult: ((event: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      onspeechstart: (() => void) | null = null;
      onaudiostart: (() => void) | null = null;
      start() {
        log.starts++;
        log.continuous.push(this.continuous);
        const text = log.starts === 1 ? 'falsch' : (document.querySelector('[data-say]')?.textContent ?? '');
        setTimeout(() => this.onaudiostart?.(), 10);
        setTimeout(() => this.onspeechstart?.(), 20);
        // Phones that are asked to listen without an end hear a voice and send no text.
        if (way === 'nothing' || this.continuous) return;
        setTimeout(() => this.onresult?.({ results: [[{ transcript: '' }]] }), 30);
        setTimeout(() => this.onresult?.({ results: [[{ transcript: text }]] }), 50);
        if (way === 'works') setTimeout(() => this.onend?.(), 80);
      }
      stop() {}
      abort() {}
    }
    for (const name of ['webkitSpeechRecognition', 'SpeechRecognition']) Object.defineProperty(window, name, { value: Recognition, configurable: true });
  }, way);
  await page.clock.install();
  await page.goto('/learn-a1/hello');
  return { page, context, box: page.getByRole('region', { name: 'Say it aloud' }) };
};

test('on a phone one sentence is heard at a time, and a second try starts from an empty field', async ({ browser }) => {
  const { page, context, box } = await phone(browser, 'works');
  const field = box.getByLabel('What you said');
  await box.getByRole('button', { name: 'Speak' }).click();
  await page.clock.runFor(200);
  await expect(field).toHaveValue('falsch');
  await expect(box.getByRole('button', { name: 'Speak' })).toBeVisible();
  await box.getByRole('button', { name: 'Check' }).click();
  await expect(box.getByText('That sounded different.')).toBeVisible();
  await box.getByRole('button', { name: 'Speak' }).click();
  await page.clock.runFor(200);
  await expect(field).not.toHaveValue(/falsch/);
  await box.getByRole('button', { name: 'Check' }).click();
  await expect(box.getByText('Right', { exact: false }).first()).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { log: { continuous: boolean[] } }).log.continuous)).toEqual([false, false]);
  await context.close();
});

test('a phone that hears a voice and sends no text says so, and the button works again', async ({ browser }) => {
  const { page, context, box } = await phone(browser, 'nothing');
  await box.getByRole('button', { name: 'Speak' }).click();
  await expect(box.getByText('It stops by itself.')).toBeVisible();
  await page.clock.runFor(11_000);
  await expect(box.getByText('the browser sent no text')).toBeVisible();
  // Stopped by hand, it does not hang either.
  await box.getByRole('button', { name: 'Speak' }).click();
  await box.getByRole('button', { name: 'Stop listening' }).click();
  await page.clock.runFor(3_000);
  await expect(box.getByRole('button', { name: 'Speak' })).toBeVisible();
  await context.close();
});

test('a phone that never says it is done stops by itself and keeps the text', async ({ browser }) => {
  const { page, context, box } = await phone(browser, 'hangs');
  await box.getByRole('button', { name: 'Speak' }).click();
  await page.clock.runFor(5_000);
  await expect(box.getByRole('button', { name: 'Speak' })).toBeVisible();
  await expect(box.getByLabel('What you said')).toHaveValue('falsch');
  await context.close();
});
