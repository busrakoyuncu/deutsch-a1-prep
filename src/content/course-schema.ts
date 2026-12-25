import { z } from 'zod';
import { studySection, translated } from './schema';

/**
 * The A1 topics: the whole of A1 from the first letter on, for people who know no German yet.
 * Every topic explains one thing and then practises it. A topic only uses words and grammar that it, or a topic
 * before it, has explained. `npm run content:check` holds every topic to that.
 */
export const courseLevels = ['A1.1', 'A1.2'] as const;
export type CourseLevel = (typeof courseLevels)[number];

const id = z.string().regex(/^[a-z0-9-]+$/);
const german = z.string().min(1);

/** German and English that belong together. */
const pair = z.object({ id, de: german, meaning: translated }).strict();

/** A sentence with one gap ("…"). `cue` is the basic form of the missing word, where the English alone would not settle it. */
const fill = z.object({ id, type: z.literal('fill'), text: german.regex(/^[^…]*…[^…]*$/, 'needs exactly one gap'), answers: z.array(german).min(1), cue: german.optional(), meaning: translated, why: translated.optional() }).strict();

/** Words in the right order. `also` holds other right orders of the same words. */
const build = z.object({ id, type: z.literal('build'), tiles: z.array(german).min(3).max(12), end: z.enum(['.', '?', '!']), also: z.array(german).default([]), meaning: translated, why: translated.optional() }).strict();

/** An English sentence that is written in German. The first answer is the one that is shown. */
const write = z.object({ id, type: z.literal('write'), answers: z.array(german).min(1), meaning: translated, why: translated.optional() }).strict();

/** A sentence that is heard and written down. */
const hear = z.object({ id, type: z.literal('hear'), answers: z.array(german).min(1), meaning: translated }).strict();

export const courseTopic = z
  .object({
    id,
    level: z.enum(courseLevels),
    /** The German name, and the English one that is the title. */
    de: german,
    title: translated,
    summary: translated,
    sections: z.array(studySection).min(2).max(8),
    match: z.array(pair).min(6),
    fill: z.array(fill).min(4),
    build: z.array(build).min(3),
    hear: z.array(hear).min(2),
    write: z.array(write).min(3),
    /** New questions of every kind, at the end. */
    mixed: z.array(z.discriminatedUnion('type', [fill, build, write])).min(3),
    /** To say aloud. This is an offer and does not count. */
    say: z.array(z.object({ de: german, meaning: translated }).strict()).min(1),
  })
  .strict();

export type CourseTopic = z.infer<typeof courseTopic>;
export type CoursePair = z.infer<typeof pair>;
export type FillItem = z.infer<typeof fill>;
export type BuildItem = z.infer<typeof build>;
export type WriteItem = z.infer<typeof write>;
export type HearItem = z.infer<typeof hear>;
export type CourseItem = FillItem | BuildItem | WriteItem | HearItem;

/** Everything in a topic that has to be answered right before the topic gets its check. */
export const countedIn = (topic: CourseTopic): string[] =>
  [...topic.match, ...topic.fill, ...topic.build, ...topic.hear, ...topic.write, ...topic.mixed].map((item) => item.id);
