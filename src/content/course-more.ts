import { z } from 'zod';
import rawExam from '../../content/course-more/exam.json';
import { translated } from './schema';

/** Where a topic of Learn A1 is needed in the exam: a part ("S2"), a grammar rule ("grammar/past") or a word topic ("vocab/essen"). */
export const examLinks = z.array(z.object({ topic: z.string(), title: translated, practise: z.array(z.string().regex(/^([HLSP]\d|(grammar|vocab)\/[a-z-]+)$/)).min(1).max(3) }).strict());
/** The titles are written here once more, so that the pages of the exam need not load all of Learn A1 for them. The content check compares them. */
const links = examLinks.parse(rawExam);

export const practiseIn = (topic: string): string[] => links.find((link) => link.topic === topic)?.practise ?? [];
/** The topics that explain what these places of the exam need, in the order they are learnt. */
export const explainedBy = (places: string[]): { topic: string; title: z.infer<typeof translated> }[] => links.filter(({ practise }) => practise.some((place) => places.includes(place)));

/** A short conversation. The two people speak in turn. */
export const dialogue = z.object({ place: translated, lines: z.array(z.object({ de: z.string().min(1), meaning: translated }).strict()).min(4).max(8) }).strict();
export type Dialogue = z.infer<typeof dialogue>;

/** A word as it stands in a dictionary, with the forms of it that the texts use. */
export const word = z.object({ de: z.string().min(1), article: z.enum(['der', 'die', 'das']).optional(), plural: z.string().optional(), meaning: translated, forms: z.array(z.string()).optional() }).strict();
export type Word = z.infer<typeof word>;
