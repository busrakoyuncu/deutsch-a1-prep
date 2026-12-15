import { z } from 'zod';

/** Text shown in the learner's language. Add a language here and every content file is checked for it. */
export const translated = z.object({ tr: z.string().min(1), en: z.string().min(1) }).strict();

/** Exam parts as they appear on the answer sheet, plus two supporting areas that earn no points themselves. */
export const examPartIds = ['H1', 'H2', 'H3', 'L1', 'L2', 'L3', 'S1', 'S2', 'P1', 'P2', 'P3', 'grammar', 'vocab'] as const;
export const examPart = z.enum(examPartIds);

export const topics = [
  'person',
  'familie',
  'wohnen',
  'einkaufen',
  'essen',
  'arbeit',
  'freizeit',
  'termine',
  'verkehr',
  'gesundheit',
  'lernen',
  'alltag',
] as const;

const base = {
  id: z.string().regex(/^[a-z0-9-]+$/),
  track: z.literal('a1').default('a1'),
  level: z.enum(['A1', 'B1']).default('A1'),
  topic: z.enum(topics),
  tags: z.array(z.string()).default([]),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(1),
  pool: z.enum(['practice', 'mock']).default('practice'),
  reviewStatus: z.enum(['draft', 'checked']).default('draft'),
};

export const formField = z
  .object({
    id: z.string(),
    label: z.string(),
    /** What the label asks for, in the learner's language. Shown after checking. */
    meaning: translated,
    kind: z.enum(['text', 'number', 'date', 'choice']),
    /** Printed on the form already. A field has either `given` or `accepted`. */
    given: z.string().optional(),
    accepted: z.array(z.string()).min(1).optional(),
    options: z.array(z.string()).min(2).optional(),
    /** Exact words in the situation that contain or lead to the answer. */
    evidence: z.string().optional(),
  })
  .strict();

export const formExercise = z
  .object({
    ...base,
    type: z.literal('form'),
    examPart: z.literal('S1'),
    title: z.string(),
    formTitle: z.string(),
    situation: z.string(),
    fields: z.array(formField),
    explanation: translated,
  })
  .strict();

export const messageExercise = z
  .object({
    ...base,
    type: z.literal('message'),
    examPart: z.literal('S2'),
    title: z.string(),
    register: z.enum(['du', 'sie']),
    situation: z.string(),
    situationHelp: translated,
    points: z
      .array(
        z
          .object({
            text: z.string(),
            help: translated,
            /** The point counts as probably covered when every group has at least one hit (word stems, lower case). */
            cues: z.array(z.array(z.string()).min(1)).min(1),
          })
          .strict(),
      )
      .length(3),
    phrases: z.array(z.object({ de: z.string(), meaning: translated }).strict()).min(3),
    samples: z
      .array(z.object({ points: z.number(), text: z.string(), note: translated }).strict())
      .min(2),
    explanation: translated,
  })
  .strict();

export const textTrueFalse = z
  .object({
    ...base,
    type: z.literal('text_truefalse'),
    examPart: z.literal('L1'),
    format: z.enum(['email', 'note', 'letter']),
    text: z.string(),
    statements: z
      .array(z.object({ text: z.string(), correct: z.boolean(), evidence: z.string(), explanation: translated }).strict())
      .min(2),
  })
  .strict();

const ad = z.object({ site: z.string(), heading: z.string(), lines: z.array(z.string()).min(1) }).strict();

export const adChoice = z
  .object({
    ...base,
    type: z.literal('ad_choice'),
    examPart: z.literal('L2'),
    situation: z.string(),
    ads: z.tuple([ad, ad]),
    correct: z.union([z.literal(0), z.literal(1)]),
    explanation: translated,
  })
  .strict();

export const signTrueFalse = z
  .object({
    ...base,
    type: z.literal('sign_truefalse'),
    examPart: z.literal('L3'),
    place: z.string(),
    sign: z.array(z.string()).min(1),
    statement: z.string(),
    correct: z.boolean(),
    explanation: translated,
  })
  .strict();

export const drillRules = ['statement', 'inversion', 'w-question', 'yes-no', 'modal', 'separable', 'request'] as const;

export const drillOrder = z
  .object({
    ...base,
    type: z.literal('drill_order'),
    examPart: z.literal('grammar'),
    rule: z.enum(drillRules),
    meaning: translated,
    /** Tiles in the correct order. The first tile is shown in place when `fixedStart` is true. */
    tiles: z.array(z.string()).min(3),
    fixedStart: z.boolean().default(false),
    end: z.enum(['.', '?', '!']),
    /** Index of the conjugated verb in `tiles`. */
    verb: z.number().int().min(0),
    /** Other correct orders, as tile indexes. */
    alternatives: z.array(z.array(z.number().int())).default([]),
  })
  .strict();

