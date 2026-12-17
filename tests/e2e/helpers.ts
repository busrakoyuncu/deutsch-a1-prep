import type { Page } from '@playwright/test';

export const pages = ['/', '/practice/P1', '/practice/S1', '/practice/S2', '/lid', '/guide', '/settings'];

/** One exercise of every type. */
export const samples = ['form-fitness', 'msg-geburtstag', 'l1-mail-umzug', 'l2-fahrrad', 'l3-baeckerei', 'h1-geburtstag', 'h1-kino', 'h2-flughafen', 'h3-sofa', 'order-freizeit-schach', 'choice-v2-freizeit', 'v-wohnung'];

/** Puts values into the browser's storage before the app starts. */
export const prepare = (page: Page, values: Record<string, unknown>) =>
  page.addInitScript((entries) => {
    if (sessionStorage.getItem('filled')) return;
    sessionStorage.setItem('filled', 'yes');
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, JSON.stringify(value));
  }, values);

/** Opens the app with a round that has just begun. */
export const withRound = (page: Page, items: string[]) => prepare(page, { 'a1.session': { id: 'test', items, results: [], draft: null } });
