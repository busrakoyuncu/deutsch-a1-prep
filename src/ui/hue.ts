import type { ExamPart } from '@/content/schema';

/** One colour per skill. The civics tab is orange, the A1 topics are plum, vocabulary and word order are neutral (stone). */
export type Hue = 'hoeren' | 'lesen' | 'schreiben' | 'sprechen' | 'civics' | 'topics' | 'stone';
const skills: Record<string, Hue> = { H: 'hoeren', L: 'lesen', S: 'schreiben', P: 'sprechen' };

/** Vocabulary and word order belong to no skill, so they are stone. */
export const hueOf = (part: ExamPart | undefined): Hue => skills[part?.[0] ?? ''] ?? 'stone';
