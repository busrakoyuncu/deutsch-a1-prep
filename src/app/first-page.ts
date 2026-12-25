/**
 * Which file holds the page of an address, by the first word of the address. The build writes this list into `index.html`
 * (see `scripts/preload-plugin.ts`), so the browser fetches the first page together with the app and not after it.
 */
export const pageFiles = {
  course: 'src/features/course/index.ts',
  start: 'src/features/start/StartPage.tsx',
  part: 'src/features/part/PartPage.tsx',
  round: 'src/features/round/RoundPage.tsx',
  mock: 'src/features/mock/MockPage.tsx',
  lid: 'src/features/lid/index.ts',
  guide: 'src/features/guide/GuidePage.tsx',
  settings: 'src/features/settings/SettingsPage.tsx',
} as const;

export const firstPages: Record<string, keyof typeof pageFiles> = {
  '': 'course', 'learn-a1': 'course', topics: 'course', exam: 'start', part: 'part', round: 'round', mock: 'mock', lid: 'lid', guide: 'guide', settings: 'settings',
};
