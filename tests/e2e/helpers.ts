import type { Page } from '@playwright/test';

export const pages = ['/', '/practice', '/practice/P1', '/practice/S1', '/practice/S2', '/practice/H2', '/practice/L1', '/practice/grammar', '/practice/vocab', '/lid', '/progress', '/guide', '/settings'];

/** One exercise of every type. */
export const samples = ['form-fitness', 'msg-geburtstag', 'l1-mail-umzug', 'l2-fahrrad', 'l3-baeckerei', 'h1-geburtstag', 'h1-kino', 'h2-flughafen', 'h3-sofa', 'order-freizeit-schach', 'choice-v2-freizeit', 'v-wohnung'];

/** Opens the app as someone who has already seen the welcome screen. */
export async function returning(page: Page, language: 'en' | 'tr' = 'en', session?: string[]): Promise<void> {
  await page.addInitScript(
    ({ language, session }) => {
      if (sessionStorage.getItem('prepared')) return;
      sessionStorage.setItem('prepared', 'yes');
      localStorage.setItem('a1.language', language);
      localStorage.setItem('a1.settings', JSON.stringify({ welcomed: true, provider: 'telc', introduction: { name: '', age: '', country: '', city: '', languages: '', job: '', hobby: '' } }));
      if (session) localStorage.setItem('a1.session', JSON.stringify({ id: 'test', items: session, results: [], draft: null }));
    },
    { language, session },
  );
}

/** Puts values into the browser's storage before the app starts. Call `returning` first. */
export const prepare = (page: Page, values: Record<string, unknown>) =>
  page.addInitScript((entries) => {
    if (sessionStorage.getItem('filled')) return;
    sessionStorage.setItem('filled', 'yes');
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, JSON.stringify(value));
  }, values);
