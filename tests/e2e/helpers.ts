import type { Page } from '@playwright/test';

export const pages = ['/', '/station/H1', '/station/L3', '/station/S1', '/station/S2', '/station/P1', '/station/vocab', '/station/grammar', '/lid', '/guide', '/settings', '/nowhere'];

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

/** An answer as the app keeps it until it is saved. */
export const answered = (exerciseId: string, examPart: string, points = 1, maxPoints = 1) => ({
  id: `a-${exerciseId}-${points}`, deviceId: 'd', at: 1, track: 'a1', exerciseId, examPart, mode: 'practice', points, maxPoints, responses: '', errorTags: [] as string[], durationMs: 1, selfRated: false,
});

/** Opens the app with these answers already given. */
export const withAnswers = (page: Page, attempts: ReturnType<typeof answered>[], more: Record<string, unknown> = {}) =>
  prepare(page, { 'a1.unsaved': { attempts, reviews: [] }, ...more });
