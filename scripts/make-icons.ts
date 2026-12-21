/** Draws the app icons for phones from the mark in public/icon.svg. Run with `npx tsx scripts/make-icons.ts` after the mark changed. */
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const target = join(import.meta.dirname, '..', 'public');
const mark = 'M16 46 27 17h9l11 29h-8l-2-6H26l-2 6zm12-12h7l-3.500-10z';
/** `round` is the app's own corner. Phones cut their own shape, so their icons fill the square and keep the mark in the middle. */
const svg = (round: boolean, scale: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${round ? 14 : 0}" fill="#141417"/><path transform="translate(32 32) scale(${scale}) translate(-32 -32)" d="${mark}" fill="#fbfaf7"/></svg>`;

const icons = [
  { file: 'icon-192.png', size: 192, round: true, scale: 1 },
  { file: 'icon-512.png', size: 512, round: true, scale: 1 },
  { file: 'icon-maskable.png', size: 512, round: false, scale: 0.72 },
  { file: 'apple-touch-icon.png', size: 180, round: false, scale: 0.86 },
];

const browser = await chromium.launch({ channel: 'chrome' });
for (const { file, size, round, scale } of icons) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg(round, scale)}`);
  await page.screenshot({ path: join(target, file), omitBackground: true });
  await page.close();
}
await browser.close();
console.log(`Icons OK: ${icons.map((icon) => icon.file).join(', ')}`);
