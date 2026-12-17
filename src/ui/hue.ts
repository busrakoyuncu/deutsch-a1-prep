import { useEffect } from 'react';
import type { ExamPart } from '@/content/schema';

export type Hue = 'hoeren' | 'lesen' | 'schreiben' | 'sprechen' | 'civics';
const skills: Record<string, Hue> = { H: 'hoeren', L: 'lesen', S: 'schreiben', P: 'sprechen' };

/** Vocabulary and word order belong to no skill and have no colour of their own. */
export const hueOf = (part: ExamPart | undefined): Hue | undefined => skills[part?.[0] ?? ''];

/** Gives the phone's status bar the colour of the header below it. */
export function useBarColor(hue: Hue | undefined): void {
  useEffect(() => {
    if (!hue) return;
    const bars = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
    const before = bars.map((bar) => bar.content);
    const color = getComputedStyle(document.documentElement).getPropertyValue(`--${hue}`).trim();
    for (const bar of bars) bar.content = color;
    return () => bars.forEach((bar, i) => { bar.content = before[i]!; });
  }, [hue]);
}