export const drillChoice = z
  .object({
    ...base,
    type: z.literal('drill_choice'),
    examPart: z.literal('grammar'),
    rule: z.enum(drillRules),
    prompt: translated,
    options: z.array(z.string()).min(2).max(4),
    correct: z.number().int().min(0),
    explanation: translated,
  })
  .strict();

export const vocabItem = z
  .object({
    ...base,
    type: z.literal('vocab'),
    examPart: z.literal('vocab'),
    de: z.string(),
    article: z.enum(['der', 'die', 'das']).optional(),
    plural: z.string().optional(),
    meaning: translated,
    example: z.string(),
  })
  .strict();

export const exercise = z.discriminatedUnion('type', [
  formExercise,
  messageExercise,
  textTrueFalse,
  adChoice,
  signTrueFalse,
  drillOrder,
  drillChoice,
  vocabItem,
]);

export const blueprint = z
  .object({
    id: z.string(),
    name: z.string(),
    provider: z.enum(['telc', 'goethe', 'bamf']),
    level: z.string(),
    /** Raw points before any conversion. */
    rawTotal: z.number(),
    conversion: z.object({ factor: z.number(), roundParts: z.array(examPart), roundModules: z.array(z.string()) }).strict().nullable(),
    reportedTotal: z.number(),
    pass: z.number(),
    grades: z.array(z.object({ min: z.number(), label: z.string() }).strict()),
    blocks: z.array(
      z
        .object({
          id: z.string(),
          minutes: z.number(),
          modules: z.array(
            z
              .object({
                id: z.enum(['hoeren', 'lesen', 'schreiben', 'sprechen']),
                name: z.string(),
                parts: z.array(
                  z
                    .object({ id: examPart, name: z.string(), items: z.number().int(), points: z.number(), plays: z.number().int().optional() })
                    .strict(),
                ),
              })
              .strict(),
          ),
        })
        .strict(),
    ),
  })
  .strict();

/** "Leben in Deutschland": our own part, kept in git. */
export const civicsTopics = ['grundrechte', 'staat', 'wahlen', 'recht', 'alltag', 'verantwortung', 'teilung', 'europa', 'berlin'] as const;
export const civicsAnswer = z.object({ correct: z.number().int().min(0).max(3), topic: z.enum(civicsTopics), explanation: translated }).strict();

const fourOptions = z.tuple([z.string(), z.string(), z.string(), z.string()]);
/** `options` is missing where names or numbers are the same in every language. */
const civicsTranslation = z.object({ question: z.string(), options: fourOptions.optional() }).strict();

/** "Leben in Deutschland": the official text and its translation. Stays out of git, see the README. */
export const civicsText = z
  .object({
    id: z.string().regex(/^lid-[a-z0-9-]+$/),
    /** Number in the official catalogue. Every state starts again at 1. */
    number: z.number().int().min(1),
    state: z.enum(['berlin']).optional(),
    question: z.string(),
    options: fourOptions,
    picture: z.object({ file: z.string(), width: z.number(), height: z.number(), alt: translated, credit: z.string().optional() }).strict().optional(),
    translation: z.object({ tr: civicsTranslation, en: civicsTranslation }).strict(),
  })
  .strict();

export type Translated = z.infer<typeof translated>;
export type CivicsTopic = (typeof civicsTopics)[number];
export type CivicsAnswer = z.infer<typeof civicsAnswer>;
export type CivicsQuestion = z.infer<typeof civicsText> & CivicsAnswer;
export type ExamPart = z.infer<typeof examPart>;
export type Topic = (typeof topics)[number];
export type Exercise = z.infer<typeof exercise>;
export type ExerciseType = Exercise['type'];
export type FormExercise = z.infer<typeof formExercise>;
export type FormField = z.infer<typeof formField>;
export type MessageExercise = z.infer<typeof messageExercise>;
export type TextTrueFalse = z.infer<typeof textTrueFalse>;
export type AdChoice = z.infer<typeof adChoice>;
export type SignTrueFalse = z.infer<typeof signTrueFalse>;
export type DrillOrder = z.infer<typeof drillOrder>;
export type DrillChoice = z.infer<typeof drillChoice>;
export type VocabItem = z.infer<typeof vocabItem>;
export type Blueprint = z.infer<typeof blueprint>;
