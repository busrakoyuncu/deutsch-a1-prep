import type { ExamPart } from '@/content/schema';

/** One colour per skill. Sprechen is ink, the civics tab is orange, vocabulary and word order are stone. */
export type Hue = 'hoeren' | 'lesen' | 'schreiben' | 'sprechen' | 'civics' | 'stone';
const skills: Record<string, Hue> = { H: 'hoeren', L: 'lesen', S: 'schreiben', P: 'sprechen' };

/** Vocabulary and word order belong to no skill, so they are stone. */
export const hueOf = (part: ExamPart | undefined): Hue => skills[part?.[0] ?? ''] ?? 'stone';
